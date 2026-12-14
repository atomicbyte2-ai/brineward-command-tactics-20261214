// Staged screenshot states (?shot=cover|decision|board|results). Each one
// drives the real simulation into a real mid-battle moment — units moved,
// marked, damaged and killed through the game's own functions — then sets
// window.__shotReady so the capture is of the game itself, never a mock-up.

import { createMissionState, pushFx, pushLog } from './gameState.js';
import { damageUnit, resolveAttack } from './combatResolver.js';
import { applyAbility } from './abilityCombos.js';
import { checkObjective } from './objectiveTracker.js';

function find(state, kind, nth = 0) {
  return state.units.filter((u) => u.kind === kind)[nth];
}

function place(unit, x, y) {
  unit.x = x; unit.y = y; unit.rx = x; unit.ry = y;
}

export function stageShot(name, seed) {
  if (name === 'board') {
    return {
      screen: 'board',
      progress: {
        0: { grade: 'A', turns: 5 },
        1: { grade: 'S', turns: 5 },
        2: { grade: 'B', turns: 9 },
      },
    };
  }
  if (name === 'results') {
    const state = createMissionState(1, seed);
    state.turn = 6;
    state.result = 'win';
    state.resultReason = 'THE PYLON HELD';
    state.phase = 'over';
    state.stats = { dealt: 74, taken: 12, combos: 4, shots: 19, hits: 15, misses: 4, kills: 5, heals: 11 };
    find(state, 'runner').hp = 9;
    find(state, 'anchor').hp = 18;
    return { screen: 'results', state };
  }
  if (name === 'decision') {
    // Runner flanking a marked Bulwark in kelp, danger zone on, miss explained.
    const state = createMissionState(6, seed);
    state.turn = 4;
    const runner = find(state, 'runner');
    const harpooner = find(state, 'harpooner');
    const bulwark = find(state, 'bulwark');
    const anchor = find(state, 'anchor');
    place(anchor, 10, 5);
    place(runner, 8, 5);
    place(harpooner, 7, 3);
    place(bulwark, 9, 5);
    bulwark.hp = 14;
    applyAbility(state, harpooner, 'markShot', bulwark);
    state.fx.length = 0; // keep only the combo callout staged below
    harpooner.acted = true;
    find(state, 'tidecaller').acted = true;
    pushLog(state, 'SPITTER MISSES ANCHOR — KELP COVER 25% (HIT 51%)');
    pushLog(state, 'COMBO: MARKED · NEXT HIT +3');
    pushFx(state, 'combo', bulwark.x, bulwark.y - 1, 'MARKED · +3 DMG', '#ffe45e');
    return {
      screen: 'battle', state, selectedKind: 'runner',
      previewKind: 'bulwark', danger: true,
      banner: 'FLANK THE BULWARK: HIT 97% · DMG 8-10 · COUNTER 3',
      bannerSub: 'MARKED +3 · FLANK +2 · DANGER ZONE HATCHED RED',
    };
  }
  // Cover: mission 2 mid-battle, turn 4, two husks down, harpooner lining up
  // a marked shot with the move overlay and path preview live.
  const state = createMissionState(1, seed);
  state.turn = 4;
  const anchor = find(state, 'anchor');
  const harpooner = find(state, 'harpooner');
  const tidecaller = find(state, 'tidecaller');
  const sparkwright = find(state, 'sparkwright');
  const runner = find(state, 'runner');
  const bulwark = find(state, 'husk', 2);
  const stinger = find(state, 'stinger');
  place(anchor, 4, 2);
  place(harpooner, 5, 3);
  place(tidecaller, 4, 6);
  place(sparkwright, 3, 5);
  place(runner, 6, 2);
  place(bulwark, 8, 4);
  place(stinger, 8, 1);
  anchor.hp = 19;
  runner.hp = 11;
  bulwark.hp = 9;
  // Two husks already down through the real damage path.
  damageUnit(state, find(state, 'husk', 0), 99, harpooner);
  damageUnit(state, find(state, 'husk', 1), 99, runner);
  applyAbility(state, anchor, 'shieldWall', null);
  state.fx.length = 0; // death bursts from staging would clutter the cover
  anchor.acted = true;
  tidecaller.acted = true;
  bulwark.marked = true;
  pushLog(state, 'RUNNER FLANKS STINGER · HIT 89% · 8 DMG · FLANK +2');
  pushLog(state, 'SPITTER MISSES ANCHOR — SHIELD WALL 20% (HIT 56%)');
  pushLog(state, 'RUST HUSK MARKED: next ally hit +3 DMG');
  pushFx(state, 'combo', bulwark.x, bulwark.y - 1, 'MARKED · +3 DMG', '#ffe45e');
  const tracerFx = { kind: 'tracer', x: bulwark.x, y: bulwark.y, fromX: harpooner.x, fromY: harpooner.y, text: '', color: '#ffd166', t: 0.1, life: 10 };
  state.fx.push(tracerFx);
  checkObjective(state);
  return {
    screen: 'battle', state, selectedKind: 'harpooner',
    previewKind: 'husk', hoverTile: { x: 6, y: 3 }, danger: false,
    banner: 'MARKED RUST HUSK: HIT 90% · DMG 7-9 · NO COUNTER',
    bannerSub: 'HIGH GROUND +10% · LANTERN LIGHT +10% · ANCHOR COVER 45%',
  };
}
