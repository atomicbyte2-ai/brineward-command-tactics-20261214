// Turn order and phase flow: initiative strip order, end of player turn,
// start-of-turn resets and the mission rules that tick each round.

import { makeUnit, pushFx, pushLog } from './gameState.js';
import { neighbours4, tileAt, unitAt } from './gridAndTerrain.js';
import { damageUnit } from './combatResolver.js';
import { checkObjective } from './objectiveTracker.js';

export function initiativeOrder(state) {
  return state.units
    .filter((u) => u.alive && u.kind !== 'pylon' && u.kind !== 'captive')
    .slice()
    .sort((a, b) => (b.speed - a.speed) || (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1));
}

export function readyWardens(state) {
  return state.units.filter((u) => u.alive && u.side === 'player' && !u.acted);
}

export function beginPlayerTurn(state) {
  state.turn += 1;
  state.phase = 'player';
  for (const u of state.units) {
    if (!u.alive) continue;
    u.acted = false;
    u.moved = false;
    u.moveLeft = u.move;
    u.shield = false;
    if (u.rooted > 0) u.rooted -= 1;
    if (u.slowed > 0) u.slowed -= 1;
    if (u.corroded > 0) u.corroded -= 1;
    for (const id of Object.keys(u.cooldowns)) {
      if (u.cooldowns[id] > 0) u.cooldowns[id] -= 1;
    }
  }
  applyMissionRule(state);
  pushLog(state, `— TURN ${state.turn} · YOUR MOVE —`);
  const type = state.mission.objective.type;
  if ((type === 'hold' || type === 'survive') && state.turn > state.mission.objective.turns) {
    state.result = 'win';
    state.resultReason = type === 'hold' ? 'THE PYLON HELD' : 'YOU SURVIVED THE BELL';
    state.phase = 'over';
    pushLog(state, state.resultReason);
    return;
  }
  checkObjective(state);
}

function applyMissionRule(state) {
  const rule = state.mission.rule;
  if ((rule === 'tide' || rule === 'storm') && state.turn % 2 === 1 && state.turn > 1) {
    // Rising tide: stone beside shallow water floods, one ring per rise.
    const floods = [];
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 12; x++) {
        if (state.grid[y][x] !== '.') continue;
        if (neighbours4(x, y).some(([nx, ny]) => tileAt(state, nx, ny) === '~')) floods.push([x, y]);
      }
    }
    for (const [x, y] of floods) state.grid[y][x] = '~';
    state.tideLevel += 1;
    pushLog(state, `RISING TIDE: ${floods.length} tiles flooded (tide +${state.tideLevel})`);
    pushFx(state, 'combo', 6, 0, `RISING TIDE +${state.tideLevel}`, '#7fe3c3');
  }
  if (rule === 'reinforcements' && state.turn === 4 && !state.reinforcementsDone) {
    state.reinforcementsDone = true;
    for (const [kind, x, y] of state.mission.reinforcements || []) {
      if (!unitAt(state, x, y)) {
        state.units.push(makeUnit(kind, 'enemy', x, y));
        state.totalEnemies += 1;
      }
    }
    pushLog(state, 'REINFORCEMENTS: 2 husks climb from the east water');
    pushFx(state, 'combo', 10, 0, 'REINFORCEMENTS +2', '#f15bb5');
  }
  if (rule === 'surge') {
    let bitten = 0;
    for (const u of state.units) {
      if (u.alive && tileAt(state, u.x, u.y) === '~') {
        damageUnit(state, u, 1, null);
        bitten++;
      }
    }
    if (bitten) pushLog(state, `GATE SURGE: shallow water bites ${bitten} unit${bitten === 1 ? '' : 's'} for 1`);
  }
}

export function freeCaptiveIfAdjacent(state) {
  const captive = state.units.find((u) => u.kind === 'captive' && u.alive && !u.freed);
  if (!captive) return false;
  const rescuer = state.units.find((u) => u.alive && u.side === 'player'
    && Math.abs(u.x - captive.x) + Math.abs(u.y - captive.y) === 1);
  if (!rescuer) return false;
  captive.freed = true;
  captive.side = 'player';
  captive.acted = true;
  pushLog(state, `${rescuer.name} FREES THE SIGNAL RUNNER — get her to the west gate`);
  pushFx(state, 'combo', captive.x, captive.y - 1, 'SIGNAL RUNNER FREED', '#7fe3c3');
  state.stats.combos += 1;
  return true;
}
