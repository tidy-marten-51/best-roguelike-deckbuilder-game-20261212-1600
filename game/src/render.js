// Saltbound — DOM rendering. render(game, ui) returns the full HTML for
// #app; main.js swaps it in and handles clicks by data-action attributes.

import { CARDS, RELICS, cardDef } from "./cards.js";

const NODE_ART = { battle: "⚔️", elite: "👹", rest: "🔥", shop: "🛒", event: "❓", boss: "💀" };
const NODE_NAME = { battle: "BATTLE", elite: "ELITE", rest: "REST", shop: "SHOP",
                    event: "EVENT", boss: "THE CAPTAIN" };

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

export function cardHtml(card, opts = {}) {
  const def = cardDef(card.id, card.up);
  const classes = ["card", def.type, `rarity-${def.rarity}`];
  if (opts.unplayable) classes.push("unplayable");
  if (opts.selected) classes.push("selected");
  const action = opts.action ? ` data-action="${opts.action}" data-arg="${opts.arg ?? ""}"` : "";
  const hotkey = opts.hotkey ? `<div class="hotkey">${opts.hotkey}</div>` : "";
  return `<div class="${classes.join(" ")}"${action} title="${esc(def.name)}">
    <div class="cost">${def.cost}</div>
    <div class="cname">${esc(def.name)}${def.upgraded ? "+" : ""}</div>
    <div class="cart">${def.art}</div>
    <div class="ctype">${def.type.toUpperCase()} · ${def.rarity.toUpperCase()}</div>
    <div class="ctext">${def.text}</div>${hotkey}
  </div>`;
}

function badges(p) {
  const out = [];
  if (p.block > 0) out.push(`<span class="badge block">🛡️ ${p.block}</span>`);
  if (p.str > 0) out.push(`<span class="badge str">💪 ${p.str}</span>`);
  if (p.weak > 0) out.push(`<span class="badge weak">⬇️ Weak ${p.weak}</span>`);
  if (p.vuln > 0) out.push(`<span class="badge vuln">🎯 Vuln ${p.vuln}</span>`);
  if (p.brine > 0) out.push(`<span class="badge brine">🧪 Brine ${p.brine}</span>`);
  return out.join("");
}

function topbar(g) {
  const hpPct = Math.max(0, Math.round((g.hp / g.maxHp) * 100));
  const relics = g.relics.map((id) =>
    `<div class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].art}</div>`
  ).join("");
  return `<div id="topbar">
    <span class="brand">⚓ SALTBOUND</span>
    <span class="stat">❤️ <b>${g.hp}/${g.maxHp}</b></span>
    <span class="hpbar"><i style="width:${hpPct}%"></i></span>
    <span class="stat">🪙 <b>${g.gold}</b></span>
    <span class="stat">🗼 Floor <b>${Math.max(1, g.floor)}/9</b></span>
    <span class="stat">🃏 Deck <b>${g.deck.length}</b></span>
    <div class="relics">${relics}</div>
    <span class="spacer"></span>
    <button class="topbtn" data-action="deck">Deck (D)</button>
    <button class="topbtn" data-action="mapview">Map (M)</button>
    <button class="topbtn" data-action="mute">Sound</button>
  </div>`;
}

function backdrop() {
  let stars = "";
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % 1280;
    const y = (i * 97) % 430;
    const r = 1 + (i % 3) * 0.7;
    stars += `<circle cx="${x}" cy="${y}" r="${r}" fill="#cfe8ea" opacity="${0.25 + (i % 5) * 0.12}"/>`;
  }
  return `<svg class="stars" width="1280" height="800">${stars}
    <circle cx="1130" cy="96" r="44" fill="#f2e7c9" opacity="0.9"/>
    <circle cx="1112" cy="84" r="40" fill="#0a2436" opacity="0.55"/></svg>
    <div class="wave a"></div><div class="wave b"></div>`;
}

function titleScreen(g) {
  return `<div class="screen center">
    <div style="font-size:64px">🃏🌊💀</div>
    <h1 class="title">SALTBOUND</h1>
    <div class="subtitle">— the drowned deck —</div>
    <p class="lore">The sea took the city stair by stair, and something at the top
      is dealing the cards. You are the tide-reader: climb nine flooded floors,
      build a deck from what the water gives up, and face
      <b>The Drowned Captain</b> before the tide comes back in.</p>
    <button class="bigbtn" data-action="start">⚓ &nbsp;BEGIN THE CLIMB</button>
    <div class="keys"><b>1–9</b> play card &nbsp; <b>E</b> end turn &nbsp;
      <b>D</b> deck &nbsp; <b>M</b> map &nbsp; mouse works too</div>
    <div class="keys">Seed ${g.seed} · every run is dealt from it</div>
  </div>`;
}

function mapScreen(g, peek = false) {
  const avail = peek ? [] : g.availableNodes().map((n) => n.id);
  const pos = (n) => ({
    x: 190 + ((n.col + 0.5) / n.cols) * 900,
    y: 642 - n.row * 63,
  });
  let edges = "";
  for (const row of g.map) for (const n of row) {
    for (const nextId of n.next) {
      const a = pos(n);
      const b = pos(g.nodeById(nextId));
      const lit = g.node === n.id && avail.includes(nextId);
      edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
        stroke="${lit ? "#f2d492" : "#3d5c66"}" stroke-width="${lit ? 3.5 : 2}"
        stroke-dasharray="7 6" opacity="${lit ? 0.95 : 0.6}"/>`;
    }
  }
  let nodes = "";
  for (const row of g.map) for (const n of row) {
    const p = pos(n);
    const cls = ["mapnode"];
    if (n.kind === "boss") cls.push("boss");
    if (n.done) cls.push("done");
    if (g.node === n.id) cls.push("current");
    if (avail.includes(n.id)) cls.push("avail");
    const action = avail.includes(n.id) ? ` data-action="node" data-arg="${n.id}"` : "";
    nodes += `<div class="${cls.join(" ")}" style="left:${p.x}px;top:${p.y}px"${action}
      title="${NODE_NAME[n.kind]}">${NODE_ART[n.kind]}</div>
      <div class="maplab" style="left:${p.x}px;top:${p.y}px">${NODE_NAME[n.kind]}</div>`;
  }
  const heroAt = g.node === null ? { x: 640, y: 722 } : pos(g.nodeById(g.node));
  return `<div class="screen"><div id="mapwrap">
    <svg width="1280" height="746" style="position:absolute;inset:0">${edges}</svg>
    <div class="maptitle"><h2>THE DROWNED STAIR</h2>
      <p>${peek ? "Your route so far — press M to return."
        : g.node === null ? "Choose your first room. The water is rising."
        : "Choose the next room. Elites guard relics; fires mend; shops trade."}</p></div>
    ${nodes}
    <div style="position:absolute;left:${heroAt.x - 22}px;top:${heroAt.y - 66}px;
      font-size:38px;z-index:5;filter:drop-shadow(0 4px 6px #000)">🧙</div>
  </div></div>`;
}

function combatScreen(g) {
  const c = g.combat;
  const heroBadges = badges({ block: c.heroBlock, str: c.heroStr, weak: c.heroWeak });
  const floatsFor = (who, x, y) => g.floats
    .filter((f) => String(f.who) === String(who))
    .map((f, i) => `<div class="floatnum ${f.cls}" style="left:${x + (i % 3) * 34 - 30}px;top:${y - i * 8}px">${f.text}</div>`)
    .join("");
  const enemyX = [880, 1060, 700];
  let enemies = "";
  c.enemies.forEach((e, i) => {
    const x = c.enemies.length === 1 ? 880 : enemyX[i];
    const y = i === 2 ? 250 : 150;
    const pct = Math.max(0, Math.round((e.hp / e.maxHp) * 100));
    const calm = !g.intentText(e).includes("⚔️");
    const targetable = c.selected >= 0 && e.hp > 0;
    enemies += `<div class="fighter ${e.hp <= 0 ? "dead" : ""} ${targetable ? "targetable" : ""}"
        style="left:${x - 110}px;top:${y}px;width:220px"
        ${targetable ? `data-action="enemy" data-arg="${i}"` : ""}>
      ${e.hp > 0 ? `<div class="intent ${calm ? "calm" : ""}">${g.intentText(e)}</div>` : ""}
      <div class="art">${e.art}</div><div class="shadow"></div>
      <div class="name">${esc(e.name)}${e.elite ? " 👹" : ""}</div>
      <div class="plate"><span class="hpbar"><i style="width:${pct}%"></i></span>
      <div class="hpnum">❤️ ${e.hp}/${e.maxHp}</div>
      <div class="badges">${badges(e)}</div></div>
    </div>${floatsFor(i, x, y + 30)}`;
  });
  const hand = c.hand.map((card, i) => cardHtml(card, {
    action: "card", arg: i, hotkey: i + 1,
    unplayable: !g.playable(i), selected: c.selected === i,
  })).join("");
  const hint = c.selected >= 0
    ? `<div id="hint">Choose a target for ${esc(CARDS[c.hand[c.selected].id].name)}…</div>` : "";
  const log = g.log.map((line) => `<div>${esc(line)}</div>`).join("");
  return `<div class="screen"><div id="arena">
    <div id="log">${log}</div>
    <div class="fighter hero" style="left:150px;top:170px;width:240px">
      <div class="art">🧙</div><div class="shadow"></div>
      <div class="name">THE TIDE-READER</div>
      <div class="plate"><span class="hpbar"><i style="width:${Math.round(g.hp / g.maxHp * 100)}%"></i></span>
      <div class="hpnum">❤️ ${g.hp}/${g.maxHp}</div>
      <div class="badges">${heroBadges}</div></div>
    </div>${floatsFor("hero", 270, 200)}
    ${enemies}
    ${hint}
    <div id="handbar">
      <div class="pile" id="drawpile"><span>🂠 DRAW</span><span class="n">${c.drawPile.length}</span></div>
      <div id="energy"><span class="n">${c.energy}/${c.maxEnergy}</span><span class="lab">TIDE</span></div>
      <div id="hand">${hand}</div>
      <button id="endturn" data-action="endturn">END TURN ⏭</button>
      <div class="pile" id="discardpile"><span>DISCARD</span><span class="n">${c.discard.length}</span></div>
    </div>
  </div></div>`;
}

function rewardScreen(g) {
  const r = g.reward;
  const cards = r.cards.map((id, i) =>
    cardHtml({ id, up: false }, { action: "reward", arg: id, hotkey: i + 1 })).join("");
  const relic = r.relic
    ? `<p style="margin-top:14px;font-size:20px">${RELICS[r.relic].art}
       <b>${esc(RELICS[r.relic].name)}</b> — ${esc(RELICS[r.relic].text)}</p>` : "";
  return `<div class="screen center"><div class="panel">
    <h2>${r.kind === "boss" ? "THE CAPTAIN FALLS" : r.kind === "elite" ? "ELITE SLAIN" : "VICTORY"}</h2>
    <p>The water gives up <b style="color:#ffd76a">🪙 ${r.gold} gold</b>.${relic}</p>
    <p style="margin-top:8px">Take a card for your deck:</p>
    <div class="choices">${cards}</div>
    <button class="skipbtn" data-action="reward" data-arg="">Skip — keep the deck lean</button>
  </div></div>`;
}

function restScreen(g, ui) {
  if (ui.upgrading) {
    const cards = g.deck.map((card, i) => card.up ? "" :
      cardHtml(card, { action: "upgrade", arg: i })).join("");
    return `<div class="screen"><div id="deckview">
      <h2>🔨 UPGRADE A CARD</h2>
      <p style="text-align:center;color:#a9cdd2;margin-top:6px">Sharpen one card by the fire.</p>
      <div class="deckgrid">${cards}</div></div></div>`;
  }
  const healAmt = Math.floor(g.maxHp * 0.3);
  return `<div class="screen center"><div class="panel">
    <div style="font-size:72px">🔥</div>
    <h2>A DRY LANDING</h2>
    <p>A fire in a brazier the flood cannot reach. Rest, or work.</p>
    <button class="optbtn" data-action="rest-heal">😴 Rest
      <small>Heal ${healAmt} HP (30% of max)</small></button>
    <button class="optbtn" data-action="rest-upgrade">🔨 Upgrade a card
      <small>Make one card permanently stronger</small></button>
  </div></div>`;
}

function shopScreen(g) {
  const s = g.shop;
  if (s.removing) {
    const cards = g.deck.map((card, i) =>
      cardHtml(card, { action: "remove", arg: i })).join("");
    return `<div class="screen"><div id="deckview">
      <h2>🗑️ LEAVE A CARD WITH THE TIDE — 🪙 ${s.removePrice}</h2>
      <div class="deckgrid">${cards}</div>
      <div style="text-align:center"><button class="skipbtn" data-action="shop-back">Back</button></div>
    </div></div>`;
  }
  const items = s.cards.map((item, i) => `<div class="shopitem ${item.sold ? "sold" : ""}">
    ${cardHtml({ id: item.id, up: false }, { action: "buy", arg: i })}
    <div class="price">🪙 ${item.price}${item.sold ? " · SOLD" : ""}</div></div>`).join("");
  const relic = s.relic ? `<div class="shopitem ${s.relic.sold ? "sold" : ""}">
    <div class="card power rarity-rare" data-action="buy-relic">
      <div class="cname">${esc(RELICS[s.relic.id].name)}</div>
      <div class="cart">${RELICS[s.relic.id].art}</div>
      <div class="ctype">RELIC</div>
      <div class="ctext">${esc(RELICS[s.relic.id].text)}</div></div>
    <div class="price">🪙 ${s.relic.price}${s.relic.sold ? " · SOLD" : ""}</div></div>` : "";
  return `<div class="screen center"><div class="panel" style="max-width:1120px">
    <h2>🛒 THE FLOTSAM EXCHANGE</h2>
    <p>“Everything the sea didn't want, friend.” &nbsp; You hold
      <b style="color:#ffd76a">🪙 ${g.gold}</b>.</p>
    <div class="shopgrid">${items}${relic}</div>
    <button class="optbtn" data-action="shop-remove" ${s.removed || g.gold < s.removePrice ? "disabled" : ""}>
      🗑️ Card removal — 🪙 ${s.removePrice}
      <small>${s.removed ? "Already used at this shop" : "Leave one card with the tide, forever"}</small></button>
    <button class="skipbtn" data-action="leave">Leave the shop</button>
  </div></div>`;
}

function eventScreen(g) {
  const e = g.event;
  const opts = e.options.map((o, i) =>
    `<button class="optbtn" data-action="event" data-arg="${i}">${esc(o.label)}
     <small>${esc(o.sub)}</small></button>`).join("");
  return `<div class="screen center"><div class="panel">
    <div style="font-size:72px">${e.art}</div>
    <h2>${esc(e.title).toUpperCase()}</h2>
    <p>${esc(e.text)}</p>${opts}
  </div></div>`;
}

function endScreen(g) {
  const s = g.stats;
  return `<div class="screen center">
    <div style="font-size:84px">${g.won ? "👑🌅⚓" : "🌊💀🃏"}</div>
    <h1 class="title" style="font-size:64px">${g.won ? "THE TIDE TURNS" : "THE TIDE TAKES YOU"}</h1>
    <div class="subtitle">${g.won
      ? "The Captain's deck scatters on the wind. The city can breathe again."
      : "Your cards drift down to join his."}</div>
    <div class="panel" style="padding:22px 44px">
      <p style="font-size:21px">Rank: <b style="color:#ffd76a">${g.rank()}</b> · Score <b>${g.score()}</b></p>
      <p style="margin-top:8px">Floor ${Math.max(1, g.floor)}/9 · Fights won ${s.fights} ·
        Elites ${s.elites} · Cards played ${s.cardsPlayed} ·
        Damage dealt ${s.damageDealt} · Deck ${g.deck.length} · Relics ${g.relics.length}</p>
    </div>
    <button class="bigbtn" data-action="restart">↻ &nbsp;DEAL AGAIN</button>
    <div class="keys">or press <b>R</b></div>
  </div>`;
}

function deckView(g) {
  const sorted = [...g.deck].sort((a, b) =>
    CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  const cards = sorted.map((card) => cardHtml(card)).join("");
  return `<div id="deckview"><h2>🃏 YOUR DECK — ${g.deck.length} CARDS</h2>
    <p style="text-align:center;color:#a9cdd2;margin-top:6px">Press D or click Deck to return.</p>
    <div class="deckgrid">${cards}</div></div>`;
}

export function render(g, ui) {
  let body = "";
  if (ui.deckOpen) body = deckView(g);
  else if (ui.mapPeek && g.screen !== "map" && g.screen !== "title") body = mapScreen(g, true);
  else if (g.screen === "title") body = titleScreen(g);
  else if (g.screen === "map") body = mapScreen(g);
  else if (g.screen === "combat") body = combatScreen(g);
  else if (g.screen === "reward") body = rewardScreen(g);
  else if (g.screen === "rest") body = restScreen(g, ui);
  else if (g.screen === "shop") body = shopScreen(g);
  else if (g.screen === "event") body = eventScreen(g);
  else if (g.screen === "end") body = endScreen(g);
  const toast = g.toast ? `<div class="toast">${esc(g.toast)}</div>` : "";
  const bar = g.screen === "title" ? "" : topbar(g);
  return `${backdrop()}${bar}${body}${toast}`;
}
