// Unit silhouettes: every class reads by shape, colour and letter at a
// glance — amber wardens against rust and magenta husks, never confusable.

import { classDef } from './unitClasses.js';

function shapePath(ctx, shape, s) {
  ctx.beginPath();
  switch (shape) {
    case 'shield':
      ctx.moveTo(0, -s); ctx.lineTo(s * 0.85, -s * 0.55); ctx.lineTo(s * 0.7, s * 0.6);
      ctx.lineTo(0, s); ctx.lineTo(-s * 0.7, s * 0.6); ctx.lineTo(-s * 0.85, -s * 0.55);
      break;
    case 'spear':
      ctx.moveTo(0, -s * 1.15); ctx.lineTo(s * 0.55, s * 0.2); ctx.lineTo(s * 0.3, s);
      ctx.lineTo(-s * 0.3, s); ctx.lineTo(-s * 0.55, s * 0.2);
      break;
    case 'wave':
      ctx.moveTo(-s, s * 0.5);
      ctx.quadraticCurveTo(-s * 0.5, -s, 0, -s * 0.2);
      ctx.quadraticCurveTo(s * 0.5, s * 0.4, s, -s * 0.5);
      ctx.lineTo(s, s); ctx.lineTo(-s, s);
      break;
    case 'mortar':
      ctx.moveTo(-s * 0.9, s); ctx.lineTo(-s * 0.45, -s * 0.4); ctx.lineTo(0, -s);
      ctx.lineTo(s * 0.45, -s * 0.4); ctx.lineTo(s * 0.9, s);
      break;
    case 'dart':
      ctx.moveTo(s * 1.1, 0); ctx.lineTo(-s * 0.4, -s * 0.8); ctx.lineTo(-s * 0.9, 0);
      ctx.lineTo(-s * 0.4, s * 0.8);
      break;
    case 'lantern':
      ctx.moveTo(-s * 0.55, -s); ctx.lineTo(s * 0.55, -s); ctx.lineTo(s * 0.8, s * 0.7);
      ctx.lineTo(0, s); ctx.lineTo(-s * 0.8, s * 0.7);
      break;
    case 'claw':
      ctx.moveTo(-s, -s * 0.7); ctx.lineTo(-s * 0.25, -s * 0.25); ctx.lineTo(0, -s);
      ctx.lineTo(s * 0.25, -s * 0.25); ctx.lineTo(s, -s * 0.7); ctx.lineTo(s * 0.6, s);
      ctx.lineTo(-s * 0.6, s);
      break;
    case 'sting':
      ctx.moveTo(s * 1.15, -s * 0.9); ctx.lineTo(s * 0.2, s * 0.1); ctx.lineTo(s * 0.7, s);
      ctx.lineTo(-s * 0.7, s); ctx.lineTo(-s * 0.5, -s * 0.5);
      break;
    case 'plate':
      ctx.rect(-s * 0.95, -s * 0.9, s * 1.9, s * 1.8);
      break;
    case 'spout':
      ctx.moveTo(-s * 0.8, s); ctx.quadraticCurveTo(-s * 0.9, -s * 0.6, 0, -s);
      ctx.quadraticCurveTo(s * 0.9, -s * 0.6, s * 0.8, s);
      break;
    case 'engine':
      ctx.moveTo(-s, s); ctx.lineTo(-s, -s * 0.4); ctx.lineTo(-s * 0.4, -s * 0.4);
      ctx.lineTo(-s * 0.4, -s); ctx.lineTo(s * 0.4, -s); ctx.lineTo(s * 0.4, -s * 0.4);
      ctx.lineTo(s, -s * 0.4); ctx.lineTo(s, s);
      break;
    default:
      ctx.arc(0, 0, s, 0, Math.PI * 2);
  }
  ctx.closePath();
}

export function drawUnit(ctx, unit, cx, cy, size, opts = {}) {
  const def = classDef(unit.kind);
  const s = size * 0.36;
  ctx.save();
  ctx.translate(cx, cy);
  if (unit.acted && unit.side === 'player' && !opts.portrait) ctx.globalAlpha = 0.55;

  // Base disc: round for wardens, spiked ring for husks.
  ctx.beginPath();
  ctx.arc(0, s * 0.72, s * 1.05, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(4,24,32,0.55)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = unit.side === 'enemy' ? '#f15bb5' : '#ffd166';
  if (unit.side === 'neutral') ctx.strokeStyle = '#7fe3c3';
  ctx.stroke();

  // Silhouette body.
  ctx.save();
  if (unit.facing < 0 && (def.shape === 'dart' || def.shape === 'sting')) ctx.scale(-1, 1);
  shapePath(ctx, def.shape, s);
  const grad = ctx.createLinearGradient(0, -s, 0, s);
  grad.addColorStop(0, def.color);
  grad.addColorStop(1, def.dark);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(10,20,24,0.85)';
  ctx.stroke();
  ctx.restore();

  // Lantern glow core for wardens, furnace eye for husks.
  ctx.beginPath();
  ctx.arc(0, -s * 0.15, s * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = unit.side === 'enemy' ? '#2b0a12' : '#fff7d6';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(10,20,24,0.7)';
  ctx.stroke();

  // Class letter.
  ctx.fillStyle = unit.side === 'enemy' ? '#ffd6ec' : '#17323c';
  ctx.font = `900 ${Math.round(size * 0.34)}px "Arial Narrow", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(unit.letter, 0, -s * 0.12);

  if (unit.shield) {
    ctx.beginPath();
    ctx.arc(0, 0, s * 1.35, Math.PI * 0.85, Math.PI * 2.15);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#7fe3c3';
    ctx.stroke();
  }
  if (unit.marked) {
    ctx.strokeStyle = '#ffe45e';
    ctx.lineWidth = 3;
    const r = s * 1.45;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(dx * r, dy * r * 0.55);
      ctx.lineTo(dx * r, dy * r);
      ctx.lineTo(dx * r * 0.55, dy * r);
      ctx.stroke();
    }
  }
  ctx.restore();

  if (!opts.portrait) {
    // HP bar with pips and the number, always.
    const w = size * 0.92;
    const x = cx - w / 2;
    const y = cy + size * 0.34;
    ctx.fillStyle = 'rgba(4,24,32,0.85)';
    ctx.fillRect(x - 2, y - 2, w + 4, 13);
    const frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = unit.side === 'enemy' ? '#f15bb5' : '#7fe3c3';
    if (frac < 0.35) ctx.fillStyle = '#ff5964';
    ctx.fillRect(x, y, w * frac, 9);
    ctx.strokeStyle = 'rgba(255,243,196,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < unit.maxHp; i += 4) {
      const px = x + (w * i) / unit.maxHp;
      ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + 9); ctx.stroke();
    }
    ctx.fillStyle = '#fff7d6';
    ctx.font = '900 13px "Arial Narrow", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${unit.hp}`, cx, y + 5);
  }
}
