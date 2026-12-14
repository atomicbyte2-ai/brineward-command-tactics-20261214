// The centre decision banner: the core choice and its payoff in numbers,
// readable in a still frame — "FLANK THE BULWARK: HIT 84% · 7 DMG".

import { LAYOUT } from './boardRenderer.js';

export function drawDecisionBanner(ctx, headline, subline) {
  if (!headline) return;
  const w = 640;
  const x = LAYOUT.boardX + (12 * LAYOUT.tile - w) / 2;
  const y = LAYOUT.boardY + 10;
  ctx.save();
  ctx.fillStyle = 'rgba(7,32,42,0.92)';
  ctx.beginPath();
  ctx.moveTo(x + 18, y);
  ctx.lineTo(x + w - 18, y);
  ctx.lineTo(x + w, y + 30);
  ctx.lineTo(x + w - 18, y + 60);
  ctx.lineTo(x + 18, y + 60);
  ctx.lineTo(x, y + 30);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe8a3';
  ctx.font = '900 25px "Arial Narrow", Arial, sans-serif';
  ctx.fillText(headline, x + w / 2, y + 22, w - 40);
  if (subline) {
    ctx.fillStyle = '#a8e6ff';
    ctx.font = '700 16px "Arial Narrow", Arial, sans-serif';
    ctx.fillText(subline, x + w / 2, y + 46, w - 40);
  }
  ctx.restore();
}
