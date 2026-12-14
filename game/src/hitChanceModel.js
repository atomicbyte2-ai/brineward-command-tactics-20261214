// The hit-chance model: every modifier named, summed and clamped, so the
// preview card can show exactly why a shot is 84% and not 60%.

import { manhattan, tileAt } from './gridAndTerrain.js';
import { coverFor, effectiveRange, hasLineOfSight, isFlanking } from './coverAndLineOfSight.js';

export function previewAttack(state, attacker, defender, opts = {}) {
  const dist = manhattan(attacker.x, attacker.y, defender.x, defender.y);
  const range = opts.rangeOverride || effectiveRange(state, attacker);
  const los = hasLineOfSight(state, attacker.x, attacker.y, defender.x, defender.y);
  const inRange = dist >= 1 && dist <= range;
  const mods = [];
  let hit = attacker.acc;
  mods.push({ label: `BASE ${attacker.acc}%`, val: 0 });

  const cover = coverFor(state, attacker, defender);
  if (cover.pct > 0) {
    hit -= cover.pct;
    mods.push({ label: `${cover.label}`, val: -cover.pct });
  }
  const flank = isFlanking(state, attacker, defender);
  if (flank) {
    hit += 15;
    mods.push({ label: 'FLANK +15%', val: 15 });
  }
  if (tileAt(state, attacker.x, attacker.y) === '^' && dist > 1) {
    hit += 10;
    mods.push({ label: 'HIGH GROUND +10%', val: 10 });
  }
  if (tileAt(state, defender.x, defender.y) === '^' && dist > 1) {
    hit -= 10;
    mods.push({ label: 'TARGET ON HIGH GROUND -10%', val: -10 });
  }
  if (tileAt(state, attacker.x, attacker.y) === '~') {
    hit -= 15;
    mods.push({ label: 'WADING -15%', val: -15 });
  }
  if (tileAt(state, defender.x, defender.y) === '~') {
    hit += 10;
    mods.push({ label: 'TARGET EXPOSED IN WATER +10%', val: 10 });
  }
  const rule = state.mission.rule;
  if ((rule === 'fog' || rule === 'storm') && dist > 2) {
    hit -= 15;
    mods.push({ label: 'FOG BANK -15%', val: -15 });
  }
  if (rule === 'lantern' && attacker.side === 'player') {
    const pylon = state.units.find((u) => u.kind === 'pylon' && u.alive);
    if (pylon && manhattan(attacker.x, attacker.y, pylon.x, pylon.y) <= 3) {
      hit += 10;
      mods.push({ label: 'LANTERN LIGHT +10%', val: 10 });
    }
  }
  if (dist > 2 && attacker.range > 1) {
    const fall = (dist - 2) * 5;
    hit -= fall;
    mods.push({ label: `LONG SHOT -${fall}%`, val: -fall });
  }
  hit = Math.max(25, Math.min(97, Math.round(hit)));

  let dmg = attacker.dmg + (opts.bonusDmg || 0);
  if (flank) dmg += 2;
  if (defender.marked && attacker.side === 'player') dmg += 3;
  const armor = Math.max(0, defender.armor - (defender.corroded > 0 ? 1 : 0));
  const dmgMin = Math.max(1, dmg - 1 - armor);
  const dmgMax = Math.max(1, dmg + 1 - armor);

  let counter = 0;
  if (!opts.noCounter && defender.alive && defender.dmg > 0
    && dist <= effectiveRange(state, defender)
    && hasLineOfSight(state, defender.x, defender.y, attacker.x, attacker.y)) {
    counter = Math.max(1, Math.round(defender.dmg / 2) - attacker.armor);
  }
  return {
    hit, dmgMin, dmgMax, mods, flank, cover, counter, dist, range, los, inRange,
    canAttack: inRange && los, marked: defender.marked && attacker.side === 'player',
    armor,
  };
}

export function missReason(preview) {
  // The biggest negative modifier is the story the log tells.
  const negatives = preview.mods.filter((m) => m.val < 0).sort((a, b) => a.val - b.val);
  if (negatives.length) return negatives[0].label;
  return 'THE SHOT WENT WIDE';
}

export function previewHeadline(attacker, defender, preview) {
  const bits = [`HIT ${preview.hit}%`, `DMG ${preview.dmgMin}-${preview.dmgMax}`];
  if (preview.flank) bits.push('FLANK +2');
  if (preview.marked) bits.push('MARKED +3');
  if (preview.cover.pct > 0) bits.push(`COVER -${preview.cover.pct}%`);
  if (preview.counter > 0) bits.push(`COUNTER ${preview.counter}`);
  return `${attacker.name} -> ${defender.name}: ${bits.join(' · ')}`;
}
