// Cover and line of sight: kelp, gates, walls, shield walls and high
// ground, each as a printed percentage in the preview card.

import { blocksSight, manhattan, terrainAt, tileAt } from './gridAndTerrain.js';

export function hasLineOfSight(state, ax, ay, bx, by) {
  if (manhattan(ax, ay, bx, by) <= 1) return true;
  const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
  for (let i = 1; i < steps; i++) {
    const x = Math.round(ax + ((bx - ax) * i) / steps);
    const y = Math.round(ay + ((by - ay) * i) / steps);
    if ((x === ax && y === ay) || (x === bx && y === by)) continue;
    if (blocksSight(state, x, y)) return false;
  }
  return true;
}

export function coverFor(state, attacker, defender) {
  // Returns {pct, label} — the defence the defender's position grants.
  let pct = 0;
  const labels = [];
  const ground = terrainAt(state, defender.x, defender.y);
  if (ground.cover > 0) {
    pct += ground.cover;
    labels.push(`${ground.id.toUpperCase()} COVER ${ground.cover}%`);
  }
  // A wall or crate on the far side of the defender from the attacker.
  const adx = defender.x - attacker.x;
  const ady = defender.y - attacker.y;
  const dx = Math.abs(adx) >= Math.abs(ady) ? Math.sign(adx) : 0;
  const dy = dx === 0 ? Math.sign(ady) : 0;
  const behind = tileAt(state, defender.x + dx, defender.y + dy);
  if ((behind === '#' || behind === 'c') && ground.cover === 0) {
    pct += 20;
    labels.push(behind === '#' ? 'WALL COVER 20%' : 'CRATE COVER 20%');
  }
  // Shield wall: the defender braced, or an Anchor standing beside them.
  const anchorNear = state.units.some((u) => u.alive && u.kind === 'anchor'
    && u.side === defender.side && u.id !== defender.id
    && manhattan(u.x, u.y, defender.x, defender.y) === 1);
  if (defender.shield || anchorNear) {
    pct += 20;
    labels.push('SHIELD WALL 20%');
  }
  if (defender.corroded > 0 && pct > 0) {
    pct = Math.max(0, pct - 15);
    labels.push('ACID -15%');
  }
  return { pct: Math.min(pct, 45), label: labels.join(' + ') || 'NO COVER' };
}

export function isFlanking(state, attacker, defender) {
  // An ally of the attacker already engages the defender from another side,
  // or the attacker strikes from behind the defender's facing.
  const crossfire = state.units.some((u) => u.alive && u.side === attacker.side
    && u.id !== attacker.id
    && manhattan(u.x, u.y, defender.x, defender.y) === 1
    && ((u.x - defender.x) === -(attacker.x - defender.x) && u.y === defender.y && attacker.y === defender.y
      || (u.y - defender.y) === -(attacker.y - defender.y) && u.x === defender.x && attacker.x === defender.x));
  const behind = manhattan(attacker.x, attacker.y, defender.x, defender.y) === 1
    && Math.sign(attacker.x - defender.x) === -defender.facing
    && attacker.y === defender.y;
  return crossfire || behind;
}

export function effectiveRange(state, unit) {
  const high = tileAt(state, unit.x, unit.y) === '^';
  return unit.range + (high && unit.range > 1 ? 1 : 0);
}
