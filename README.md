[![Make the best roguelike deckbuilder game](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/tidy-marten-51/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard)
[![Reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/tidy-marten-51/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

# Saltbound — The Drowned Deck

A roguelike deckbuilder that runs entirely in your browser: no build step,
no libraries, no network. The sea took the city stair by stair, and
something at the top is dealing the cards. You are the tide-reader, climbing
nine flooded floors with a deck the water keeps changing.

## The climb

Each run deals a fresh **branching map** of nine floors — battles, elites,
campfires, shops and strange events — ending at **The Drowned Captain**.
Combat is turn-based card play: **3 Tide (energy)** a turn, a hand of five,
draw and discard piles that reshuffle, and enemies whose **intents** are
shown above their heads, so every block, Weak and Vulnerable is a decision,
not a guess. **Brine** eats enemies at the start of their turn. Wins pay
gold and a choice of one of three cards from a pool of 26 (commons,
uncommons and rares like *Call the Kraken* and *Ghost Ship*); elites and
the Captain also drop **relics** with passive effects. Campfires heal or
upgrade a card, the Flotsam Exchange sells cards and relics and removes
cards from your deck, and events trade HP, gold and max HP for power.
Every card can be upgraded; every run is seeded, scored and ranked, from
Flotsam to Admiral of the Drowned Deck.

## How to play

| Input | What it does |
| --- | --- |
| Mouse click | Play a card, pick a target, choose a room |
| 1–9 | Play the card in that hand slot |
| E / Space | End turn |
| D | View your deck |
| M | Peek at the map |
| Enter | Begin the climb |
| R | Deal again after a run ends |

All sound — the sea-drone, card foley, hits, gold, victory — is synthesized
live with WebAudio. There are no audio or image files, and nothing is
fetched from the network.

## How to run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Add `?seed=123` for a
different run, or replay the same climb with the same seed. To take the
screenshots, open `?shot=play`, `?shot=map`, `?shot=start` and `?shot=boss`
(each with `&seed=1`).

## Layout

- `game/index.html` — the page and all of its styling.
- `game/src/cards.js` — 26 cards, 8 enemies, encounters and relics as data.
- `game/src/engine.js` — run state, map generation and combat rules.
- `game/src/render.js` — every screen: title, map, combat, reward, rest, shop, event, end.
- `game/src/audio.js` — synthesized sea-drone and effects (WebAudio, no files).
- `game/src/main.js` — input, screen flow and the screenshot scenes.
- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

## License

MIT — see [LICENSE](LICENSE).
