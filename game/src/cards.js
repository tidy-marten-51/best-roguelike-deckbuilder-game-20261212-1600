// Saltbound — card, enemy and relic definitions.
// Every card is a plain record; the engine in engine.js interprets the
// effect fields. `up` is the upgraded version's overrides (rest sites and
// one event can upgrade a card, shown with a + after its name).
//
// Effect fields: dmg, hits, block, draw, energy, str (strength), weak,
// vuln (vulnerable), brine (poison that ticks at the enemy's turn start),
// heal, gold, exhaust (card leaves the fight), all (hits every enemy),
// selfDmg, retainBlock (power), thorns (power), drawPerTurn (power),
// energyPerTurn (power), strPerTurn (power).

export const CARDS = {
  // ---- starter deck ----
  strike:   { name: "Salt Strike", cost: 1, type: "attack", rarity: "starter", art: "🗡️",
              text: "Deal <b>6</b> damage.", dmg: 6, up: { dmg: 9, text: "Deal <b>9</b> damage." } },
  guard:    { name: "Tide Guard", cost: 1, type: "skill", rarity: "starter", art: "🛡️",
              text: "Gain <b>5</b> Block.", block: 5, up: { block: 8, text: "Gain <b>8</b> Block." } },
  lash:     { name: "Kelp Lash", cost: 1, type: "attack", rarity: "starter", art: "🌿",
              text: "Deal <b>4</b> damage. Apply <b>1</b> Weak.", dmg: 4, weak: 1,
              up: { dmg: 6, weak: 2, text: "Deal <b>6</b> damage. Apply <b>2</b> Weak." } },

  // ---- common ----
  harpoon:  { name: "Harpoon Throw", cost: 1, type: "attack", rarity: "common", art: "🔱",
              text: "Deal <b>8</b> damage.", dmg: 8, up: { dmg: 11, text: "Deal <b>11</b> damage." } },
  shell:    { name: "Barnacle Shell", cost: 1, type: "skill", rarity: "common", art: "🐚",
              text: "Gain <b>8</b> Block.", block: 8, up: { block: 11, text: "Gain <b>11</b> Block." } },
  brine_dart:{ name: "Brine Dart", cost: 1, type: "attack", rarity: "common", art: "🧪",
              text: "Deal <b>3</b> damage. Apply <b>3</b> Brine.", dmg: 3, brine: 3,
              up: { dmg: 5, brine: 4, text: "Deal <b>5</b> damage. Apply <b>4</b> Brine." } },
  riptide:  { name: "Riptide", cost: 1, type: "attack", rarity: "common", art: "🌊",
              text: "Deal <b>5</b> damage to <b>ALL</b> enemies.", dmg: 5, all: true,
              up: { dmg: 7, text: "Deal <b>7</b> damage to <b>ALL</b> enemies." } },
  deep_breath:{ name: "Deep Breath", cost: 0, type: "skill", rarity: "common", art: "🫧",
              text: "Draw <b>2</b> cards.", draw: 2,
              up: { draw: 3, text: "Draw <b>3</b> cards." } },
  anchor:   { name: "Drop Anchor", cost: 2, type: "skill", rarity: "common", art: "⚓",
              text: "Gain <b>14</b> Block.", block: 14,
              up: { block: 18, text: "Gain <b>18</b> Block." } },
  gull_screech:{ name: "Gull Screech", cost: 1, type: "skill", rarity: "common", art: "🕊️",
              text: "Apply <b>2</b> Weak and <b>2</b> Vulnerable.", weak: 2, vuln: 2,
              up: { weak: 3, vuln: 3, text: "Apply <b>3</b> Weak and <b>3</b> Vulnerable." } },
  flurry:   { name: "Cutlass Flurry", cost: 1, type: "attack", rarity: "common", art: "⚔️",
              text: "Deal <b>3</b> damage <b>3</b> times.", dmg: 3, hits: 3,
              up: { dmg: 4, text: "Deal <b>4</b> damage <b>3</b> times." } },
  mend:     { name: "Sailor's Mend", cost: 1, type: "skill", rarity: "common", art: "🪡",
              text: "Heal <b>6</b> HP. Exhaust.", heal: 6, exhaust: true,
              up: { heal: 10, text: "Heal <b>10</b> HP. Exhaust." } },

  // ---- uncommon ----
  cannon:   { name: "Deck Cannon", cost: 2, type: "attack", rarity: "uncommon", art: "💣",
              text: "Deal <b>18</b> damage.", dmg: 18,
              up: { dmg: 24, text: "Deal <b>24</b> damage." } },
  storm_surge:{ name: "Storm Surge", cost: 2, type: "attack", rarity: "uncommon", art: "⛈️",
              text: "Deal <b>11</b> damage to <b>ALL</b> enemies.", dmg: 11, all: true,
              up: { dmg: 15, text: "Deal <b>15</b> damage to <b>ALL</b> enemies." } },
  rum:      { name: "Captain's Rum", cost: 0, type: "skill", rarity: "uncommon", art: "🍾",
              text: "Gain <b>2</b> Energy. Exhaust.", energy: 2, exhaust: true,
              up: { energy: 3, text: "Gain <b>3</b> Energy. Exhaust." } },
  whetstone:{ name: "Whetstone", cost: 1, type: "power", rarity: "uncommon", art: "🪨",
              text: "Gain <b>2</b> Strength.", str: 2,
              up: { str: 3, text: "Gain <b>3</b> Strength." } },
  coral_armor:{ name: "Coral Armor", cost: 1, type: "power", rarity: "uncommon", art: "🪸",
              text: "At the start of your turn, gain <b>3</b> Block.", blockPerTurn: 3,
              up: { blockPerTurn: 5, text: "At the start of your turn, gain <b>5</b> Block." } },
  undertow: { name: "Undertow", cost: 1, type: "skill", rarity: "uncommon", art: "🌀",
              text: "Apply <b>6</b> Brine.", brine: 6,
              up: { brine: 9, text: "Apply <b>9</b> Brine." } },
  parry:    { name: "Riposte", cost: 1, type: "attack", rarity: "uncommon", art: "🤺",
              text: "Gain <b>6</b> Block. Deal <b>7</b> damage.", block: 6, dmg: 7,
              up: { block: 9, dmg: 10, text: "Gain <b>9</b> Block. Deal <b>10</b> damage." } },
  chart:    { name: "Star Chart", cost: 1, type: "skill", rarity: "uncommon", art: "🗺️",
              text: "Draw <b>3</b> cards. Gain <b>1</b> Energy. Exhaust.",
              draw: 3, energy: 1, exhaust: true,
              up: { draw: 4, text: "Draw <b>4</b> cards. Gain <b>1</b> Energy. Exhaust." } },
  blood_tide:{ name: "Blood Tide", cost: 1, type: "attack", rarity: "uncommon", art: "🩸",
              text: "Lose <b>3</b> HP. Deal <b>16</b> damage.", selfDmg: 3, dmg: 16,
              up: { dmg: 22, text: "Lose <b>3</b> HP. Deal <b>22</b> damage." } },
  lighthouse:{ name: "Lighthouse Beam", cost: 2, type: "skill", rarity: "uncommon", art: "🔦",
              text: "Apply <b>3</b> Vulnerable to <b>ALL</b> enemies. Draw <b>1</b>.",
              vuln: 3, all: true, draw: 1,
              up: { vuln: 4, draw: 2, text: "Apply <b>4</b> Vulnerable to <b>ALL</b> enemies. Draw <b>2</b>." } },

  // ---- rare ----
  kraken:   { name: "Call the Kraken", cost: 3, type: "attack", rarity: "rare", art: "🦑",
              text: "Deal <b>13</b> damage to <b>ALL</b> enemies <b>2</b> times.",
              dmg: 13, hits: 2, all: true,
              up: { dmg: 17, text: "Deal <b>17</b> damage to <b>ALL</b> enemies <b>2</b> times." } },
  maelstrom:{ name: "Maelstrom Heart", cost: 2, type: "power", rarity: "rare", art: "💙",
              text: "At the start of your turn, draw <b>1</b> extra card and gain <b>1</b> Energy.",
              drawPerTurn: 1, energyPerTurn: 1,
              up: { cost: 1, text: "At the start of your turn, draw <b>1</b> extra card and gain <b>1</b> Energy." } },
  ghost_ship:{ name: "Ghost Ship", cost: 2, type: "power", rarity: "rare", art: "👻",
              text: "Your Block is no longer removed at the start of your turn.",
              retainBlock: true,
              up: { cost: 1, text: "Your Block is no longer removed at the start of your turn." } },
  leviathan:{ name: "Leviathan's Maw", cost: 2, type: "attack", rarity: "rare", art: "🐋",
              text: "Deal <b>24</b> damage. Heal <b>6</b> HP.", dmg: 24, heal: 6,
              up: { dmg: 30, heal: 9, text: "Deal <b>30</b> damage. Heal <b>9</b> HP." } },
  siren:    { name: "Siren's Song", cost: 1, type: "skill", rarity: "rare", art: "🧜",
              text: "Apply <b>4</b> Weak and <b>4</b> Brine to <b>ALL</b> enemies. Exhaust.",
              weak: 4, brine: 4, all: true, exhaust: true,
              up: { weak: 5, brine: 6, text: "Apply <b>5</b> Weak and <b>6</b> Brine to <b>ALL</b> enemies. Exhaust." } },
  tide_crown:{ name: "Crown of Tides", cost: 1, type: "power", rarity: "rare", art: "👑",
              text: "At the start of your turn, gain <b>1</b> Strength.",
              strPerTurn: 1,
              up: { str: 1, text: "Gain <b>1</b> Strength. At the start of your turn, gain <b>1</b> Strength." } },
};

export const STARTER_DECK = [
  "strike", "strike", "strike", "strike",
  "guard", "guard", "guard", "guard",
  "lash", "lash",
];

export function cardDef(id, upgraded) {
  const base = CARDS[id];
  if (!base) return null;
  if (upgraded && base.up) return { ...base, ...base.up, id, upgraded: true };
  return { ...base, id, upgraded: false };
}

export function rewardPool() {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity !== "starter");
}

// Enemy intents cycle through `moves`: {kind:'attack', dmg, hits} |
// {kind:'block', block} | {kind:'buff', str} | {kind:'debuff', weak} |
// {kind:'attackBlock', dmg, block}
export const ENEMIES = {
  gull:      { name: "Harbor Gull", art: "🕊️", hp: [20, 26],
               moves: [{ kind: "attack", dmg: 7 }, { kind: "attack", dmg: 4, hits: 2 },
                       { kind: "buff", str: 2 }] },
  crab:      { name: "Reef Crab", art: "🦀", hp: [28, 36],
               moves: [{ kind: "attackBlock", dmg: 6, block: 6 }, { kind: "attack", dmg: 10 },
                       { kind: "block", block: 12 }] },
  jelly:     { name: "Lantern Jelly", art: "🪼", hp: [22, 28],
               moves: [{ kind: "debuff", weak: 1 }, { kind: "attack", dmg: 8 },
                       { kind: "attack", dmg: 6, brineSelf: true }] },
  smuggler:  { name: "Drowned Smuggler", art: "🧟", hp: [34, 42],
               moves: [{ kind: "attack", dmg: 11 }, { kind: "attack", dmg: 6, hits: 2 },
                       { kind: "buff", str: 3 }] },
  eel:       { name: "Glass Eel", art: "🐍", hp: [26, 33],
               moves: [{ kind: "attack", dmg: 5, hits: 3 }, { kind: "debuff", weak: 2 },
                       { kind: "attack", dmg: 13 }] },
  golem:     { name: "Ballast Golem", art: "🗿", hp: [50, 60], elite: true,
               moves: [{ kind: "attack", dmg: 13 }, { kind: "block", block: 16 },
                       { kind: "attack", dmg: 8, hits: 2 }, { kind: "buff", str: 3 }] },
  siren_elite:{ name: "Widow of the Reef", art: "🧜‍♀️", hp: [54, 64], elite: true,
               moves: [{ kind: "debuff", weak: 2 }, { kind: "attack", dmg: 12 },
                       { kind: "attack", dmg: 7, hits: 2 }, { kind: "buff", str: 2 }] },
  captain:   { name: "The Drowned Captain", art: "💀", hp: [128, 128], boss: true,
               moves: [{ kind: "attack", dmg: 12 }, { kind: "attack", dmg: 7, hits: 3 },
                       { kind: "buff", str: 3 }, { kind: "attackBlock", dmg: 10, block: 14 },
                       { kind: "debuff", weak: 2 }] },
};

export const ENCOUNTERS = {
  battle: [["gull", "gull"], ["crab"], ["jelly", "gull"], ["smuggler"], ["eel", "jelly"],
           ["crab", "gull"], ["smuggler", "jelly"], ["eel", "eel"]],
  elite: [["golem"], ["siren_elite"], ["golem", "gull"]],
  boss: [["captain"]],
};

export const RELICS = {
  compass:  { name: "Brass Compass", art: "🧭", text: "Start each fight with 6 Block." },
  lantern:  { name: "Storm Lantern", art: "🏮", text: "Draw 1 extra card on turn 1." },
  pearl:    { name: "Black Pearl", art: "⚫", text: "Gain 25 gold after each fight." },
  flask:    { name: "Tide Flask", art: "🧴", text: "Heal 4 HP after each fight." },
  hook:     { name: "Iron Hook", art: "🪝", text: "Your attacks deal +1 damage." },
  bell:     { name: "Ship's Bell", art: "🔔", text: "Start each fight with 1 Strength." },
  chart_case:{ name: "Chart Case", art: "📜", text: "Card rewards offer 4 choices." },
  anchor_charm:{ name: "Anchor Charm", art: "⚓", text: "Gain 8 max HP and heal 8." },
};
