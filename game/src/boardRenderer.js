// The board: terrain you can read at 300 px, translucent move/range
// overlays that never hide it, path arrows, danger hatching and effects.

import { BOARD_H, BOARD_W, tileAt } from './gridAndTerrain.js';
import { drawUnit } from './unitRenderer.js';

export const LAYOUT = {
  W: 1280, H: 800,
  boardX: 24, boardY: 118, tile: 64,
  panelX: 808, panelW: 448,
  topH: 108, bottomY: 702,
};

export function tileCenter(x, y) {
  return {
    cx: LAYOUT.boardX + x * LAYOUT.tile + LAYOUT.tile / 2,
    cy: LAYOUT.boardY + y * LAYOUT.tile + LAYOUT.tile / 2,
  };
}

export function tileFromPoint(px, py) {
  const x = Math.floor((px - LAYOUT.boardX) / LAYOUT.tile);
  const y = Math.floor((py - LAYOUT.boardY) / LAYOUT.tile);
  if (x < 0 || y < 0 || x >= BOARD_W || y >= BOARD_H) return null;
  return { x, y };
}

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function drawTerrain(ctx, state, x, y, time) {
  const { boardX, boardY, tile } = LAYOUT;
  const px = boardX + x * tile;
  const py = boardY + y * tile;
  const t = tileAt(state, x, y);
  const r = hash(x, y);
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, tile, tile);
  ctx.clip();
  if (t === '~' || t === 'd') {
    const g = ctx.createLinearGradient(px, py, px, py + tile);
    if (t === '~') { g.addColorStop(0, '#177e89'); g.addColorStop(1, '#0d5a66'); }
    else { g.addColorStop(0, '#083b57'); g.addColorStop(1, '#04263c'); }
    ctx.fillStyle = g;
    ctx.fillRect(px, py, tile, tile);
    ctx.strokeStyle = t === '~' ? 'rgba(190,242,255,0.55)' : 'rgba(120,200,240,0.35)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 18 + Math.sin(time * 1.6 + x + i * 2) * 2;
      ctx.beginPath();
      for (let wx = 0; wx <= tile; wx += 8) {
        const yy = wy + Math.sin((wx / tile) * Math.PI * 2 + time * 2 + r * 6) * 3;
        if (wx === 0) ctx.moveTo(px + wx, yy); else ctx.lineTo(px + wx, yy);
      }
      ctx.stroke();
    }
    if (t === 'd') {
      ctx.fillStyle = 'rgba(220,245,255,0.8)';
      ctx.font = '900 11px "Arial Narrow", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DEEP', px + tile / 2, py + tile - 7);
    }
  } else {
    // Wet slate causeway with stone seams and rivets.
    const base = (x + y) % 2 === 0 ? '#3d5a66' : '#36525e';
    ctx.fillStyle = t === '^' || t === 'p' ? '#6b5a33' : base;
    ctx.fillRect(px, py, tile, tile);
    ctx.strokeStyle = 'rgba(10,26,32,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px + 6 + r * 20, py + tile - 8);
    ctx.lineTo(px + 24 + r * 24, py + 18 + r * 16);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,232,163,0.35)';
    for (const [dx, dy] of [[7, 7], [tile - 7, 7], [7, tile - 7], [tile - 7, tile - 7]]) {
      ctx.beginPath(); ctx.arc(px + dx, py + dy, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (t === 'k') {
    ctx.strokeStyle = '#2fae72';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const bx = px + 10 + i * 9 + r * 4;
      ctx.beginPath();
      ctx.moveTo(bx, py + tile - 6);
      ctx.quadraticCurveTo(bx - 7, py + tile * 0.55, bx + Math.sin(time * 2 + i) * 4, py + 12 + (i % 3) * 6);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(200,255,220,0.9)';
    ctx.font = '900 10px "Arial Narrow", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COVER 25%', px + tile / 2, py + 12);
  }
  if (t === '^' || t === 'p') {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 4;
    ctx.strokeRect(px + 4, py + 4, tile - 8, tile - 8);
    ctx.fillStyle = '#ffe8a3';
    ctx.beginPath(); ctx.arc(px + tile / 2, py + 14, 6 + Math.sin(time * 3) * 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,247,214,0.95)';
    ctx.font = '900 10px "Arial Narrow", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t === 'p' ? 'PYLON DECK' : 'HIGH +10%', px + tile / 2, py + tile - 7);
  }
  if (t === '#' || t === 'c') {
    ctx.fillStyle = t === '#' ? '#22333c' : '#7a5320';
    ctx.fillRect(px + 5, py + 8, tile - 10, tile - 13);
    ctx.strokeStyle = t === '#' ? '#0c1a20' : '#4a3008';
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 5, py + 8, tile - 10, tile - 13);
    ctx.beginPath();
    if (t === '#') {
      ctx.moveTo(px + 5, py + 26); ctx.lineTo(px + tile - 5, py + 26);
      ctx.moveTo(px + 5, py + 44); ctx.lineTo(px + tile - 5, py + 44);
      ctx.moveTo(px + 26, py + 8); ctx.lineTo(px + 26, py + 26);
      ctx.moveTo(px + 40, py + 26); ctx.lineTo(px + 40, py + 44);
    } else {
      ctx.moveTo(px + 5, py + 8); ctx.lineTo(px + tile - 5, py + tile - 5);
      ctx.moveTo(px + tile - 5, py + 8); ctx.lineTo(px + 5, py + tile - 5);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,247,214,0.85)';
    ctx.font = '900 10px "Arial Narrow", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t === '#' ? 'WALL' : 'CRATE', px + tile / 2, py + tile - 7);
  }
  if (t === 'g') {
    ctx.fillStyle = '#8a6d2f';
    ctx.fillRect(px + 4, py + 4, 9, tile - 8);
    ctx.fillRect(px + tile - 13, py + 4, 9, tile - 8);
    ctx.fillRect(px + 4, py + 4, tile - 8, 9);
    ctx.fillStyle = '#ffe8a3';
    ctx.beginPath(); ctx.arc(px + tile / 2, py + 22, 6, 0, Math.PI * 2); ctx.fill();
    ctx.font = '900 10px "Arial Narrow", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GATE 15%', px + tile / 2, py + tile - 7);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(6,22,28,0.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 1, py + 1, tile - 2, tile - 2);
}

export function drawBoard(ctx, state, ui, time) {
  const { boardX, boardY, tile } = LAYOUT;
  // Sea frame around the causeway.
  ctx.fillStyle = '#062a38';
  ctx.fillRect(boardX - 8, boardY - 8, BOARD_W * tile + 16, BOARD_H * tile + 16);
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 3;
  ctx.strokeRect(boardX - 8, boardY - 8, BOARD_W * tile + 16, BOARD_H * tile + 16);
  for (let y = 0; y < BOARD_H; y++) {
    for (let x = 0; x < BOARD_W; x++) drawTerrain(ctx, state, x, y, time);
  }

  if (ui.danger && ui.dangerTiles) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,45,85,0.75)';
    ctx.lineWidth = 2.5;
    for (const key of ui.dangerTiles) {
      const [x, y] = key.split(',').map(Number);
      const px = boardX + x * tile;
      const py = boardY + y * tile;
      ctx.fillStyle = 'rgba(255,45,85,0.13)';
      ctx.fillRect(px, py, tile, tile);
      ctx.beginPath();
      ctx.moveTo(px + 6, py + tile - 6); ctx.lineTo(px + tile - 6, py + 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (ui.moveTiles) {
    for (const node of ui.moveTiles.values()) {
      const px = boardX + node.x * tile;
      const py = boardY + node.y * tile;
      ctx.fillStyle = 'rgba(64,170,255,0.34)';
      ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.strokeStyle = '#8fd8ff';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.fillStyle = '#eaf7ff';
      ctx.font = '900 12px "Arial Narrow", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${node.cost}`, px + 7, py + 15);
    }
  }

  if (ui.attackTiles) {
    // Range reads as corner ticks on empty tiles and a strong outline only
    // where a husk actually stands, so the overlay never hides the board.
    for (const t of ui.attackTiles) {
      const px = boardX + t.x * tile;
      const py = boardY + t.y * tile;
      const occupied = state.units.some((u) => u.alive && u.side === 'enemy' && u.x === t.x && u.y === t.y);
      if (occupied) {
        ctx.strokeStyle = 'rgba(255,45,85,0.95)';
        ctx.lineWidth = 4;
        ctx.strokeRect(px + 4, py + 4, tile - 8, tile - 8);
      } else {
        ctx.strokeStyle = 'rgba(255,90,90,0.55)';
        ctx.lineWidth = 2.5;
        const c = 13;
        for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const cx = px + 5 + dx * (tile - 10);
          const cy = py + 5 + dy * (tile - 10);
          ctx.beginPath();
          ctx.moveTo(cx + (dx ? -c : c), cy);
          ctx.lineTo(cx, cy);
          ctx.lineTo(cx, cy + (dy ? -c : c));
          ctx.stroke();
        }
      }
    }
  }

  if (ui.pathPreview && ui.pathPreview.length && ui.selected) {
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    let c = tileCenter(ui.selected.x, ui.selected.y);
    ctx.moveTo(c.cx, c.cy);
    for (const step of ui.pathPreview) {
      c = tileCenter(step.x, step.y);
      ctx.lineTo(c.cx, c.cy);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ui.pathPreview.forEach((step, i) => {
      const p = tileCenter(step.x, step.y);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(p.cx + 18, p.cy - 18, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#17323c';
      ctx.font = '900 13px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${i + 1}`, p.cx + 18, p.cy - 17);
    });
    ctx.restore();
  }

  for (const unit of state.units) {
    if (!unit.alive) continue;
    unit.rx += (unit.x - unit.rx) * 0.22;
    unit.ry += (unit.y - unit.ry) * 0.22;
    if (Math.abs(unit.x - unit.rx) < 0.01) unit.rx = unit.x;
    if (Math.abs(unit.y - unit.ry) < 0.01) unit.ry = unit.y;
    const { cx, cy } = tileCenter(unit.rx, unit.ry);
    if (ui.selected && ui.selected.id === unit.id) {
      ctx.beginPath();
      ctx.arc(cx, cy, 31 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 36, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (ui.previewTarget && ui.previewTarget.id === unit.id) {
      ctx.strokeStyle = '#ff2d55';
      ctx.lineWidth = 4;
      const r = 30;
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx * r, cy + dy * r * 0.5);
        ctx.lineTo(cx + dx * r, cy + dy * r);
        ctx.lineTo(cx + dx * r * 0.5, cy + dy * r);
        ctx.stroke();
      }
    }
    drawUnit(ctx, unit, cx, cy - 4, 58);
  }

  if (ui.hoverTile) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(boardX + ui.hoverTile.x * tile + 2, boardY + ui.hoverTile.y * tile + 2, tile - 4, tile - 4);
  }
  if (ui.cursor) {
    ctx.save();
    ctx.strokeStyle = '#ffe45e';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(boardX + ui.cursor.x * tile + 5, boardY + ui.cursor.y * tile + 5, tile - 10, tile - 10);
    ctx.restore();
  }

  drawEffects(ctx, state);
}

function drawEffects(ctx, state) {
  for (const fx of state.fx) {
    const { cx, cy } = tileCenter(fx.x, fx.y);
    const a = Math.max(0, 1 - fx.t / fx.life);
    ctx.save();
    ctx.globalAlpha = a;
    if (fx.kind === 'tracer' && fx.fromX !== undefined) {
      const from = tileCenter(fx.fromX, fx.fromY);
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(from.cx, from.cy - 8);
      ctx.lineTo(cx, cy - 8);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx, cy - 8, 6, 0, Math.PI * 2); ctx.fill();
    } else if (fx.kind === 'ring' || fx.kind === 'burst') {
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 12 + fx.t * 46, 0, Math.PI * 2);
      ctx.stroke();
      if (fx.text) drawFxText(ctx, cx, cy - 34 - fx.t * 18, fx.text, fx.color, 24);
    } else if (fx.kind === 'combo') {
      drawFxText(ctx, cx, cy - 10 - fx.t * 12, fx.text, fx.color, 21);
    } else if (fx.text) {
      drawFxText(ctx, cx, cy - 30 - fx.t * 26, fx.text, fx.color, 23);
    }
    ctx.restore();
  }
}

function drawFxText(ctx, x, y, text, color, size) {
  ctx.font = `900 ${size}px "Arial Narrow", Arial, sans-serif`;
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = 'rgba(6,26,34,0.88)';
  ctx.fillRect(x - w / 2, y - size * 0.72, w, size * 1.35);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - w / 2, y - size * 0.72, w, size * 1.35);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}
