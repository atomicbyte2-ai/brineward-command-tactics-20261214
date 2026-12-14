# Brineward Command

[![Bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/atomicbyte2-ai/brineward-command-tactics-20261214/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/atomicbyte2-ai/brineward-command-tactics-20261214/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A turn-based tactics game on flooded causeways. Five tide-wardens — Anchor,
Harpooner, Tidecaller, Sparkwright and Runner — hold lantern pylons against
rusted husk automatons across 8 named missions: rout, hold the pylon,
destroy the tide engine, escort the keeper, survive the bell, rescue the
signal runner. Every mission ends with a grade and a stats table.

Positioning is printed, never hidden: kelp is 25% cover, platforms give
+10% hit and +1 range, shallow water costs movement and spoils aim, walls
block line of sight, and flanking, marks and shield walls stack in the
damage preview card before you commit. Abilities combine — mark then
harpoon for +3, shove husks into deep water for 4, splash clustered husks,
chain arcs — and the combat log explains every miss ("MISS — KELP COVER
25%"). The husk AI pathfinds, flanks, prefers cover and finishes the
wounded. Mission rules change the plan: rising tides flood low tiles, fog
banks cut long shots, lantern light steadies aim, reinforcements climb from
the east water.

## How to play

Serve the game and open it in a desktop browser:

```
node serve.ts
# http://127.0.0.1:8080
```

Pick a mission on the board. Click a warden, click a blue tile to move
(the path preview counts the steps), hover a husk to read the damage
preview — hit %, damage range, cover, flank, counter risk — then click to
fire. End the turn and watch the husks move.

## Controls

- Mouse: select / move / attack, hover previews, ability plates
- Tab: cycle ready wardens · 1 / 2: abilities · 3: wait
- Space: end turn · D: danger zone (tiles husks can strike next turn)
- Arrows + Enter: keyboard cursor · Esc: cancel / pause · H: help

## Features

- 8 missions, 5 warden classes, 4 husk types, 6 terrains, 14 abilities
- Initiative strip, objective counters, par turns, S/A/B/C grades
- Deterministic seeds (`?seed=N`) and staged screenshot states (`?shot=`)
- Plain canvas, no libraries, no network, no build step
- `node dev/bot.mjs` playtests every mission headlessly over 12 seeds
