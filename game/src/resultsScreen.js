// End-of-mission results: cleared banner, grade and the full stats table —
// turns vs par, wardens standing, damage, combos and accuracy.

import { drawBackdrop } from './missionBoard.js';
import { accuracyText, missionGrade } from './objectiveTracker.js';
import { wardensAlive } from './gameState.js';
import { drawUnit } from './unitRenderer.js';

export const RESULTS_BUTTONS = [
  { id: 'next', label: 'NEXT MISSION', x: 330, y: 668, w: 280, h: 56 },
  { id: 'retry', label: 'RETRY', x: 630, y: 668, w: 170, h: 56 },
  { id: 'board', label: 'MISSION BOARD', x: 820, y: 668, w: 250, h: 56 },
];

function text(ctx, str, x, y, size, color, align = 'left', weight = 900) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Arial Narrow", Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawResultsScreen(ctx, state, time) {
  drawBackdrop(ctx, time);
  const win = state.result === 'win';
  const grade = missionGrade(state);
  text(ctx, win ? 'MISSION CLEARED' : 'MISSION LOST', 640, 92, 72, win ? '#ffe8a3' : '#ffb3c2', 'center');
  text(ctx, `${state.mission.name} · ${state.resultReason} · ${state.turn} TURNS${win ? ` · GRADE ${grade}` : ''}`,
    640, 148, 28, '#e8f4f8', 'center');

  // Grade seal.
  ctx.beginPath();
  ctx.arc(640, 238, 58, 0, Math.PI * 2);
  ctx.fillStyle = win ? '#ffd166' : '#36525e';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#fff3c4';
  ctx.stroke();
  text(ctx, win ? grade : 'X', 640, 242, 72, '#0a2e3c', 'center');

  const rows = [
    ['TURNS vs PAR', `${state.turn} / ${state.mission.par}`, state.turn <= state.mission.par ? 'UNDER PAR' : 'OVER PAR'],
    ['WARDENS STANDING', `${wardensAlive(state)}/5`, wardensAlive(state) === 5 ? 'FULL SQUAD' : 'LOSSES TAKEN'],
    ['HUSKS DOWN', `${state.stats.kills}/${state.totalEnemies}`, ''],
    ['DAMAGE DEALT', `${state.stats.dealt}`, ''],
    ['DAMAGE TAKEN', `${state.stats.taken}`, state.stats.taken <= 15 ? 'CLEAN HOLD' : 'ROUGH HOLD'],
    ['COMBOS LANDED', `${state.stats.combos}`, state.stats.combos >= 3 ? 'MARK · FLANK · TIDE' : ''],
    ['ACCURACY', accuracyText(state), `${state.stats.misses} MISSES IN LOG`],
    ['HEALING DONE', `${state.stats.heals} HP`, ''],
  ];
  const x = 390;
  const y = 326;
  const w = 560;
  ctx.fillStyle = 'rgba(8,42,54,0.95)';
  ctx.fillRect(x, y, w, rows.length * 38 + 16);
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, rows.length * 38 + 16);
  rows.forEach((row, i) => {
    const ry = y + 27 + i * 38;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,243,196,0.07)';
      ctx.fillRect(x + 4, ry - 17, w - 8, 36);
    }
    text(ctx, row[0], x + 24, ry, 21, '#a8e6ff');
    text(ctx, row[1], x + 295, ry, 26, '#ffe8a3', 'center');
    text(ctx, row[2], x + w - 24, ry, 15, '#7fe3c3', 'right', 700);
  });

  // Surviving squad portraits.
  const survivors = state.units.filter((u) => u.side === 'player' && u.kind !== 'keeper');
  survivors.forEach((unit, i) => {
    ctx.save();
    if (!unit.alive) ctx.globalAlpha = 0.3;
    drawUnit(ctx, unit, 110, 360 + i * 66, 52, { portrait: true });
    ctx.restore();
    text(ctx, unit.alive ? `${unit.name} ${unit.hp} HP` : `${unit.name} DOWN`,
      150, 360 + i * 66, 17, unit.alive ? '#ffe8a3' : '#ffb3c2');
  });

  for (const button of RESULTS_BUTTONS) {
    ctx.fillStyle = button.id === 'next' && win ? '#b7791f' : '#36525e';
    ctx.fillRect(button.x, button.y, button.w, button.h);
    ctx.strokeStyle = '#ffe8a3';
    ctx.lineWidth = 3;
    ctx.strokeRect(button.x, button.y, button.w, button.h);
    text(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2 + 1, 24, '#ffffff', 'center');
  }
}
