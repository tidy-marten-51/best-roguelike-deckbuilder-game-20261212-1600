// Saltbound — run state, map generation and combat rules.
// Pure logic: no DOM here. main.js renders state and forwards clicks.

import { CARDS, ENEMIES, ENCOUNTERS, RELICS, STARTER_DECK, cardDef, rewardPool } from "./cards.js";

// Seeded RNG (mulberry32) so ?seed= replays a run and screenshots are fixed.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Game {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.seed = seed;
    this.screen = "title"; // title | map | combat | reward | rest | shop | event | end
    this.hp = 80;
    this.maxHp = 80;
    this.gold = 99;
    this.deck = STARTER_DECK.map((id) => ({ id, up: false }));
    this.relics = [];
    this.floor = 0;
    this.map = this.makeMap();
    this.node = null; // current map node id
    this.combat = null;
    this.reward = null;
    this.shop = null;
    this.event = null;
    this.log = [];
    this.floats = []; // {who:'hero'|enemyIndex, text, cls, id}
    this.floatSeq = 0;
    this.stats = { fights: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 };
    this.won = false;
    this.toast = null;
  }

  rand(n) { return Math.floor(this.rng() * n); }
  pick(arr) { return arr[this.rand(arr.length)]; }
  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = this.rand(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  hasRelic(id) { return this.relics.includes(id); }
  say(line) { this.log.unshift(line); this.log = this.log.slice(0, 6); }
  float(who, text, cls = "") {
    this.floats.push({ who, text, cls, id: ++this.floatSeq });
    if (this.floats.length > 14) this.floats.shift();
  }

  // ---------- map ----------
  // 8 rows of rooms above the dock, then the Captain. Each row has 2-4
  // nodes; edges connect each node to 1-2 nodes in the row above.
  makeMap() {
    const rows = [];
    const kindsByRow = [
      ["battle", "battle", "battle"],
      ["battle", "event", "battle", "shop"],
      ["battle", "battle", "rest", "battle"],
      ["elite", "battle", "event", "battle"],
      ["battle", "shop", "battle", "rest"],
      ["battle", "elite", "battle", "event"],
      ["rest", "battle", "shop", "battle"],
      ["elite", "rest", "battle"],
    ];
    let seq = 0;
    kindsByRow.forEach((kinds, r) => {
      const shuffled = this.shuffle([...kinds]);
      const count = 3 + (r % 2); // alternate 3 / 4 wide
      const row = [];
      for (let i = 0; i < count; i++) {
        row.push({ id: seq++, row: r, col: i, cols: count,
                   kind: shuffled[i % shuffled.length], next: [], done: false });
      }
      rows.push(row);
    });
    const boss = { id: seq++, row: 8, col: 0, cols: 1, kind: "boss", next: [], done: false };
    rows.push([boss]);
    for (let r = 0; r < rows.length - 1; r++) {
      for (const node of rows[r]) {
        const above = rows[r + 1];
        const near = above.filter((n) =>
          Math.abs((n.col + 0.5) / n.cols - (node.col + 0.5) / node.cols) < 0.42);
        const targets = near.length ? near : above;
        node.next.push(this.pick(targets).id);
        if (targets.length > 1 && this.rng() < 0.55) {
          const extra = this.pick(targets).id;
          if (!node.next.includes(extra)) node.next.push(extra);
        }
      }
      // every node above must be reachable from somewhere
      for (const up of rows[r + 1]) {
        if (!rows[r].some((n) => n.next.includes(up.id))) {
          const from = this.pick(rows[r]);
          from.next.push(up.id);
        }
      }
    }
    return rows;
  }

  nodeById(id) {
    for (const row of this.map) for (const n of row) if (n.id === id) return n;
    return null;
  }

  availableNodes() {
    if (this.node === null) return this.map[0];
    const cur = this.nodeById(this.node);
    return cur.next.map((id) => this.nodeById(id));
  }

  startRun() {
    this.screen = "map";
    this.say("The tide is going out. Climb, tide-reader.");
  }

  enterNode(id) {
    const node = this.nodeById(id);
    if (!node || !this.availableNodes().includes(node)) return false;
    this.node = id;
    this.floor = node.row + 1;
    if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
      this.startCombat(node.kind);
    } else if (node.kind === "rest") {
      this.screen = "rest";
    } else if (node.kind === "shop") {
      this.openShop();
    } else {
      this.openEvent();
    }
    return true;
  }

  finishNode() {
    const node = this.nodeById(this.node);
    if (node) node.done = true;
    if (this.hp <= 0) { this.screen = "end"; this.won = false; return; }
    if (node && node.kind === "boss") { this.screen = "end"; this.won = true; return; }
    this.screen = "map";
  }

  // ---------- combat ----------
  startCombat(kind) {
    const party = this.pick(ENCOUNTERS[kind]);
    const enemies = party.map((key) => {
      const def = ENEMIES[key];
      const hp = def.hp[0] + this.rand(def.hp[1] - def.hp[0] + 1) +
        (kind === "battle" ? this.floor * 1 : 0);
      return { key, name: def.name, art: def.art, hp, maxHp: hp, block: 0,
               str: 0, weak: 0, vuln: 0, brine: 0, moveIdx: this.rand(def.moves.length),
               elite: !!def.elite, boss: !!def.boss };
    });
    this.combat = {
      kind, enemies, turn: 0, energy: 0, maxEnergy: 3,
      drawPile: this.shuffle(this.deck.map((c) => ({ ...c }))),
      hand: [], discard: [], exhaust: [],
      heroBlock: this.hasRelic("compass") ? 6 : 0,
      heroStr: this.hasRelic("bell") ? 1 : 0,
      heroWeak: 0,
      powers: { blockPerTurn: 0, drawPerTurn: 0, energyPerTurn: 0,
                strPerTurn: 0, retainBlock: false },
      selected: -1, over: false,
    };
    this.screen = "combat";
    this.log = [];
    this.say(kind === "boss" ? "The Drowned Captain rises from the bilge."
      : kind === "elite" ? "Something large blocks the stair."
      : "The drowned things close in.");
    this.startTurn(true);
  }

  intentOf(enemy) {
    return ENEMIES[enemy.key].moves[enemy.moveIdx % ENEMIES[enemy.key].moves.length];
  }

  intentText(enemy) {
    const m = this.intentOf(enemy);
    if (m.kind === "attack") {
      const dmg = this.enemyDamage(enemy, m.dmg);
      return m.hits > 1 ? `⚔️ ${dmg}×${m.hits}` : `⚔️ ${dmg}`;
    }
    if (m.kind === "attackBlock") return `⚔️ ${this.enemyDamage(enemy, m.dmg)} · 🛡️ ${m.block}`;
    if (m.kind === "block") return `🛡️ ${m.block}`;
    if (m.kind === "buff") return `⬆️ +${m.str} Str`;
    if (m.kind === "debuff") return `⬇️ Weak ${m.weak}`;
    return "?";
  }

  enemyDamage(enemy, base) {
    let dmg = base + enemy.str;
    if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
    return Math.max(0, dmg);
  }

  startTurn(first = false) {
    const c = this.combat;
    c.turn++;
    if (!first && !c.powers.retainBlock) c.heroBlock = 0;
    if (c.powers.blockPerTurn) c.heroBlock += c.powers.blockPerTurn;
    if (c.powers.strPerTurn) c.heroStr += c.powers.strPerTurn;
    c.energy = c.maxEnergy + c.powers.energyPerTurn;
    let draw = 5 + c.powers.drawPerTurn;
    if (first && this.hasRelic("lantern")) draw += 1;
    this.drawCards(draw);
    c.selected = -1;
  }

  drawCards(n) {
    const c = this.combat;
    for (let i = 0; i < n; i++) {
      if (c.hand.length >= 10) return;
      if (c.drawPile.length === 0) {
        if (c.discard.length === 0) return;
        c.drawPile = this.shuffle(c.discard);
        c.discard = [];
        this.say("The discard is shuffled back into the deck.");
      }
      c.hand.push(c.drawPile.pop());
    }
  }

  needsTarget(def) {
    return (def.dmg || def.weak || def.vuln || def.brine) && !def.all &&
      def.type !== "power";
  }

  playable(handIdx) {
    const c = this.combat;
    if (!c || c.over) return false;
    const card = c.hand[handIdx];
    if (!card) return false;
    return cardDef(card.id, card.up).cost <= c.energy;
  }

  // Returns 'played', 'select' (needs a target), or false.
  clickCard(handIdx) {
    const c = this.combat;
    if (!this.playable(handIdx)) return false;
    const card = c.hand[handIdx];
    const def = cardDef(card.id, card.up);
    const living = c.enemies.filter((e) => e.hp > 0);
    if (this.needsTarget(def) && living.length > 1) {
      c.selected = c.selected === handIdx ? -1 : handIdx;
      return "select";
    }
    const target = living.length ? c.enemies.indexOf(living[0]) : -1;
    return this.playCard(handIdx, target) ? "played" : false;
  }

  clickEnemy(enemyIdx) {
    const c = this.combat;
    if (!c || c.selected < 0) return false;
    if (c.enemies[enemyIdx].hp <= 0) return false;
    const ok = this.playCard(c.selected, enemyIdx);
    c.selected = -1;
    return ok;
  }

  playCard(handIdx, targetIdx) {
    const c = this.combat;
    const card = c.hand[handIdx];
    if (!card) return false;
    const def = cardDef(card.id, card.up);
    if (def.cost > c.energy) return false;
    c.energy -= def.cost;
    c.hand.splice(handIdx, 1);
    this.stats.cardsPlayed++;
    this.say(`You play ${def.name}${def.upgraded ? "+" : ""}.`);

    if (def.selfDmg) this.hurtHero(def.selfDmg, true);
    if (def.block) { c.heroBlock += def.block; this.float("hero", `🛡️ ${def.block}`); }
    if (def.str) c.heroStr += def.str;
    if (def.heal) this.heal(def.heal);
    if (def.energy) c.energy += def.energy;
    if (def.blockPerTurn) c.powers.blockPerTurn += def.blockPerTurn;
    if (def.drawPerTurn) c.powers.drawPerTurn += def.drawPerTurn;
    if (def.energyPerTurn) c.powers.energyPerTurn += def.energyPerTurn;
    if (def.strPerTurn) c.powers.strPerTurn += def.strPerTurn;
    if (def.retainBlock) c.powers.retainBlock = true;

    const targets = def.all
      ? c.enemies.map((e, i) => i).filter((i) => c.enemies[i].hp > 0)
      : targetIdx >= 0 ? [targetIdx] : [];
    for (const ti of targets) {
      const enemy = c.enemies[ti];
      if (def.weak) enemy.weak += def.weak;
      if (def.vuln) enemy.vuln += def.vuln;
      if (def.brine) enemy.brine += def.brine;
      if (def.dmg) {
        const hits = def.hits || 1;
        for (let h = 0; h < hits && enemy.hp > 0; h++) {
          let dmg = def.dmg + c.heroStr + (this.hasRelic("hook") ? 1 : 0);
          if (c.heroWeak > 0) dmg = Math.floor(dmg * 0.75);
          if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
          this.damageEnemy(ti, dmg);
        }
      }
    }
    if (def.draw) this.drawCards(def.draw);

    if (def.type === "power" || def.exhaust) c.exhaust.push(card);
    else c.discard.push(card);
    this.checkCombatEnd();
    return true;
  }

  damageEnemy(idx, dmg) {
    const enemy = this.combat.enemies[idx];
    const blocked = Math.min(enemy.block, dmg);
    enemy.block -= blocked;
    const dealt = dmg - blocked;
    enemy.hp = Math.max(0, enemy.hp - dealt);
    this.stats.damageDealt += dealt;
    this.float(idx, dealt > 0 ? `-${dealt}` : "Blocked", dealt > 0 ? "" : "heal");
    if (enemy.hp === 0) this.say(`${enemy.name} sinks beneath the tide.`);
  }

  hurtHero(dmg, ignoreBlock = false) {
    const c = this.combat;
    let dealt = dmg;
    if (!ignoreBlock && c) {
      const blocked = Math.min(c.heroBlock, dmg);
      c.heroBlock -= blocked;
      dealt = dmg - blocked;
    }
    this.hp = Math.max(0, this.hp - dealt);
    this.float("hero", dealt > 0 ? `-${dealt}` : "Blocked", dealt > 0 ? "hurt" : "heal");
    if (this.hp === 0) this.say("The tide takes you.");
    return dealt;
  }

  heal(n) {
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + n);
    if (this.hp > before) this.float("hero", `+${this.hp - before}`, "heal");
  }

  endTurn() {
    const c = this.combat;
    if (!c || c.over) return;
    c.discard.push(...c.hand);
    c.hand = [];
    c.selected = -1;
    if (c.heroWeak > 0) c.heroWeak--;

    for (let i = 0; i < c.enemies.length; i++) {
      const enemy = c.enemies[i];
      if (enemy.hp <= 0) continue;
      if (enemy.brine > 0) {
        enemy.hp = Math.max(0, enemy.hp - enemy.brine);
        this.float(i, `🧪 -${enemy.brine}`, "heal");
        this.say(`Brine eats at ${enemy.name} for ${enemy.brine}.`);
        enemy.brine = Math.max(0, enemy.brine - 1);
        if (enemy.hp === 0) { this.say(`${enemy.name} dissolves.`); continue; }
      }
      enemy.block = 0;
      const move = this.intentOf(enemy);
      enemy.moveIdx++;
      if (move.kind === "attack" || move.kind === "attackBlock") {
        const hits = move.hits || 1;
        for (let h = 0; h < hits; h++) {
          this.hurtHero(this.enemyDamage(enemy, move.dmg));
          if (this.hp === 0) break;
        }
        if (move.block) enemy.block += move.block;
      } else if (move.kind === "block") {
        enemy.block += move.block;
        this.say(`${enemy.name} braces behind ${move.block} Block.`);
      } else if (move.kind === "buff") {
        enemy.str += move.str;
        this.say(`${enemy.name} swells with the tide (+${move.str} Str).`);
      } else if (move.kind === "debuff") {
        c.heroWeak += move.weak;
        this.say(`${enemy.name} saps your strength (Weak ${move.weak}).`);
      }
      if (enemy.weak > 0) enemy.weak--;
      if (enemy.vuln > 0) enemy.vuln--;
      if (this.hp === 0) break;
    }
    if (this.hp === 0) { c.over = true; this.finishNode(); return; }
    if (this.checkCombatEnd()) return;
    this.startTurn();
  }

  checkCombatEnd() {
    const c = this.combat;
    if (!c || c.over) return false;
    if (c.enemies.every((e) => e.hp <= 0)) {
      c.over = true;
      this.winCombat();
      return true;
    }
    return false;
  }

  winCombat() {
    const kind = this.combat.kind;
    this.stats.fights++;
    if (kind === "elite") this.stats.elites++;
    let gold = kind === "boss" ? 120 : kind === "elite" ? 45 + this.rand(20) : 14 + this.rand(14);
    if (this.hasRelic("pearl")) gold += 25;
    this.gold += gold;
    this.stats.goldEarned += gold;
    if (this.hasRelic("flask")) this.heal(4);
    const choices = this.hasRelic("chart_case") ? 4 : 3;
    const pool = rewardPool();
    const cards = [];
    while (cards.length < choices) {
      const roll = this.rng();
      const rarity = kind === "elite" || kind === "boss"
        ? (roll < 0.35 ? "rare" : roll < 0.75 ? "uncommon" : "common")
        : (roll < 0.08 ? "rare" : roll < 0.38 ? "uncommon" : "common");
      const ofRarity = pool.filter((id) => CARDS[id].rarity === rarity && !cards.includes(id));
      if (ofRarity.length) cards.push(this.pick(ofRarity));
    }
    let relic = null;
    if (kind === "elite" || kind === "boss") {
      const unowned = Object.keys(RELICS).filter((id) => !this.hasRelic(id));
      if (unowned.length) relic = this.pick(unowned);
    }
    this.reward = { gold, cards, relic, kind };
    this.screen = "reward";
  }

  takeRewardCard(id) {
    if (id) {
      this.deck.push({ id, up: false });
      this.toast = `${CARDS[id].name} added to your deck.`;
    }
    if (this.reward && this.reward.relic) this.gainRelic(this.reward.relic);
    this.reward = null;
    this.finishNode();
  }

  gainRelic(id) {
    if (!this.hasRelic(id)) this.relics.push(id);
    if (id === "anchor_charm") { this.maxHp += 8; this.heal(8); }
    this.toast = `Relic: ${RELICS[id].name} — ${RELICS[id].text}`;
  }

  // ---------- rest / shop / event ----------
  restHeal() {
    this.heal(Math.floor(this.maxHp * 0.3));
    this.toast = "You sleep in a dry hammock and mend.";
    this.finishNode();
  }

  restUpgrade(deckIdx) {
    const card = this.deck[deckIdx];
    if (!card || card.up) return false;
    card.up = true;
    this.toast = `${CARDS[card.id].name} upgraded.`;
    this.finishNode();
    return true;
  }

  openShop() {
    const pool = this.shuffle(rewardPool());
    const price = (id) => CARDS[id].rarity === "rare" ? 150
      : CARDS[id].rarity === "uncommon" ? 90 : 55;
    const unowned = Object.keys(RELICS).filter((id) => !this.hasRelic(id));
    this.shop = {
      cards: pool.slice(0, 3).map((id) => ({ id, price: price(id) + this.rand(16), sold: false })),
      relic: unowned.length ? { id: this.pick(unowned), price: 160, sold: false } : null,
      removePrice: 75, removed: false, removing: false,
    };
    this.screen = "shop";
  }

  buyCard(i) {
    const item = this.shop.cards[i];
    if (!item || item.sold || this.gold < item.price) return false;
    this.gold -= item.price;
    item.sold = true;
    this.deck.push({ id: item.id, up: false });
    this.toast = `Bought ${CARDS[item.id].name}.`;
    return true;
  }

  buyRelic() {
    const item = this.shop.relic;
    if (!item || item.sold || this.gold < item.price) return false;
    this.gold -= item.price;
    item.sold = true;
    this.gainRelic(item.id);
    return true;
  }

  removeCard(deckIdx) {
    if (this.shop.removed || this.gold < this.shop.removePrice) return false;
    if (!this.deck[deckIdx]) return false;
    this.gold -= this.shop.removePrice;
    const [gone] = this.deck.splice(deckIdx, 1);
    this.shop.removed = true;
    this.shop.removing = false;
    this.toast = `${CARDS[gone.id].name} left with the tide.`;
    return true;
  }

  openEvent() {
    const events = [
      { id: "shrine", art: "🕯️", title: "A Shrine of Dry Candles",
        text: "Candles burn here that the flood never reached. Something old is listening.",
        options: [
          { label: "Pray", sub: "Heal 14 HP", run: (g) => { g.heal(14); return "Warmth returns to your hands."; } },
          { label: "Offer 40 gold", sub: "Gain a random relic",
            run: (g) => {
              if (g.gold < 40) return null;
              g.gold -= 40;
              const un = Object.keys(RELICS).filter((id) => !g.hasRelic(id));
              if (un.length) g.gainRelic(g.pick(un));
              return "The candles bow toward you.";
            } },
          { label: "Leave", sub: "Nothing happens", run: () => "You back away quietly." },
        ] },
      { id: "wreck", art: "🚢", title: "The Beached Wreck",
        text: "A hull split open on the stairs, its strongbox still chained to the mast.",
        options: [
          { label: "Force the strongbox", sub: "Gain 70 gold, lose 6 HP",
            run: (g) => { g.gold += 70; g.hp = Math.max(1, g.hp - 6); return "Gold, and splinters."; } },
          { label: "Search the cabins", sub: "Add a random card to your deck",
            run: (g) => {
              const id = g.pick(rewardPool());
              g.deck.push({ id, up: false });
              return `You find a waterlogged page: ${CARDS[id].name}.`;
            } },
          { label: "Leave", sub: "Nothing happens", run: () => "The wreck keeps its secrets." },
        ] },
      { id: "pool", art: "🌑", title: "A Pool That Reflects Wrong",
        text: "Your reflection is holding cards you do not own, and smiling.",
        options: [
          { label: "Trade reflections", sub: "Upgrade a random card, lose 5 max HP",
            run: (g) => {
              const plain = g.deck.filter((c) => !c.up);
              if (plain.length) g.pick(plain).up = true;
              g.maxHp = Math.max(20, g.maxHp - 5);
              g.hp = Math.min(g.hp, g.maxHp);
              return "Your reflection rows away, satisfied.";
            } },
          { label: "Drink", sub: "Heal to full, gain a Brine Dart",
            run: (g) => { g.hp = g.maxHp; g.deck.push({ id: "brine_dart", up: false });
              return "It tastes of pennies and storms."; } },
          { label: "Leave", sub: "Nothing happens", run: () => "You do not look back." },
        ] },
    ];
    this.event = this.pick(events);
    this.screen = "event";
  }

  chooseEvent(i) {
    const opt = this.event.options[i];
    const result = opt.run(this);
    if (result === null) { this.toast = "You cannot afford that."; return false; }
    this.toast = result;
    this.event = null;
    this.finishNode();
    return true;
  }

  score() {
    return this.floor * 100 + this.stats.fights * 40 + this.stats.elites * 120 +
      this.deck.length * 5 + this.relics.length * 60 + (this.won ? 1000 : 0) +
      Math.max(0, this.hp) * 2;
  }

  rank() {
    const s = this.score();
    if (this.won && s >= 2600) return "Admiral of the Drowned Deck";
    if (this.won) return "Captain of the Ebb Tide";
    if (s >= 1400) return "Storm Reader";
    if (s >= 900) return "Tide Reader";
    if (s >= 500) return "Deckhand of the Deep";
    return "Flotsam";
  }
}
