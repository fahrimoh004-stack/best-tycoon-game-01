# Lantern Lane — Night Market Tycoon

[![Make.fun competition](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![Rank](https://make.fun/badge/best-tycoon-game-20261203-0400/fahrimoh004-stack/best-tycoon-game-01/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![Reward](https://make.fun/badge/best-tycoon-game-20261203-0400/fahrimoh004-stack/best-tycoon-game-01/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)

An original offline tycoon game for the [make.fun "Make the best tycoon game" bounty](https://make.fun/bounty/best-tycoon-game-20261203-0400).

## The game

You run a night market lane for seven evenings. Start with $600 and eight
empty plots. Build stalls, serve the crowd that strolls the lane, and bank a
profit before the week ends.

- **Five stall types**, each with its own cost, price and character: Noodle
  Cart ($120), Bubble Tea Stand ($200), Kite & Toy Stall ($260), Lantern
  Game Booth ($320), and the Moonlight Stage ($500), whose music lifts every
  other stall's takings by 25%.
- **Build, upgrade, sell**: stalls upgrade to Level 3 (40% more per guest,
  faster service) or sell back for 60% of what you spent.
- **Demand shifts**: drizzle thins the crowd but bubble tea sells 1.5× in
  the rain; Lantern Festival nights pack the lane; a cool breeze brings
  strollers out.
- **Customers you can watch**: they walk in, queue with a patience ring,
  pay with a visible coin float, and leave happy — or storm off when the
  queue is too slow.
- **A ledger that updates**: every day's income, upkeep and profit, plus a
  final profit screen with the full week, a total, and a star rating.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

- **Mouse**: click an empty plot to build, click a stall to upgrade or sell,
  click the HUD buttons to pause, change speed, open the ledger or end the day.
- **Keyboard**: 1–5 pick a stall type, Space pauses, F toggles speed,
  L opens the ledger, M mutes, Enter ends the day, Esc closes panels.

Everything is hand-drawn on canvas with synthesized WebAudio sound effects.
No network requests, no libraries, no build step — open `game/index.html`
from any static server and play.

## Entry

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with `vendor/makefun-game.ts`
(the kit's copy, unchanged). Screenshots are real renders of the game's own
code, taken in desktop Chrome.
