// The 12x9 board and its terrains: what each tile costs, blocks and grants.
// Every modifier here is printed in the damage preview, never hidden.

export const BOARD_W = 12;
export const BOARD_H = 9;

export const TERRAINS = {
  '.': { id: 'stone', name: 'CAUSEWAY STONE', moveCost: 1, cover: 0, note: 'Dry footing. No modifier.' },
  '~': { id: 'shallow', name: 'SHALLOW WATER', moveCost: 2, cover: 0, note: '+1 move cost. Attacker -15% hit, defender exposed +10%.' },
  'k': { id: 'kelp', name: 'KELP BED', moveCost: 1, cover: 25, note: 'COVER +25% defence. Shots miss into the fronds.' },
  '^': { id: 'platform', name: 'LANTERN PLATFORM', moveCost: 1, cover: 0, note: 'HIGH GROUND +10% hit and +1 range. Defender -10% to be hit.' },
  '#': { id: 'wall', name: 'BROKEN WALL', moveCost: Infinity, cover: 20, note: 'Blocks movement and line of sight. Cover beside it.' },
  'c': { id: 'crate', name: 'SUPPLY CRATE', moveCost: Infinity, cover: 20, note: 'Blocks movement and line of sight. Cover beside it.' },
  'g': { id: 'gate', name: 'TIDE GATE', moveCost: 1, cover: 15, note: 'COVER +15% defence in the gate arch.' },
  'd': { id: 'deep', name: 'DEEP WATER', moveCost: Infinity, cover: 0, note: 'Impassable. Pushed in: 4 damage and stranded.' },
  'p': { id: 'pylonTile', name: 'PYLON DECK', moveCost: 1, cover: 0, note: 'The lantern deck. Light steadies nearby shots.' },
};

export function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H;
}

export function tileAt(state, x, y) {
  if (!inBounds(x, y)) return '#';
  return state.grid[y][x];
}

export function terrainAt(state, x, y) {
  return TERRAINS[tileAt(state, x, y)] || TERRAINS['.'];
}

export function isPassableTile(state, x, y) {
  return inBounds(x, y) && terrainAt(state, x, y).moveCost !== Infinity;
}

export function blocksSight(state, x, y) {
  const t = tileAt(state, x, y);
  return t === '#' || t === 'c';
}

export function neighbours4(x, y) {
  return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => inBounds(a, b));
}

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

export function parseMap(rows) {
  // Rows are strings of BOARD_W chars; copy into a mutable char grid so the
  // rising tide can flood tiles during a mission.
  return rows.map((row) => row.padEnd(BOARD_W, '.').slice(0, BOARD_W).split(''));
}

export function unitAt(state, x, y) {
  return state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

export function livingUnits(state, side) {
  return state.units.filter((u) => u.alive && (side === undefined || u.side === side));
}
