// Win and lose checks for every objective type, plus the end-of-mission
// grade. Every mission ends: rout, hold, destroy, escort, survive, rescue.

import { enemiesAlive, pushLog, wardensAlive } from './gameState.js';
import { tileAt } from './gridAndTerrain.js';

export function checkObjective(state) {
  if (state.result) return state.result;
  const type = state.mission.objective.type;
  const keeper = state.units.find((u) => u.kind === 'keeper');
  const captive = state.units.find((u) => u.kind === 'captive');
  const pylon = state.units.find((u) => u.kind === 'pylon');
  const engine = state.units.find((u) => u.kind === 'engine');

  if (wardensAlive(state) === 0) return finish(state, 'lose', 'THE WARDENS HAVE FALLEN');
  if (keeper && !keeper.alive) return finish(state, 'lose', 'THE LANTERN KEEPER IS DOWN');
  if (captive && !captive.alive) return finish(state, 'lose', 'THE SIGNAL IS LOST');
  if (pylon && !pylon.alive) return finish(state, 'lose', 'THE PYLON LIGHT DIED');

  if (type === 'rout' && enemiesAlive(state) === 0) return finish(state, 'win', 'ALL HUSKS DOWN');
  if (type === 'destroy' && engine && !engine.alive) return finish(state, 'win', 'THE TIDE ENGINE IS STILL');
  if (type === 'escort' && keeper && tileAt(state, keeper.x, keeper.y) === 'g' && keeper.x >= 10) {
    return finish(state, 'win', 'THE KEEPER REACHED THE GATE');
  }
  if (type === 'rescue' && captive && captive.freed && captive.x === 0) {
    return finish(state, 'win', 'THE SIGNAL RUNNER IS HOME');
  }
  if ((type === 'hold' || type === 'survive') && enemiesAlive(state) === 0) {
    return finish(state, 'win', 'THE CAUSEWAY IS CLEAR');
  }
  return null;
}

function finish(state, result, reason) {
  state.result = result;
  state.resultReason = reason;
  state.phase = 'over';
  pushLog(state, reason);
  return result;
}

export function missionGrade(state) {
  if (state.result !== 'win') return '—';
  const par = state.mission.par;
  const standing = wardensAlive(state);
  let score = 0;
  if (state.turn <= par) score += 2;
  else if (state.turn <= par + 2) score += 1;
  if (standing >= 5) score += 2;
  else if (standing >= 4) score += 1;
  if (state.stats.combos >= 3) score += 1;
  if (state.stats.taken <= 15) score += 1;
  if (score >= 6) return 'S';
  if (score >= 4) return 'A';
  if (score >= 2) return 'B';
  return 'C';
}

export function accuracyText(state) {
  const { shots, hits } = state.stats;
  if (!shots) return '—';
  return `${Math.round((hits / shots) * 100)}% (${hits}/${shots})`;
}
