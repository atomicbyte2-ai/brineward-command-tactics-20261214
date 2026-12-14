// Mission state: seeded RNG, unit creation, combat log and stat tracking.
// Pure logic with no DOM, so the headless playtest bot runs the same code.

import { MISSIONS } from './missionCatalog.js';
import { SQUAD_ORDER, classDef } from './unitClasses.js';
import { parseMap } from './gridAndTerrain.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

let nextUnitId = 1;

export function makeUnit(kind, side, x, y) {
  const def = classDef(kind);
  return {
    id: nextUnitId++, kind, side, name: def.name, letter: def.letter,
    x, y, rx: x, ry: y, facing: side === 'enemy' ? -1 : 1,
    hp: def.hp, maxHp: def.hp, move: def.move, range: def.range,
    dmg: def.dmg, acc: def.acc, armor: def.armor, speed: def.speed,
    alive: true, acted: false, moveLeft: def.move, moved: false,
    marked: false, shield: false, rooted: 0, slowed: 0, corroded: 0,
    cooldowns: {}, freed: kind !== 'captive',
  };
}

export function createMissionState(missionIndex, seed) {
  const mission = MISSIONS[missionIndex];
  const units = [];
  mission.squad.forEach(([x, y], i) => units.push(makeUnit(SQUAD_ORDER[i], 'player', x, y)));
  if (mission.keeper) units.push(makeUnit('keeper', 'player', mission.keeper[0], mission.keeper[1]));
  if (mission.captive) units.push(makeUnit('captive', 'neutral', mission.captive[0], mission.captive[1]));
  if (mission.pylon) units.push(makeUnit('pylon', 'neutral', mission.pylon[0], mission.pylon[1]));
  for (const [kind, x, y] of mission.enemies) units.push(makeUnit(kind, 'enemy', x, y));
  if (mission.engine) units.push(makeUnit('engine', 'enemy', mission.engine[0], mission.engine[1]));
  const state = {
    mission, missionIndex, seed, rng: makeRng(seed),
    grid: parseMap(mission.map), units,
    turn: 1, phase: 'player', result: null, resultReason: '',
    log: [], fx: [], banner: '',
    stats: { dealt: 0, taken: 0, combos: 0, shots: 0, hits: 0, misses: 0, kills: 0, heals: 0 },
    totalEnemies: mission.enemies.length + (mission.engine ? 1 : 0),
    reinforcementsDone: false, tideLevel: 0,
  };
  pushLog(state, `${mission.name}: ${mission.objective.label}`);
  pushLog(state, mission.ruleLabel);
  return state;
}

export function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

export function pushFx(state, kind, x, y, text, color) {
  state.fx.push({ kind, x, y, text: text || '', color: color || '#ffe8a3', t: 0, life: kind === 'tracer' ? 0.45 : 1.5 });
  if (state.fx.length > 24) state.fx.splice(0, state.fx.length - 24);
}

export function unitById(state, id) {
  return state.units.find((u) => u.id === id) || null;
}

export function enemiesAlive(state) {
  return state.units.filter((u) => u.alive && u.side === 'enemy' && u.kind !== 'engine').length;
}

export function wardensAlive(state) {
  return state.units.filter((u) => u.alive && u.side === 'player' && u.kind !== 'keeper').length;
}

export function objectiveCounterText(state) {
  const type = state.mission.objective.type;
  if (type === 'rout') return `HUSKS DOWN ${state.stats.kills}/${state.totalEnemies}`;
  if (type === 'hold') return `PYLON HELD ${Math.min(state.turn, state.mission.objective.turns)}/${state.mission.objective.turns} TURNS`;
  if (type === 'survive') return `SURVIVED ${Math.min(state.turn, state.mission.objective.turns)}/${state.mission.objective.turns} TURNS`;
  if (type === 'destroy') {
    const e = state.units.find((u) => u.kind === 'engine');
    return `ENGINE HP ${e && e.alive ? e.hp : 0}/${e ? e.maxHp : 0}`;
  }
  if (type === 'escort') {
    const k = state.units.find((u) => u.kind === 'keeper');
    return k && k.alive ? `KEEPER ${11 - k.x} TILES TO GATE` : 'KEEPER DOWN';
  }
  if (type === 'rescue') {
    const c = state.units.find((u) => u.kind === 'captive');
    if (!c || !c.alive) return 'SIGNAL LOST';
    return c.freed ? `RUNNER ${c.x} TILES TO WEST GATE` : 'RUNNER STILL CAGED';
  }
  return '';
}
