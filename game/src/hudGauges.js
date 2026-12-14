// Brass-and-glass tide-gauge HUD: turn counter, initiative strip, objective
// plate, damage preview card, ability plates, combat log and footer counts.

import { LAYOUT } from './boardRenderer.js';
import { initiativeOrder, readyWardens } from './turnOrder.js';
import { enemiesAlive, objectiveCounterText, wardensAlive } from './gameState.js';
import { terrainAt, tileAt } from './gridAndTerrain.js';
import { ABILITIES, abilityReady } from './abilityCombos.js';
import { classDef } from './unitClasses.js';
import { dangerCountFor } from './dangerZone.js';

export const END_TURN_RECT = { x: 1010, y: 710, w: 246, h: 52 };
export const DANGER_RECT = { x: 826, y: 710, w: 170, h: 52 };
export const WAIT_RECT = { x: 640, y: 710, w: 170, h: 52 };
export function abilityRect(i) {
  return { x: 824, y: 372 + i * 58, w: 416, h: 52 };
}
export function inRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

const CREAM = '#fff3c4';
const BRASS = '#c9a227';
const INK = '#0a2e3c';

function plate(ctx, x, y, w, h, fill = 'rgba(8,42,54,0.94)') {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = BRASS;
  for (const [dx, dy] of [[6, 6], [w - 6, 6], [6, h - 6], [w - 6, h - 6]]) {
    ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.4, 0, Math.PI * 2); ctx.fill();
  }
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 900, maxWidth = undefined) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Arial Narrow", Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y, maxWidth);
}

export function drawTopHud(ctx, state, ui) {
  ctx.fillStyle = '#f3e5bb';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.topH);
  ctx.fillStyle = INK;
  ctx.fillRect(0, LAYOUT.topH - 4, LAYOUT.W, 4);
  text(ctx, 'BRINEWARD COMMAND', 24, 24, 30, INK);
  text(ctx, `${state.missionIndex + 1}. ${state.mission.name} — ${state.mission.place}`, 24, 50, 17, '#6b5a33', 'left', 700);

  // Turn plate.
  plate(ctx, 520, 8, 240, 52, INK);
  text(ctx, `TURN ${state.turn}`, 640, 28, 34, '#ffd166', 'center');
  text(ctx, state.phase === 'player' ? 'YOUR MOVE' : state.phase === 'enemy' ? 'ENEMY MOVE' : 'MISSION OVER',
    640, 50, 15, state.phase === 'player' ? '#7fe3c3' : '#f15bb5', 'center');

  text(ctx, state.mission.objective.label, 1256, 22, 21, INK, 'right', 900, 470);
  text(ctx, `${objectiveCounterText(state)} · PAR ${state.mission.par}`, 1256, 46, 17, '#6b5a33', 'right', 700);

  // Initiative strip: acting order, current lit, acted dimmed.
  const order = initiativeOrder(state);
  const stripY = 66;
  text(ctx, 'TURN ORDER', 24, stripY + 17, 15, INK);
  let x = 128;
  for (const unit of order) {
    const w = 62;
    const current = (ui.selected && ui.selected.id === unit.id)
      || (ui.actingId === unit.id);
    ctx.fillStyle = current ? INK : unit.side === 'enemy' ? '#f6c9dc' : '#ffe8a3';
    if (unit.acted && unit.side === 'player') ctx.fillStyle = '#cfc4a0';
    ctx.fillRect(x, stripY, w, 36);
    ctx.strokeStyle = current ? '#ffd166' : INK;
    ctx.lineWidth = current ? 3.5 : 1.8;
    ctx.strokeRect(x, stripY, w, 36);
    text(ctx, unit.letter, x + 16, stripY + 18, 22, current ? '#ffd166' : unit.side === 'enemy' ? '#7c1d54' : INK, 'center');
    text(ctx, `${unit.hp}`, x + 44, stripY + 18, 18, current ? CREAM : INK, 'center');
    x += w + 6;
    if (x > 1180) break;
  }
  text(ctx, `WARDENS ${wardensAlive(state)}/5 · HUSKS ${enemiesAlive(state)}`, 1256, stripY + 17, 17, INK, 'right');
}

export function drawRightPanel(ctx, state, ui) {
  const x = LAYOUT.panelX;
  const y = LAYOUT.boardY;
  plate(ctx, x, y, LAYOUT.panelW, 576);
  if (ui.preview) drawPreviewCard(ctx, state, ui);
  else drawUnitCard(ctx, state, ui);
  drawTerrainReadout(ctx, state, ui);
  drawAbilityPlates(ctx, state, ui);
  drawCombatLog(ctx, state);
}

function drawPreviewCard(ctx, state, ui) {
  const { attacker, defender, preview } = ui.preview;
  const x = 824;
  const y = 132;
  text(ctx, 'DAMAGE PREVIEW', x, y + 12, 17, '#7fe3c3');
  text(ctx, `${attacker.name} -> ${defender.name}`, x, y + 38, 26, CREAM);
  text(ctx, `HIT ${preview.hit}%`, x, y + 78, 44, '#ffd166');
  text(ctx, `DMG ${preview.dmgMin}-${preview.dmgMax}`, x + 210, y + 78, 36, '#ffffff');
  const bits = [];
  if (preview.cover.pct > 0) bits.push(`COVER -${preview.cover.pct}%`);
  if (preview.flank) bits.push('FLANK +2 DMG');
  if (preview.marked) bits.push('MARKED +3 DMG');
  if (preview.armor > 0) bits.push(`ARMOUR -${preview.armor}`);
  if (preview.counter > 0) bits.push(`COUNTER RISK ${preview.counter}`);
  text(ctx, bits.join(' · ') || 'CLEAN SHOT · NO COUNTER', x, y + 112, 19, '#a8e6ff', 'left', 900, 416);
  const mods = preview.mods.map((m) => m.label).join('  ');
  text(ctx, mods, x, y + 136, 14.5, '#9fc6d4', 'left', 700, 416);
}

function drawUnitCard(ctx, state, ui) {
  const unit = ui.selected || state.units.find((u) => u.alive && u.side === 'player');
  const x = 824;
  const y = 132;
  if (!unit) return;
  const def = classDef(unit.kind);
  text(ctx, unit.side === 'player' ? 'SELECTED WARDEN' : 'HUSK', x, y + 12, 17, '#7fe3c3');
  text(ctx, unit.name, x, y + 40, 30, CREAM);
  text(ctx, `HP ${unit.hp}/${unit.maxHp}`, x, y + 80, 36, '#ffd166');
  text(ctx, `MOVE ${unit.moveLeft}/${unit.move} · RNG ${unit.range} · DMG ${unit.dmg}`, x + 190, y + 80, 21, '#ffffff');
  text(ctx, def.role, x, y + 112, 18, '#a8e6ff', 'left', 900, 416);
  const danger = unit.side === 'player' ? dangerCountFor(state, unit) : 0;
  text(ctx, unit.acted ? 'ACTED — Tab for next ready warden'
    : `READY · ${danger} husk${danger === 1 ? '' : 's'} can reach this tile next turn`,
  x, y + 136, 16, '#9fc6d4', 'left', 700);
}

function drawTerrainReadout(ctx, state, ui) {
  const x = 824;
  const y = 292;
  const tile = ui.hoverTile || (ui.selected ? { x: ui.selected.x, y: ui.selected.y } : { x: 0, y: 0 });
  const terrain = terrainAt(state, tile.x, tile.y);
  ctx.fillStyle = 'rgba(255,243,196,0.10)';
  ctx.fillRect(x, y, 416, 58);
  ctx.strokeStyle = 'rgba(201,162,39,0.6)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, 416, 58);
  text(ctx, `${terrain.name}  (${tile.x + 1},${tile.y + 1})`, x + 12, y + 18, 19, '#ffe8a3');
  text(ctx, terrain.note, x + 12, y + 42, 15.5, '#cfe8ff', 'left', 700, 392);
}

function drawAbilityPlates(ctx, state, ui) {
  const unit = ui.selected;
  text(ctx, 'ABILITIES — keys 1 / 2, click a plate, then a target', 824, 364, 16, '#7fe3c3');
  if (!unit || unit.side !== 'player') {
    text(ctx, 'Select a warden to see abilities that combine.', 824, 398, 18, '#9fc6d4', 'left', 700);
    return;
  }
  const def = classDef(unit.kind);
  def.abilities.forEach((id, i) => {
    const ability = ABILITIES[id];
    const r = abilityRect(i);
    const ready = abilityReady(unit, id) && !unit.acted;
    const armed = ui.abilityMode === id;
    ctx.fillStyle = armed ? '#ffd166' : ready ? 'rgba(255,243,196,0.14)' : 'rgba(120,130,130,0.18)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = armed ? '#ffffff' : BRASS;
    ctx.lineWidth = armed ? 3.5 : 2;
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    const ink = armed ? INK : CREAM;
    text(ctx, `${i + 1}  ${ability.name}`, r.x + 14, r.y + 17, 21, ink);
    text(ctx, ready ? `RNG ${ability.range || 'SELF'} · CD ${ability.cooldown}`
      : `COOLDOWN ${(unit.cooldowns[id] || 0)} TURN${(unit.cooldowns[id] || 0) === 1 ? '' : 'S'}`,
    r.x + r.w - 14, r.y + 17, 16, armed ? INK : '#ffd166', 'right');
    text(ctx, ability.desc, r.x + 14, r.y + 39, 15.5, armed ? INK : '#cfe8ff', 'left', 700, 388);
  });
  if (!def.abilities.length) {
    text(ctx, 'No abilities — movement is the mission.', 824, 398, 18, '#9fc6d4', 'left', 700);
  }
}

function drawCombatLog(ctx, state) {
  const x = 824;
  const y = 500;
  text(ctx, 'COMBAT LOG — why every shot hit or missed', x, y, 16, '#7fe3c3');
  const lines = state.log.slice(-7);
  lines.forEach((line, i) => {
    const color = line.startsWith('COMBO') ? '#7fe3c3'
      : line.includes('MISS') ? '#ffb3c2' : '#e8f4f8';
    text(ctx, line, x, y + 26 + i * 22, 16, color, 'left', 700, 416);
  });
}

export function drawBottomHud(ctx, state, ui) {
  ctx.fillStyle = '#f3e5bb';
  ctx.fillRect(0, LAYOUT.bottomY, LAYOUT.W, LAYOUT.H - LAYOUT.bottomY);
  ctx.fillStyle = INK;
  ctx.fillRect(0, LAYOUT.bottomY, LAYOUT.W, 4);
  const unit = ui.selected;
  if (unit) {
    text(ctx, `${unit.name}`, 24, 726, 28, INK);
    text(ctx, `HP ${unit.hp}/${unit.maxHp} · MOVE ${unit.moveLeft} · RNG ${unit.range} · DMG ${unit.dmg} · HIT ${unit.acc}%`,
      24, 752, 18, '#6b5a33', 'left', 700);
  } else {
    text(ctx, 'SELECT A WARDEN', 24, 726, 28, INK);
    text(ctx, 'Click a blue tile to move, a husk to preview and attack', 24, 752, 18, '#6b5a33', 'left', 700);
  }
  text(ctx, 'Tab next · 1-2 abilities · D danger · Space end turn · Esc cancel', 24, 776, 15, INK, 'left', 700);

  drawButton(ctx, WAIT_RECT, 'WAIT (3)', '#36525e', CREAM);
  drawButton(ctx, DANGER_RECT, ui.danger ? 'DANGER ON' : 'DANGER (D)',
    ui.danger ? '#ff2d55' : '#36525e', '#ffffff');
  const ready = readyWardens(state).length;
  drawButton(ctx, END_TURN_RECT, state.phase === 'player' ? `END TURN · ${ready} READY` : 'ENEMY MOVING...',
    state.phase === 'player' ? '#b7791f' : '#6b7280', '#ffffff');

  ctx.fillStyle = INK;
  ctx.fillRect(0, 786, LAYOUT.W, 14);
  text(ctx, '8 MISSIONS · 5 WARDEN CLASSES · 4 HUSK TYPES · 6 TERRAINS · 14 ABILITIES · 5 OBJECTIVE TYPES',
    640, 793, 13, '#ffe8a3', 'center');
}

function drawButton(ctx, r, label, fill, color) {
  ctx.fillStyle = fill;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 22, color, 'center');
}
