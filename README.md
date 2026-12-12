# Emberfall Reliquary

[![make.fun competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![make.fun rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/suchonamehzabin8-maker/best-roguelike-deckbuilder-game-20261212-1600/rank.svg?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![make.fun reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/suchonamehzabin8-maker/best-roguelike-deckbuilder-game-20261212-1600/reward.svg?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A complete roguelike deckbuilder in the browser. You are the lantern-bearer descending a
drowned cathedral-city: choose a path down the flooded nave, fight with a deck of
ember-lit relics and prayers, gather cards and relics, and face **the Keeper of Embers**
on the ninth floor before your light goes out. Every run is seeded — share `?seed=7`
and a friend gets the exact same descent.

![Mid-combat: hand, energy orbs, enemy intents](screenshots/1-cover.jpg)

## How to play

- **Map:** pick your next room each floor — Battle, Elite (relic reward), Rest (heal or
  upgrade a card), Merchant, Mystery event, Treasure, and the Boss at the top.
- **Combat:** you have 3 Energy per turn and draw 5 cards. Every enemy telegraphs its
  **intent** above its head (attack damage, block, buff, hex, or a charged mega-blow) —
  plan around it. Block absorbs damage and resets each turn; **Burn** ticks at end of
  turn, **Vulnerable** takes +50% damage, **Weak** deals −25%, **Strength** adds damage.
- **Rewards:** after each fight choose 1 of 3 cards (or skip to keep the deck lean) and
  collect gold. Elites and treasure grant **relics** with permanent run-long effects.
- **Deckbuilding:** 28 cards across Attack / Skill / Power and common / uncommon / rare —
  burn stacking, block-into-damage, draw engines, energy tricks, multi-hit and AoE.
  Upgrade cards at rest sites; buy and remove cards at the merchant.
- Death ends the run with a stats screen; beating the Keeper wins. Best floor, wins and
  runs are remembered locally.

## Controls

| Input | Action |
|---|---|
| Click card | Play it (attacks: then click a glowing enemy) |
| `1`–`9` | Play a card from hand |
| `E` / `Space` | End turn |
| `D` | View deck |
| `M` | View map |
| `Esc` / right-click | Cancel targeting / close overlay |

## Run it

Static files, no build step, no network: serve `game/` with any static server
(or `node serve.ts`, then open http://localhost:8080). Staged screenshot states:
`?shot=cover|map|reward|boss&seed=7`.

## Source layout

- `game/src/main.js` — run state, map generation, combat rules, screens, input
- `game/src/data.js` — every card, enemy, relic and event definition
- `game/src/art.js` — inline SVG icons and creature silhouettes (no image assets)
- `game/src/rng.js` — seeded RNG so runs replay exactly
- `game/src/audio.js` — tiny WebAudio synth for card/hit/win sounds
- `game/src/style.css` — the drowned-cathedral look: indigo, amber, glowing orbs
