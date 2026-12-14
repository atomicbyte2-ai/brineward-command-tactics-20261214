// Move and attack overlays for the selected unit: blue reachable tiles with
// step costs, red attack outlines, and the path preview with its step count.

import { manhattan } from './gridAndTerrain.js';
import { reachableTiles } from './pathfinding.js';
import { effectiveRange, hasLineOfSight } from './coverAndLineOfSight.js';

export function moveOverlay(state, unit) {
  if (!unit || unit.acted) return new Map();
  const reach = reachableTiles(state, unit);
  reach.delete(`${unit.x},${unit.y}`);
  return reach;
}

export function attackableEnemies(state, unit, fromX = unit.x, fromY = unit.y) {
  const range = effectiveRange(state, unit);
  return state.units.filter((u) => {
    if (!u.alive || u.side === unit.side || u.side === 'neutral') return false;
    const dist = manhattan(fromX, fromY, u.x, u.y);
    return dist >= 1 && dist <= range && hasLineOfSight(state, fromX, fromY, u.x, u.y);
  });
}

export function attackRangeTiles(state, unit) {
  // Every tile the unit could strike from where it stands (red outlines).
  const range = effectiveRange(state, unit);
  const tiles = [];
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 12; x++) {
      const dist = manhattan(unit.x, unit.y, x, y);
      if (dist >= 1 && dist <= range && hasLineOfSight(state, unit.x, unit.y, x, y)) {
        tiles.push({ x, y });
      }
    }
  }
  return tiles;
}

export function bestAttackTile(state, unit, target) {
  // The reachable tile with the shortest walk that puts target in range.
  const reach = reachableTiles(state, unit);
  let best = null;
  for (const node of reach.values()) {
    const dist = manhattan(node.x, node.y, target.x, target.y);
    if (dist >= 1 && dist <= effectiveRange(state, unit)
      && hasLineOfSight(state, node.x, node.y, target.x, target.y)) {
      if (!best || node.cost < best.cost) best = node;
    }
  }
  return best;
}
