# BRINEWARD COMMAND — build notes

Turn-based tactics: five tide-wardens hold flooded causeways and lantern
pylons against rusted husk automatons, mission by mission, on one 12x9 grid.

## Brainstorm (6 identities, scored 1-5 per judge criterion)

Criteria: 1 complete tactics shown, 2 fun/depth, 3 feel/polish,
4 look/originality, 5 structure.

| # | Idea | Twist | 1 | 2 | 3 | 4 | 5 | Total |
|---|------|-------|---|---|---|---|---|-------|
| A | Brineward Command: tide-wardens vs rust husks on flooded causeways | Rising tide floods low tiles mid-mission; push enemies into deep water; lantern pylons buff nearby shots | 5 | 5 | 5 | 5 | 5 | 25 |
| B | Clockwork chess-duel in a bell foundry | Every unit is a bell; ringing stuns a row | 4 | 4 | 4 | 4 | 4 | 20 |
| C | Sky-ferry pirates boarding airships | Grapple lines pull units across gaps | 5 | 4 | 4 | 4 | 4 | 21 |
| D | Mushroom knights vs slug cavalry in a walled garden | Spore clouds as cover that grows | 4 | 4 | 3 | 5 | 4 | 20 |
| E | Desert caravan guards vs mirage raiders | Heat shimmer hides ranges beyond 3 tiles | 4 | 3 | 4 | 4 | 4 | 19 |
| F | Ice-road lighthouse keepers vs fog wolves | Light cones rotate each turn | 4 | 5 | 3 | 4 | 4 | 20 |

Picked A: the tide is a system, not a skin. Water costs movement and
accuracy, kelp is cover, platforms give range, deep water is a weapon
(push combos), and the lantern pylon is both objective and buff. Every
rule prints its number in the preview card, so depth is visible in a
still screenshot. Brass-and-glass tide-gauge HUD, amber wardens against
rust/magenta husks: one palette, readable at 300 px.

## Systems checklist (all real, all numbered on screen)

- 5 warden classes (Anchor, Harpooner, Tidecaller, Sparkwright, Runner),
  2 abilities each; 4 husk types (Rust Husk, Stinger, Bulwark, Spitter)
  with their own abilities; 14 abilities in total.
- 6 terrains: causeway stone, shallow water, kelp bed, lantern platform,
  broken wall/crate, tide gate, plus deep water as a hazard.
- Hit model with printed modifiers: cover, flank, high ground, water,
  fog, lantern light, mark. Damage preview card + counter risk.
- Combos detected and announced: MARK +3, PUSHED INTO THE TIDE,
  SHIELD WALL cover stack, mortar SPLASH on a cluster, ARC chain,
  FLANK +2.
- Enemy AI: Dijkstra movement, target scoring (wounded first, cover and
  flank tiles preferred), abilities, miss reasons in the log.
- 8 named missions, varied objectives (rout, hold the pylon, destroy the
  tide engine, escort the keeper, survive, rescue), one named rule each
  (rising tide, fog banks, lantern light, reinforcements, gate surge).
- Results screen with grade S/A/B/C and a stats table.
