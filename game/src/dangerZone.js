// The danger zone: every tile a husk could reach and strike next turn,
// hatched red so the player can plan around it (toggle with D).

import { manhattan } from './gridAndTerrain.js';
import { reachableTiles } from './pathfinding.js';
import { effectiveRange, hasLineOfSight } from './coverAndLineOfSight.js';

export function dangerTiles(state) {
  const danger = new Set();
  for (const enemy of state.units) {
    if (!enemy.alive || enemy.side !== 'enemy' || enemy.move === 0) continue;
    const reach = reachableTiles(state, { ...enemy, moveLeft: enemy.move, rooted: 0, slowed: 0 });
    const range = effectiveRange(state, enemy);
    for (const node of reach.values()) {
      for (let y = Math.max(0, node.y - range); y <= Math.min(8, node.y + range); y++) {
        for (let x = Math.max(0, node.x - range); x <= Math.min(11, node.x + range); x++) {
          const dist = manhattan(node.x, node.y, x, y);
          if (dist >= 1 && dist <= range && hasLineOfSight(state, node.x, node.y, x, y)) {
            danger.add(`${x},${y}`);
          }
        }
      }
    }
  }
  return danger;
}

export function dangerCountFor(state, unit) {
  // How many husks could hit this unit next turn — printed on its card.
  let count = 0;
  for (const enemy of state.units) {
    if (!enemy.alive || enemy.side !== 'enemy' || enemy.move === 0) continue;
    const reach = reachableTiles(state, { ...enemy, moveLeft: enemy.move, rooted: 0, slowed: 0 });
    for (const node of reach.values()) {
      const dist = manhattan(node.x, node.y, unit.x, unit.y);
      if (dist >= 1 && dist <= effectiveRange(state, enemy)
        && hasLineOfSight(state, node.x, node.y, unit.x, unit.y)) {
        count++;
        break;
      }
    }
  }
  return count;
}
