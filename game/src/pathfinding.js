// Dijkstra movement over terrain costs: reachable tiles and step-by-step
// paths. Walls, crates, deep water and other units all block.

import { BOARD_H, BOARD_W, neighbours4, terrainAt, unitAt } from './gridAndTerrain.js';

const key = (x, y) => y * BOARD_W + x;

export function reachableTiles(state, unit) {
  // Map of "x,y" -> {x, y, cost, path:[{x,y}...]} within unit.moveLeft.
  const budget = unit.rooted > 0 ? 0 : Math.max(0, unit.moveLeft - (unit.slowed > 0 ? 2 : 0));
  const dist = new Map();
  const prev = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0 };
  dist.set(key(unit.x, unit.y), start);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > (dist.get(key(cur.x, cur.y)) || {}).cost) continue;
    for (const [nx, ny] of neighbours4(cur.x, cur.y)) {
      const step = terrainAt(state, nx, ny).moveCost;
      if (step === Infinity) continue;
      const occupant = unitAt(state, nx, ny);
      if (occupant && occupant.id !== unit.id) continue;
      const cost = cur.cost + step;
      if (cost > budget) continue;
      const k = key(nx, ny);
      if (!dist.has(k) || cost < dist.get(k).cost) {
        dist.set(k, { x: nx, y: ny, cost });
        prev.set(k, cur);
        queue.push({ x: nx, y: ny, cost });
      }
    }
  }
  const out = new Map();
  for (const node of dist.values()) {
    const path = [];
    let cur = node;
    while (cur && !(cur.x === unit.x && cur.y === unit.y)) {
      path.unshift({ x: cur.x, y: cur.y });
      cur = prev.get(key(cur.x, cur.y));
    }
    out.set(`${node.x},${node.y}`, { x: node.x, y: node.y, cost: node.cost, path });
  }
  return out;
}

export function pathTo(state, unit, tx, ty) {
  const reach = reachableTiles(state, unit);
  const hit = reach.get(`${tx},${ty}`);
  return hit ? hit.path : null;
}

export function distanceField(state, tx, ty) {
  // BFS distance to a target ignoring units, for enemy approach movement.
  const dist = new Array(BOARD_W * BOARD_H).fill(Infinity);
  dist[key(tx, ty)] = 0;
  const queue = [[tx, ty]];
  while (queue.length) {
    const [x, y] = queue.shift();
    for (const [nx, ny] of neighbours4(x, y)) {
      if (terrainAt(state, nx, ny).moveCost === Infinity) continue;
      if (dist[key(nx, ny)] > dist[key(x, y)] + 1) {
        dist[key(nx, ny)] = dist[key(x, y)] + 1;
        queue.push([nx, ny]);
      }
    }
  }
  return (x, y) => dist[key(x, y)];
}
