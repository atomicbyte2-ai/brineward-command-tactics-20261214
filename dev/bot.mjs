// Headless playtest bot: plays every mission with a greedy policy over
// several seeds using the game's real logic modules, and reports win rates.
// Also proves a passive squad loses. Run: node dev/bot.mjs [seeds]

import { createMissionState } from '../game/src/gameState.js';
import { MISSIONS } from '../game/src/missionCatalog.js';
import { manhattan, terrainAt } from '../game/src/gridAndTerrain.js';
import { reachableTiles } from '../game/src/pathfinding.js';
import { effectiveRange, hasLineOfSight } from '../game/src/coverAndLineOfSight.js';
import { previewAttack } from '../game/src/hitChanceModel.js';
import { resolveAttack } from '../game/src/combatResolver.js';
import { abilityTargets, applyAbility } from '../game/src/abilityCombos.js';
import { beginPlayerTurn, freeCaptiveIfAdjacent } from '../game/src/turnOrder.js';
import { runEnemyPhaseSync } from '../game/src/enemyAi.js';
import { checkObjective } from '../game/src/objectiveTracker.js';

function moveUnitTo(state, unit, node) {
  unit.x = node.x;
  unit.y = node.y;
  unit.rx = node.x;
  unit.ry = node.y;
  unit.moveLeft -= node.cost;
  unit.moved = true;
  freeCaptiveIfAdjacent(state);
}

function objectivePoint(state) {
  const type = state.mission.objective.type;
  if (type === 'escort') return { x: 11, y: 4 };
  if (type === 'rescue') {
    const c = state.units.find((u) => u.kind === 'captive');
    return c && c.freed ? { x: 0, y: c.y } : c;
  }
  if (type === 'destroy') return state.units.find((u) => u.kind === 'engine');
  return null;
}

function incomingDanger(state, x, y) {
  // Expected husk damage that could reach this tile next turn.
  let danger = 0;
  for (const e of state.units) {
    if (!e.alive || e.side !== 'enemy' || e.move === 0) continue;
    if (manhattan(x, y, e.x, e.y) <= e.move + e.range) danger += e.dmg * 0.42;
  }
  return danger;
}

function greedyUnitTurn(state, unit) {
  if (!unit.alive || unit.acted) return;
  // Escort and rescue runners just run.
  if (unit.kind === 'keeper' || unit.kind === 'captive') {
    const goal = objectivePoint(state);
    const reach = reachableTiles(state, unit);
    let best = null;
    const squadFront = Math.max(...state.units
      .filter((u) => u.alive && u.side === 'player' && u.kind !== 'keeper' && u.kind !== 'captive')
      .map((u) => u.x), 0);
    const foesAlive = state.units.filter((u) => u.alive && u.side === 'enemy').length;
    const progressWeight = unit.kind === 'keeper' && foesAlive > 1 ? 1.1 : 3;
    for (const node of reach.values()) {
      let score = -manhattan(node.x, node.y, goal.x, goal.y) * progressWeight
        + terrainAt(state, node.x, node.y).cover * 0.05
        - incomingDanger(state, node.x, node.y) * 1.6;
      if (unit.kind === 'keeper' && node.x > squadFront + 1 && node.x < 10) score -= 14;
      const anchor = state.units.find((u) => u.alive && u.kind === 'anchor');
      if (anchor && manhattan(node.x, node.y, anchor.x, anchor.y) === 1) score += 4;
      if (!best || score > best.score) best = { score, node };
    }
    if (best) moveUnitTo(state, unit, best.node);
    unit.acted = true;
    return;
  }
  // Signature abilities first when they clearly pay.
  if (unit.kind === 'tidecaller') {
    const mendTargets = abilityTargets(state, unit, 'mend')
      .filter((u) => u.hp <= u.maxHp * 0.62)
      .sort((a, b) => a.hp - b.hp);
    if (mendTargets.length) {
      applyAbility(state, unit, 'mend', mendTargets[0]);
      unit.acted = true;
      return;
    }
    const pushTargets = abilityTargets(state, unit, 'tidePush');
    for (const t of pushTargets) {
      const dx = Math.sign(t.x - unit.x);
      const dy = Math.sign(t.y - unit.y);
      const beyond = state.grid[t.y + dy] && state.grid[t.y + dy][t.x + dx];
      if (beyond === 'd' || beyond === '~') {
        applyAbility(state, unit, 'tidePush', t);
        unit.acted = true;
        return;
      }
    }
  }
  if (unit.kind === 'harpooner') {
    const markTargets = abilityTargets(state, unit, 'markShot')
      .filter((u) => !u.marked && u.hp >= 10)
      .sort((a, b) => b.hp - a.hp);
    if (markTargets.length && state.turn <= 3) {
      applyAbility(state, unit, 'markShot', markTargets[0]);
      unit.acted = true;
      return;
    }
  }
  if (unit.kind === 'sparkwright') {
    for (const t of abilityTargets(state, unit, 'mortar')) {
      const clustered = state.units.filter((u) => u.alive && u.side === 'enemy' && u.id !== t.id
        && Math.abs(u.x - t.x) <= 1 && Math.abs(u.y - t.y) <= 1).length;
      if (clustered >= 1) {
        applyAbility(state, unit, 'mortar', t);
        unit.acted = true;
        return;
      }
    }
  }
  if (unit.kind === 'anchor') {
    const alliesNear = state.units.filter((u) => u.alive && u.side === 'player' && u.id !== unit.id
      && manhattan(u.x, u.y, unit.x, unit.y) === 1).length;
    const foesNear = state.units.filter((u) => u.alive && u.side === 'enemy'
      && manhattan(u.x, u.y, unit.x, unit.y) <= 4).length;
    if (alliesNear >= 2 && foesNear >= 1 && state.turn <= 2) {
      applyAbility(state, unit, 'shieldWall', null);
      unit.acted = true;
      return;
    }
  }

  // Best move + attack combination by expected value.
  const reach = reachableTiles(state, unit);
  const enemies = state.units.filter((u) => u.alive && u.side === 'enemy');
  let best = null;
  for (const node of reach.values()) {
    for (const target of enemies) {
      const dist = manhattan(node.x, node.y, target.x, target.y);
      if (dist < 1 || dist > effectiveRange(state, { ...unit, x: node.x, y: node.y })) continue;
      if (!hasLineOfSight(state, node.x, node.y, target.x, target.y)) continue;
      const ghost = { ...unit, x: node.x, y: node.y };
      const preview = previewAttack(state, ghost, target);
      const expected = (preview.hit / 100) * ((preview.dmgMin + preview.dmgMax) / 2);
      let score = expected * 2 - preview.counter * 0.8 - node.cost * 0.12
        + terrainAt(state, node.x, node.y).cover * 0.04
        - incomingDanger(state, node.x, node.y) * (unit.hp <= 8 ? 1.1 : 0.55);
      if (target.hp <= preview.dmgMax) score += 5;
      if (target.kind === 'engine') score += 2;
      if (preview.flank) score += 1.2;
      if (!best || score > best.score) best = { score, node, target };
    }
  }
  if (best) {
    moveUnitTo(state, unit, best.node);
    if (checkObjective(state)) return;
    if (unit.kind === 'runner' && manhattan(unit.x, unit.y, best.target.x, best.target.y) === 1
      && best.target.alive) {
      applyAbility(state, unit, 'flankStrike', best.target);
    } else if (best.target.alive) {
      resolveAttack(state, unit, best.target);
    }
    unit.acted = true;
    return;
  }
  // No shot: advance toward the nearest enemy or the objective point.
  const goal = enemies.length
    ? enemies.slice().sort((a, b) => manhattan(unit.x, unit.y, a.x, a.y) - manhattan(unit.x, unit.y, b.x, b.y))[0]
    : objectivePoint(state);
  if (goal) {
    let bestNode = null;
    for (const node of reach.values()) {
      const dist = manhattan(node.x, node.y, goal.x, goal.y);
      const ideal = unit.range > 1 ? Math.abs(dist - unit.range) : dist;
      const score = -ideal * 2 + terrainAt(state, node.x, node.y).cover * 0.05 - node.cost * 0.08
        - incomingDanger(state, node.x, node.y) * 0.7;
      if (!bestNode || score > bestNode.score) bestNode = { score, node };
    }
    if (bestNode) moveUnitTo(state, unit, bestNode.node);
  }
  unit.acted = true;
}

export function playMission(missionIndex, seed, passive = false) {
  const state = createMissionState(missionIndex, seed);
  let guard = 0;
  while (!state.result && guard++ < 40) {
    for (const unit of state.units.filter((u) => u.alive && u.side === 'player')) {
      if (state.result) break;
      if (passive) unit.acted = true;
      else greedyUnitTurn(state, unit);
      checkObjective(state);
    }
    if (state.result) break;
    runEnemyPhaseSync(state);
    checkObjective(state);
    if (state.result) break;
    beginPlayerTurn(state);
  }
  return { result: state.result || 'timeout', turns: state.turn, state };
}

const seeds = Number.parseInt(process.argv[2] || '12', 10);
let allWinnable = true;
for (let i = 0; i < MISSIONS.length; i++) {
  let wins = 0;
  const turns = [];
  for (let s = 0; s < seeds; s++) {
    const r = playMission(i, 1000 + i * 131 + s * 17);
    if (r.result === 'win') { wins++; turns.push(r.turns); }
  }
  const avg = turns.length ? (turns.reduce((a, b) => a + b, 0) / turns.length).toFixed(1) : '-';
  console.log(`${i + 1}. ${MISSIONS[i].name}: ${wins}/${seeds} wins, avg ${avg} turns (par ${MISSIONS[i].par})`);
  if (wins === 0) allWinnable = false;
}
const passive = playMission(0, 1000, true);
console.log(`Passive squad on mission 1: ${passive.result} in ${passive.turns} turns (must be lose)`);
if (!allWinnable || passive.result !== 'lose') process.exitCode = 1;
