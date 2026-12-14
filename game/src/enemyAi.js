// The husk AI: Dijkstra movement, target scoring that prefers wounded
// wardens, flank and cover tiles, and its own abilities. It explains itself
// in the combat log, including why its shots miss.

import { manhattan, terrainAt, unitAt } from './gridAndTerrain.js';
import { distanceField, reachableTiles } from './pathfinding.js';
import { effectiveRange, hasLineOfSight } from './coverAndLineOfSight.js';
import { previewAttack } from './hitChanceModel.js';
import { applyAbility, abilityReady } from './abilityCombos.js';
import { resolveAttack } from './combatResolver.js';
import { pushLog } from './gameState.js';
import { classDef } from './unitClasses.js';

function aiTargets(state, enemy) {
  // Wardens first, then the objective units the husks came to break.
  return state.units.filter((u) => u.alive && u.side !== 'enemy'
    && (u.side === 'player' || u.kind === 'pylon'));
}

function tileScore(state, enemy, x, y) {
  const ground = terrainAt(state, x, y);
  let score = ground.cover * 0.08;
  if (ground.id === 'platform') score += 1.2;
  if (ground.id === 'shallow') score -= 1.5;
  // Standing beside several wardens is asking for a flank.
  const adjacentFoes = state.units.filter((u) => u.alive && u.side === 'player'
    && manhattan(u.x, u.y, x, y) === 1).length;
  score -= adjacentFoes * 0.7;
  return score;
}

export function planEnemyAction(state, enemy) {
  // Returns {path, target, abilityId} without applying anything, so the
  // browser can animate the walk and the bot can apply it instantly.
  const targets = aiTargets(state, enemy);
  if (!targets.length) return { path: [], target: null, abilityId: null };
  const reach = reachableTiles(state, { ...enemy, moveLeft: enemy.move });
  const range = effectiveRange(state, enemy);
  let best = null;
  for (const node of reach.values()) {
    for (const target of targets) {
      const dist = manhattan(node.x, node.y, target.x, target.y);
      if (dist < 1 || dist > range) continue;
      if (!hasLineOfSight(state, node.x, node.y, target.x, target.y)) continue;
      const ghost = { ...enemy, x: node.x, y: node.y };
      const preview = previewAttack(state, ghost, target);
      const expected = (preview.hit / 100) * ((preview.dmgMin + preview.dmgMax) / 2);
      let score = expected * 2 + tileScore(state, enemy, node.x, node.y) - node.cost * 0.15;
      if (target.hp <= preview.dmgMax) score += 6; // finish the wounded
      score += (1 - target.hp / target.maxHp) * 3;
      if (target.kind === 'keeper' || target.kind === 'captive') score += 0.8;
      if (target.kind === 'pylon') score -= 1.2;
      if (preview.flank) score += 1.5;
      if (!best || score > best.score) best = { score, node, target };
    }
  }
  if (best) {
    const abilityId = chooseAbility(state, enemy, best.target);
    return { path: best.node.path, target: best.target, abilityId };
  }
  // No shot: advance on the nearest target, preferring cover on the way.
  const nearest = targets.slice().sort((a, b) =>
    manhattan(enemy.x, enemy.y, a.x, a.y) - manhattan(enemy.x, enemy.y, b.x, b.y))[0];
  const field = distanceField(state, nearest.x, nearest.y);
  let bestNode = null;
  for (const node of reach.values()) {
    const score = -field(node.x, node.y) * 2 + tileScore(state, enemy, node.x, node.y) - node.cost * 0.1;
    if (!bestNode || score > bestNode.score) bestNode = { score, node };
  }
  return { path: bestNode ? bestNode.node.path : [], target: null, abilityId: null, advancing: nearest };
}

function chooseAbility(state, enemy, target) {
  const def = classDef(enemy.kind);
  for (const id of def.abilities) {
    if (!abilityReady(enemy, id)) continue;
    if (id === 'slam' && manhattan(enemy.x, enemy.y, target.x, target.y) === 1) return id;
    if (id === 'venom' && target.slowed <= 0 && manhattan(enemy.x, enemy.y, target.x, target.y) === 1) return id;
    if (id === 'acid' && target.corroded <= 0 && target.kind !== 'pylon') return id;
    if (id === 'plating' && enemy.hp < enemy.maxHp * 0.6) return id;
  }
  return null;
}

export function executeEnemyAction(state, enemy, plan) {
  if (!enemy.alive) return;
  if (plan.path && plan.path.length) {
    const end = plan.path[plan.path.length - 1];
    if (!unitAt(state, end.x, end.y)) {
      enemy.x = end.x;
      enemy.y = end.y;
    }
  }
  enemy.acted = true;
  if (plan.abilityId === 'plating') {
    applyAbility(state, enemy, 'plating', null);
    return;
  }
  if (plan.target && plan.target.alive) {
    const dist = manhattan(enemy.x, enemy.y, plan.target.x, plan.target.y);
    if (dist >= 1 && dist <= effectiveRange(state, enemy)
      && hasLineOfSight(state, enemy.x, enemy.y, plan.target.x, plan.target.y)) {
      if (plan.abilityId) applyAbility(state, enemy, plan.abilityId, plan.target);
      else resolveAttack(state, enemy, plan.target);
      return;
    }
  }
  if (plan.advancing) pushLog(state, `${enemy.name} ADVANCES ON ${plan.advancing.name}`);
  else if (enemy.move > 0) pushLog(state, `${enemy.name} HOLDS ITS GROUND`);
}

export function runEnemyPhaseSync(state) {
  // Headless version for the playtest bot: same plans, no animation.
  state.phase = 'enemy';
  for (const enemy of state.units.filter((u) => u.alive && u.side === 'enemy')) {
    if (state.result) break;
    if (!enemy.alive) continue;
    const plan = planEnemyAction(state, enemy);
    executeEnemyAction(state, enemy, plan);
  }
}
