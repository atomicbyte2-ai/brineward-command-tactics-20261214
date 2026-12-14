// Title screen and the mission board: eight named missions with map size,
// enemy count, objective, par, named rule and best grade — the breadth
// catalogue, counted on screen.

import { MISSIONS, missionEnemyCount } from './missionCatalog.js';
import { drawUnit } from './unitRenderer.js';
import { makeUnit } from './gameState.js';

export function missionCardRect(i) {
  const col = i % 4;
  const row = Math.floor(i / 4);
  return { x: 36 + col * 308, y: 192 + row * 256, w: 292, h: 244 };
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 900, maxWidth = undefined) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Arial Narrow", Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y, maxWidth);
}

export function drawBackdrop(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, '#0b3d4f');
  g.addColorStop(0.55, '#0d5a66');
  g.addColorStop(1, '#062a38');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.strokeStyle = 'rgba(190,242,255,0.20)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const y = 90 + i * 84;
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 32) {
      const yy = y + Math.sin(x / 90 + time * 1.4 + i) * 7;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Lantern posts along the causeway.
  for (let i = 0; i < 7; i++) {
    const x = 90 + i * 185;
    ctx.fillStyle = '#22333c';
    ctx.fillRect(x - 4, 640, 8, 130);
    const glow = ctx.createRadialGradient(x, 628, 4, x, 628, 64);
    glow.addColorStop(0, 'rgba(255,209,102,0.85)');
    glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, 628, 64, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe8a3';
    ctx.beginPath(); ctx.arc(x, 628, 11, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawTitleScreen(ctx, time) {
  drawBackdrop(ctx, time);
  text(ctx, 'BRINEWARD', 640, 168, 118, '#ffe8a3', 'center');
  text(ctx, 'COMMAND', 640, 268, 118, '#ffd166', 'center');
  text(ctx, 'Hold the flooded causeways. Mark, flank, shove the husks into the tide.',
    640, 348, 27, '#e8f4f8', 'center', 700);
  const squad = ['anchor', 'harpooner', 'tidecaller', 'sparkwright', 'runner'];
  squad.forEach((kind, i) => {
    const unit = makeUnit(kind, 'player', 0, 0);
    drawUnit(ctx, unit, 440 + i * 100, 438, 74, { portrait: true });
    text(ctx, unit.name, 440 + i * 100, 492, 16, '#ffe8a3', 'center');
  });
  const husks = ['husk', 'stinger', 'bulwark', 'spitter'];
  husks.forEach((kind, i) => {
    const unit = makeUnit(kind, 'enemy', 0, 0);
    drawUnit(ctx, unit, 490 + i * 100, 548, 62, { portrait: true });
  });
  ctx.fillStyle = '#b7791f';
  ctx.fillRect(490, 606, 300, 62);
  ctx.strokeStyle = '#ffe8a3';
  ctx.lineWidth = 3;
  ctx.strokeRect(490, 606, 300, 62);
  text(ctx, 'TO THE MISSION BOARD', 640, 638, 26, '#ffffff', 'center');
  text(ctx, '8 MISSIONS · 5 CLASSES · 4 HUSK TYPES · 14 ABILITIES · mouse + keyboard',
    640, 706, 19, '#a8e6ff', 'center', 700);
}

export function drawMissionBoard(ctx, progress, hoverIndex, time) {
  drawBackdrop(ctx, time);
  text(ctx, 'MISSION BOARD', 36, 58, 58, '#ffe8a3');
  const cleared = Object.keys(progress).length;
  text(ctx, `${cleared}/8 MISSIONS CLEARED · pick a causeway to hold`, 36, 104, 24, '#e8f4f8', 'left', 700);
  text(ctx, 'BRINEWARD COMMAND', 1244, 58, 30, '#ffd166', 'right');
  text(ctx, '5 wardens · every mission ends · grades S/A/B/C', 1244, 104, 20, '#a8e6ff', 'right', 700);

  MISSIONS.forEach((mission, i) => {
    const r = missionCardRect(i);
    const done = progress[i];
    const hover = hoverIndex === i;
    ctx.fillStyle = hover ? 'rgba(255,243,196,0.97)' : 'rgba(8,42,54,0.94)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = done ? '#7fe3c3' : '#c9a227';
    ctx.lineWidth = hover ? 5 : 3;
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    const ink = hover ? '#0a2e3c' : '#fff3c4';
    const sub = hover ? '#36525e' : '#a8e6ff';
    text(ctx, `MISSION ${i + 1}`, r.x + 16, r.y + 26, 17, done ? '#2fae72' : '#ffb703');
    if (done) text(ctx, `GRADE ${done.grade}`, r.x + r.w - 16, r.y + 26, 24, '#2fae72', 'right');
    text(ctx, mission.name, r.x + 16, r.y + 58, 26, ink, 'left', 900, 262);
    text(ctx, mission.place, r.x + 16, r.y + 84, 18, sub, 'left', 700);
    // Mini map preview from the real mission grid.
    drawMiniMap(ctx, mission, r.x + 16, r.y + 100, 11);
    const infoX = r.x + 162;
    text(ctx, '12x9 GRID', infoX, r.y + 110, 16, ink, 'left', 900, 116);
    text(ctx, `${missionEnemyCount(mission)} HUSKS`, infoX, r.y + 133, 16, ink, 'left', 900, 116);
    text(ctx, `PAR ${mission.par} TURNS`, infoX, r.y + 156, 16, ink, 'left', 900, 116);
    text(ctx, done ? `CLEARED IN ${done.turns}` : 'NOT CLEARED', infoX, r.y + 179, 15, done ? '#2fae72' : sub, 'left', 900, 116);
    wrapText(ctx, mission.objective.label, r.x + 16, r.y + 214, r.w - 32, 16, ink);
  });
  text(ctx, 'Click a mission. In battle: click warden, blue tile, husk. Tab cycles, D shows danger, Space ends turn.',
    640, 742, 19, '#e8f4f8', 'center', 700);
  ctx.fillStyle = '#0a2e3c';
  ctx.fillRect(0, 772, 1280, 28);
  text(ctx, '8 MISSIONS · 5 WARDEN CLASSES · 4 HUSK TYPES · 6 TERRAINS · 14 ABILITIES · 5 OBJECTIVE TYPES',
    640, 786, 16, '#ffe8a3', 'center');
}

function drawMiniMap(ctx, mission, x, y, cell) {
  const colors = {
    '.': '#3d5a66', '~': '#177e89', k: '#2fae72', '^': '#c9a227',
    '#': '#16262e', c: '#7a5320', g: '#8a6d2f', d: '#04263c', p: '#ffe8a3',
  };
  mission.map.forEach((row, ry) => {
    [...row].forEach((ch, rx) => {
      ctx.fillStyle = colors[ch] || '#3d5a66';
      ctx.fillRect(x + rx * cell, y + ry * cell, cell - 1.5, cell - 1.5);
    });
  });
  ctx.fillStyle = '#ffd166';
  for (const [sx, sy] of mission.squad) ctx.fillRect(x + sx * cell + 2, y + sy * cell + 2, cell - 5, cell - 5);
  ctx.fillStyle = '#f15bb5';
  for (const [, ex, ey] of mission.enemies) ctx.fillRect(x + ex * cell + 2, y + ey * cell + 2, cell - 5, cell - 5);
}

function wrapText(ctx, str, x, y, maxWidth, size, color) {
  ctx.font = `900 ${size}px "Arial Narrow", Arial, sans-serif`;
  const words = str.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) {
      text(ctx, line, x, ly, size, color);
      line = word;
      ly += size + 3;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) text(ctx, line, x, ly, size, color);
}
