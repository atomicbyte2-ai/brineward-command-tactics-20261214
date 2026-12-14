// BRINEWARD COMMAND — boot, screen flow and battle orchestration.
// Five tide-wardens hold flooded causeways against rust husks: select a
// warden, move on blue tiles, preview the shot, combine abilities, end turn.

import { createMissionState, pushLog, unitById } from './gameState.js';
import { MISSIONS } from './missionCatalog.js';
import { classDef } from './unitClasses.js';
import { unitAt } from './gridAndTerrain.js';
import { moveOverlay, attackRangeTiles } from './movementRange.js';
import { dangerTiles } from './dangerZone.js';
import { previewAttack, previewHeadline } from './hitChanceModel.js';
import { resolveAttack } from './combatResolver.js';
import { ABILITIES, abilityReady, abilityTargets, applyAbility } from './abilityCombos.js';
import { beginPlayerTurn, freeCaptiveIfAdjacent, readyWardens } from './turnOrder.js';
import { executeEnemyAction, planEnemyAction } from './enemyAi.js';
import { checkObjective, missionGrade } from './objectiveTracker.js';
import { LAYOUT, drawBoard, tileCenter, tileFromPoint } from './boardRenderer.js';
import { drawBottomHud, drawRightPanel, drawTopHud, abilityRect, inRect, DANGER_RECT, END_TURN_RECT, WAIT_RECT } from './hudGauges.js';
import { drawDecisionBanner } from './decisionBanner.js';
import { drawMissionBoard, drawTitleScreen, missionCardRect } from './missionBoard.js';
import { drawResultsScreen, RESULTS_BUTTONS } from './resultsScreen.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = LAYOUT.W;
canvas.height = LAYOUT.H;

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;

const ui = {
  screen: 'title', progress: loadProgress(), hoverIndex: -1,
  selected: null, hoverTile: null, cursor: { x: 1, y: 4 },
  danger: false, abilityMode: null, preview: null, previewTarget: null,
  moveTiles: null, attackTiles: null, dangerTiles: null, pathPreview: null,
  banner: '', bannerSub: '', bannerOverride: false,
  actingId: null, animating: false, paused: false, help: false,
};
let state = null;
let shotName = params.get('shot');

function loadProgress() {
  try {
    return JSON.parse(window.localStorage.getItem('brineward-progress') || '{}');
  } catch {
    return {};
  }
}

function saveProgress() {
  try {
    window.localStorage.setItem('brineward-progress', JSON.stringify(ui.progress));
  } catch { /* private mode: progress simply does not persist */ }
}

export function startMission(index, missionSeed = seed + index * 101) {
  state = createMissionState(index, missionSeed);
  ui.screen = 'battle';
  ui.abilityMode = null;
  ui.previewTarget = null;
  ui.bannerOverride = false;
  ui.banner = '';
  ui.paused = false;
  selectUnit(state.units.find((u) => u.alive && u.side === 'player' && !u.acted));
  refreshOverlays();
  setStatus(`${state.mission.name}. ${state.mission.objective.label}`);
}

function setStatus(text) {
  const el = document.getElementById('status');
  if (el) el.textContent = text;
}

function selectUnit(unit) {
  ui.selected = unit || null;
  ui.abilityMode = null;
  if (unit) ui.cursor = { x: unit.x, y: unit.y };
  refreshOverlays();
  updatePreview();
}

function refreshOverlays() {
  if (!state) return;
  const unit = ui.selected;
  ui.moveTiles = unit && unit.side === 'player' && state.phase === 'player' && !ui.animating
    ? moveOverlay(state, unit) : null;
  if (unit && unit.side === 'player' && !unit.acted && state.phase === 'player') {
    if (ui.abilityMode) {
      ui.attackTiles = abilityTargets(state, unit, ui.abilityMode).map((u) => ({ x: u.x, y: u.y }));
    } else {
      ui.attackTiles = attackRangeTiles(state, unit);
    }
  } else {
    ui.attackTiles = null;
  }
  ui.dangerTiles = ui.danger ? dangerTiles(state) : null;
  updatePathPreview();
}

function updatePathPreview() {
  ui.pathPreview = null;
  if (!ui.moveTiles || !ui.hoverTile) return;
  const node = ui.moveTiles.get(`${ui.hoverTile.x},${ui.hoverTile.y}`);
  if (node) ui.pathPreview = node.path;
}

function updatePreview() {
  ui.preview = null;
  if (!state || !ui.selected || ui.selected.side !== 'player' || ui.selected.acted) {
    if (!ui.bannerOverride) { ui.banner = ''; ui.bannerSub = ''; }
    return;
  }
  let target = ui.previewTarget;
  if (ui.hoverTile) {
    const hovered = unitAt(state, ui.hoverTile.x, ui.hoverTile.y);
    if (hovered && hovered.side === 'enemy') target = hovered;
  }
  if (target && target.alive) {
    const preview = previewAttack(state, ui.selected, target);
    ui.preview = { attacker: ui.selected, defender: target, preview };
    ui.previewTarget = target;
    if (!ui.bannerOverride) {
      ui.banner = previewHeadline(ui.selected, target, preview);
      ui.bannerSub = preview.canAttack
        ? 'CLICK TO FIRE · every modifier is printed in the preview card'
        : preview.los ? `OUT OF RANGE ${preview.dist}/${preview.range} — move on a blue tile first`
          : 'NO LINE OF SIGHT — a wall or crate blocks the shot';
    }
  } else if (!ui.bannerOverride) {
    ui.banner = '';
    ui.bannerSub = '';
  }
}

function afterAction() {
  ui.abilityMode = null;
  const result = checkObjective(state);
  refreshOverlays();
  updatePreview();
  if (result) {
    if (result === 'win') {
      const grade = missionGrade(state);
      const prev = ui.progress[state.missionIndex];
      const rank = { S: 4, A: 3, B: 2, C: 1 };
      if (!prev || rank[grade] > rank[prev.grade]) {
        ui.progress[state.missionIndex] = { grade, turns: state.turn };
        saveProgress();
      }
    }
    setStatus(state.resultReason);
    window.setTimeout(() => { ui.screen = 'results'; }, 1100);
  }
}

function finishUnitAction(unit) {
  unit.acted = true;
  ui.previewTarget = null;
  afterAction();
  const next = readyWardens(state)[0];
  if (next && !state.result) selectUnit(next);
}

function moveSelectedTo(tile) {
  const unit = ui.selected;
  const node = ui.moveTiles && ui.moveTiles.get(`${tile.x},${tile.y}`);
  if (!unit || !node) return false;
  unit.facing = tile.x >= unit.x ? 1 : -1;
  unit.x = tile.x;
  unit.y = tile.y;
  unit.moveLeft -= node.cost;
  unit.moved = true;
  pushLog(state, `${unit.name} MOVES ${node.path.length} STEP${node.path.length === 1 ? '' : 'S'} (cost ${node.cost}, ${unit.moveLeft} left)`);
  freeCaptiveIfAdjacent(state);
  afterAction();
  return true;
}

function attackWithSelected(target) {
  const unit = ui.selected;
  if (!unit || unit.acted) return false;
  const preview = previewAttack(state, unit, target);
  if (!preview.canAttack) {
    ui.banner = preview.los ? `OUT OF RANGE ${preview.dist}/${preview.range}` : 'NO LINE OF SIGHT';
    ui.bannerSub = 'Move on a blue tile, or pick a target inside the red outline';
    return false;
  }
  resolveAttack(state, unit, target);
  finishUnitAction(unit);
  return true;
}

function useAbility(abilityId, target) {
  const unit = ui.selected;
  if (!unit || unit.acted || !abilityReady(unit, abilityId)) return false;
  const result = applyAbility(state, unit, abilityId, target);
  if (!result.ok) return false;
  ui.abilityMode = null;
  if (result.endsAction) finishUnitAction(unit);
  else { afterAction(); refreshOverlays(); }
  return true;
}

function clickTile(tile) {
  if (!state || state.phase !== 'player' || ui.animating || state.result) return;
  const occupant = unitAt(state, tile.x, tile.y);
  if (ui.abilityMode && ui.selected) {
    const targets = abilityTargets(state, ui.selected, ui.abilityMode);
    if (occupant && targets.some((u) => u.id === occupant.id)) {
      useAbility(ui.abilityMode, occupant);
      return;
    }
    ui.abilityMode = null;
    refreshOverlays();
    return;
  }
  if (occupant && occupant.side === 'player') {
    selectUnit(occupant);
    return;
  }
  if (occupant && occupant.side === 'enemy') {
    if (ui.selected && ui.selected.side === 'player' && !ui.selected.acted) {
      ui.previewTarget = occupant;
      updatePreview();
      attackWithSelected(occupant);
    } else {
      selectUnit(occupant);
    }
    return;
  }
  if (occupant) {
    selectUnit(occupant);
    return;
  }
  moveSelectedTo(tile);
}

const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

async function endTurn() {
  if (!state || state.phase !== 'player' || ui.animating || state.result) return;
  ui.animating = true;
  ui.abilityMode = null;
  ui.preview = null;
  ui.bannerOverride = false;
  state.phase = 'enemy';
  pushLog(state, '— ENEMY MOVE —');
  refreshOverlays();
  for (const enemy of state.units.filter((u) => u.alive && u.side === 'enemy')) {
    if (state.result || !enemy.alive) continue;
    ui.actingId = enemy.id;
    const plan = planEnemyAction(state, enemy);
    for (const step of plan.path) {
      enemy.facing = step.x >= enemy.x ? 1 : -1;
      enemy.x = step.x;
      enemy.y = step.y;
      await sleep(120);
    }
    executeEnemyAction(state, enemy, plan);
    checkObjective(state);
    refreshOverlays();
    await sleep(300);
  }
  ui.actingId = null;
  ui.animating = false;
  if (state.result) { afterAction(); return; }
  beginPlayerTurn(state);
  if (state.result) { afterAction(); return; }
  const first = readyWardens(state)[0];
  selectUnit(first);
  refreshOverlays();
  setStatus(`Turn ${state.turn}. Your move.`);
}

function onClick(px, py) {
  if (ui.paused || ui.help) { ui.paused = false; ui.help = false; return; }
  if (ui.screen === 'title') {
    if (inRect(px, py, { x: 490, y: 606, w: 300, h: 62 })) ui.screen = 'board';
    return;
  }
  if (ui.screen === 'board') {
    for (let i = 0; i < MISSIONS.length; i++) {
      if (inRect(px, py, missionCardRect(i))) { startMission(i); return; }
    }
    return;
  }
  if (ui.screen === 'results') {
    for (const button of RESULTS_BUTTONS) {
      if (!inRect(px, py, button)) continue;
      if (button.id === 'board') ui.screen = 'board';
      else if (button.id === 'retry') startMission(state.missionIndex);
      else startMission(Math.min(MISSIONS.length - 1, state.missionIndex + 1));
      return;
    }
    return;
  }
  // Battle.
  if (inRect(px, py, END_TURN_RECT)) { endTurn(); return; }
  if (inRect(px, py, DANGER_RECT)) {
    ui.danger = !ui.danger;
    refreshOverlays();
    return;
  }
  if (inRect(px, py, WAIT_RECT)) {
    if (ui.selected && ui.selected.side === 'player' && !ui.selected.acted) {
      pushLog(state, `${ui.selected.name} WAITS`);
      finishUnitAction(ui.selected);
    }
    return;
  }
  if (ui.selected && ui.selected.side === 'player') {
    const def = classDef(ui.selected.kind);
    for (let i = 0; i < def.abilities.length; i++) {
      if (inRect(px, py, abilityRect(i))) {
        armAbility(def.abilities[i]);
        return;
      }
    }
  }
  const tile = tileFromPoint(px, py);
  if (tile) {
    ui.cursor = tile;
    clickTile(tile);
  }
}

function armAbility(abilityId) {
  const unit = ui.selected;
  if (!unit || unit.acted || state.phase !== 'player' || ui.animating) return;
  if (!abilityReady(unit, abilityId)) {
    ui.banner = `${ABILITIES[abilityId].name} ON COOLDOWN`;
    ui.bannerSub = `Ready in ${unit.cooldowns[abilityId]} turn(s)`;
    return;
  }
  if (ABILITIES[abilityId].target === 'self') {
    useAbility(abilityId, null);
    return;
  }
  ui.abilityMode = ui.abilityMode === abilityId ? null : abilityId;
  ui.banner = ui.abilityMode ? `${ABILITIES[abilityId].name}: PICK A TARGET` : '';
  ui.bannerSub = ui.abilityMode ? ABILITIES[abilityId].desc : '';
  refreshOverlays();
}

function onMove(px, py) {
  if (ui.screen === 'board') {
    ui.hoverIndex = -1;
    for (let i = 0; i < MISSIONS.length; i++) {
      if (inRect(px, py, missionCardRect(i))) ui.hoverIndex = i;
    }
    return;
  }
  if (ui.screen !== 'battle') return;
  const tile = tileFromPoint(px, py);
  ui.hoverTile = tile;
  updatePathPreview();
  updatePreview();
}

function onKey(code) {
  if (ui.screen === 'title' && (code === 'Enter' || code === 'Space')) { ui.screen = 'board'; return; }
  if (ui.screen !== 'battle' || !state) return;
  if (code === 'Escape') {
    if (ui.abilityMode) { ui.abilityMode = null; refreshOverlays(); }
    else ui.paused = !ui.paused;
    return;
  }
  if (code === 'KeyH') { ui.help = !ui.help; return; }
  if (ui.paused || ui.help) return;
  if (code === 'Tab') {
    const ready = readyWardens(state);
    if (ready.length) {
      const idx = ready.findIndex((u) => ui.selected && u.id === ui.selected.id);
      selectUnit(ready[(idx + 1) % ready.length]);
    }
  } else if (code === 'Space') {
    endTurn();
  } else if (code === 'KeyD') {
    ui.danger = !ui.danger;
    refreshOverlays();
  } else if (code === 'Digit1' || code === 'Digit2') {
    if (ui.selected && ui.selected.side === 'player') {
      const id = classDef(ui.selected.kind).abilities[code === 'Digit1' ? 0 : 1];
      if (id) armAbility(id);
    }
  } else if (code === 'Digit3') {
    if (ui.selected && ui.selected.side === 'player' && !ui.selected.acted) finishUnitAction(ui.selected);
  } else if (code.startsWith('Arrow')) {
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[code];
    ui.cursor = {
      x: Math.max(0, Math.min(11, ui.cursor.x + d[0])),
      y: Math.max(0, Math.min(8, ui.cursor.y + d[1])),
    };
    ui.hoverTile = ui.cursor;
    updatePathPreview();
    updatePreview();
  } else if (code === 'Enter') {
    clickTile(ui.cursor);
  }
}

function drawPauseOverlay() {
  ctx.fillStyle = 'rgba(4,24,32,0.78)';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '900 54px "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ui.help ? 'HOW TO PLAY' : 'PAUSED', 640, 210);
  ctx.font = '700 24px "Arial Narrow", Arial, sans-serif';
  const lines = [
    'Click a warden, then a blue tile to move. Hover a husk for the damage preview, click to fire.',
    'Kelp and gates are cover. Platforms give +10% hit and +1 range. Shallow water slows and spoils aim.',
    'Mark then harpoon (+3). Push husks into deep water (4). Shield wall stacks cover to 45%.',
    'Tab cycles ready wardens · 1/2 abilities · 3 wait · D danger zone · Space end turn.',
    'Arrows + Enter also play. Esc resumes. Click anywhere to return to the causeway.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 300 + i * 44, 1120));
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const time = now / 1000;
  if (state) {
    for (const fx of state.fx) fx.t += dt;
    state.fx = state.fx.filter((fx) => fx.t < fx.life);
  }
  if (ui.screen === 'title') drawTitleScreen(ctx, time);
  else if (ui.screen === 'board') drawMissionBoard(ctx, ui.progress, ui.hoverIndex, time);
  else if (ui.screen === 'results' && state) drawResultsScreen(ctx, state, time);
  else if (state) {
    ctx.fillStyle = '#062a38';
    ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
    drawTopHud(ctx, state, ui);
    drawBoard(ctx, state, ui, time);
    drawRightPanel(ctx, state, ui);
    drawBottomHud(ctx, state, ui);
    drawDecisionBanner(ctx, ui.banner, ui.bannerSub);
    if (ui.paused || ui.help) drawPauseOverlay();
  }
  if (shotName) {
    window.__shotReady = true;
    shotName = null;
  }
  window.requestAnimationFrame(frame);
}

attachInput(canvas, { onClick, onMove, onKey });

if (shotName) {
  const staged = stageShot(shotName, seed);
  ui.screen = staged.screen;
  if (staged.progress) ui.progress = staged.progress;
  if (staged.state) {
    state = staged.state;
    if (staged.selectedKind) {
      ui.selected = state.units.find((u) => u.kind === staged.selectedKind && u.alive);
    }
    if (staged.previewKind) {
      ui.previewTarget = state.units.find((u) => u.kind === staged.previewKind && u.alive);
    }
    ui.hoverTile = staged.hoverTile || null;
    ui.danger = Boolean(staged.danger);
    ui.banner = staged.banner || '';
    ui.bannerSub = staged.bannerSub || '';
    ui.bannerOverride = Boolean(staged.banner);
    refreshOverlays();
    updatePreview();
    // Staged effects must survive until the capture: freeze their clocks.
    for (const fx of state.fx) fx.life = Math.max(fx.life, 30);
  }
} else if (params.get('mission')) {
  startMission(Math.max(0, Math.min(7, Number.parseInt(params.get('mission'), 10) || 0)));
}

window.__brineward = {
  get state() { return state; },
  get ui() { return ui; },
  startMission,
  endTurn,
  clickTile,
  clickPoint: onClick,
  selectKind(kind) {
    const unit = state.units.find((u) => u.kind === kind && u.alive);
    if (unit) selectUnit(unit);
    return unit;
  },
  unitById: (id) => unitById(state, id),
  tileCenter,
};

window.requestAnimationFrame(frame);
