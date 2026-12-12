// Saltbound — entry point: input, screen flow, screenshot scenes.
// The rules live in engine.js, the drawing in render.js, the data in
// cards.js. This file only forwards clicks and keys into the engine and
// re-renders, plus sets up the four fixed ?shot= scenes for screenshots.

import { Game } from "./engine.js";
import { render } from "./render.js";
import { ensureAudio, toggleMute, sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 1) >>> 0;
const shot = params.get("shot");

let game = new Game(seed);
const ui = { deckOpen: false, mapPeek: false, upgrading: false };
const app = document.getElementById("app");

let toastTimer = null;
function draw() {
  app.innerHTML = render(game, ui);
  if (game.toast) {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { game.toast = null; draw(); }, 3400);
  }
  // Floating combat numbers are one-shot CSS animations; clear them so a
  // re-render does not replay old ones.
  if (game.floats.length) {
    const seen = game.floatSeq;
    setTimeout(() => {
      game.floats = game.floats.filter((f) => f.id > seen);
    }, 1150);
  }
}

function afterCombatAction(before) {
  if (game.screen === "reward") sfx.win();
  else if (game.screen === "end") (game.won ? sfx.win : sfx.lose)();
  else if (game.hp < before) sfx.hurt();
}

function handle(action, arg) {
  ensureAudio();
  const hpBefore = game.hp;
  switch (action) {
    case "start":
      game.startRun();
      sfx.turn();
      break;
    case "restart":
      game = new Game((Math.random() * 1e9) >>> 0);
      ui.deckOpen = ui.mapPeek = ui.upgrading = false;
      game.startRun();
      break;
    case "node":
      if (game.enterNode(Number(arg))) sfx.click();
      break;
    case "card": {
      const result = game.clickCard(Number(arg));
      if (result === "played") { sfx.card(); sfx.attack(); }
      else if (result === "select") sfx.click();
      break;
    }
    case "enemy":
      if (game.clickEnemy(Number(arg))) { sfx.card(); sfx.attack(); }
      break;
    case "endturn":
      game.endTurn();
      sfx.turn();
      break;
    case "reward":
      game.takeRewardCard(arg || null);
      sfx.gold();
      break;
    case "rest-heal":
      game.restHeal();
      sfx.heal();
      break;
    case "rest-upgrade":
      ui.upgrading = true;
      break;
    case "upgrade":
      if (game.restUpgrade(Number(arg))) { ui.upgrading = false; sfx.gold(); }
      break;
    case "buy":
      if (game.buyCard(Number(arg))) sfx.gold();
      break;
    case "buy-relic":
      if (game.buyRelic()) sfx.gold();
      break;
    case "shop-remove":
      game.shop.removing = true;
      break;
    case "shop-back":
      game.shop.removing = false;
      break;
    case "remove":
      if (game.removeCard(Number(arg))) sfx.card();
      break;
    case "leave":
      game.shop = null;
      game.finishNode();
      break;
    case "event":
      if (game.chooseEvent(Number(arg))) sfx.click();
      break;
    case "deck":
      ui.deckOpen = !ui.deckOpen;
      ui.mapPeek = false;
      break;
    case "mapview":
      ui.mapPeek = !ui.mapPeek;
      ui.deckOpen = false;
      break;
    case "mute":
      game.toast = toggleMute() ? "Sound off." : "Sound on.";
      break;
    default:
      return;
  }
  afterCombatAction(hpBefore);
  draw();
}

app.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (el) handle(el.dataset.action, el.dataset.arg);
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "d") return handle("deck");
  if (key === "m") return handle("mapview");
  if (game.screen === "title" && (key === "enter" || key === " ")) {
    return handle("start");
  }
  if (game.screen === "end" && key === "r") return handle("restart");
  if (game.screen === "combat") {
    if (key === "e" || key === " ") return handle("endturn");
    const n = Number(key);
    if (n >= 1 && n <= 9 && game.combat.hand[n - 1]) {
      return handle("card", String(n - 1));
    }
  }
  if (game.screen === "reward") {
    const n = Number(key);
    if (n >= 1 && game.reward.cards[n - 1]) {
      return handle("reward", game.reward.cards[n - 1]);
    }
  }
});

// ---------- screenshot scenes (?shot=play|map|start|boss) ----------
// Each scene drives the real engine into a representative state, so the
// screenshots are renders of actual gameplay, not mock-ups.
function setupShot(name) {
  if (name === "start") {
    game.screen = "title";
    return;
  }
  game.startRun();
  if (name === "map") {
    // Walk a plausible route so the map shows progress and lit choices.
    game.node = game.map[2][1].id;
    game.floor = 3;
    game.map[0][1].done = true;
    game.map[1][1].done = true;
    game.map[2][1].done = true;
    game.hp = 54;
    game.gold = 137;
    game.relics = ["compass", "lantern"];
    game.deck.push({ id: "harpoon", up: true }, { id: "riptide", up: false },
                   { id: "whetstone", up: false });
    game.screen = "map";
    return;
  }
  if (name === "boss") {
    game.floor = 9;
    game.hp = 47;
    game.gold = 212;
    game.relics = ["compass", "hook", "bell"];
    game.deck.push({ id: "cannon", up: true }, { id: "maelstrom", up: false },
                   { id: "kraken", up: false }, { id: "coral_armor", up: true },
                   { id: "parry", up: false }, { id: "undertow", up: false });
    game.startCombat("boss");
    const c = game.combat;
    c.enemies[0].hp = 96;
    c.enemies[0].brine = 5;
    c.enemies[0].vuln = 2;
    c.heroBlock = 11;
    c.heroStr = 2;
    c.hand = [
      { id: "kraken", up: false }, { id: "cannon", up: true },
      { id: "anchor", up: false }, { id: "deep_breath", up: false },
      { id: "flurry", up: true },
    ];
    c.energy = 3;
    game.say("The Drowned Captain rises from the bilge.");
    game.say("Brine eats at The Drowned Captain for 5.");
    return;
  }
  // play: mid-fight against an elite and a gull, rich hand, statuses up.
  game.floor = 4;
  game.hp = 58;
  game.gold = 164;
  game.relics = ["compass", "hook"];
  game.deck.push({ id: "harpoon", up: false }, { id: "shell", up: true },
                 { id: "storm_surge", up: false }, { id: "rum", up: false },
                 { id: "brine_dart", up: false });
  game.startCombat("elite");
  const c = game.combat;
  // Make it a two-enemy scene regardless of the seeded encounter roll.
  if (c.enemies.length === 1) {
    game.startCombat("battle");
    const c2 = game.combat;
    c2.enemies[0] = { key: "golem", name: "Ballast Golem", art: "🗿", hp: 41,
      maxHp: 63, block: 8, str: 3, weak: 0, vuln: 2, brine: 4, moveIdx: 0, elite: true };
    if (c2.enemies.length === 1) {
      c2.enemies.push({ key: "gull", name: "Harbor Gull", art: "🕊️", hp: 17,
        maxHp: 27, block: 0, str: 2, weak: 1, vuln: 0, brine: 0, moveIdx: 1 });
    }
  }
  const fight = game.combat;
  if (fight.enemies[1]) { fight.enemies[1].hp = 17; fight.enemies[1].maxHp = 27; }
  fight.heroBlock = 9;
  fight.heroStr = 1;
  fight.hand = [
    { id: "storm_surge", up: false }, { id: "harpoon", up: false },
    { id: "shell", up: true }, { id: "gull_screech", up: false },
    { id: "strike", up: false },
  ];
  fight.energy = 3;
  game.say("Something large blocks the stair.");
  game.say("You play Brine Dart. Brine 4 on Ballast Golem.");
}

if (shot) setupShot(shot);
draw();
window.__shotReady = true;
// Exposed for the local playtest harness; harmless in the browser.
window.__game = () => game;
