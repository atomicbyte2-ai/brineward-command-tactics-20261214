// Resolving attacks: hit roll, damage, crits, counters, deaths and the
// impact text that tells the player exactly what happened and why.

import { pushFx, pushLog } from './gameState.js';
import { missReason, previewAttack } from './hitChanceModel.js';

export function damageUnit(state, unit, amount, source) {
  if (!unit.alive || amount <= 0) return 0;
  const dealt = Math.min(amount, unit.hp);
  unit.hp -= amount;
  if (source && source.side === 'player' && unit.side === 'enemy') state.stats.dealt += dealt;
  if (unit.side === 'player' && source && source.side === 'enemy') state.stats.taken += dealt;
  if (unit.hp <= 0) {
    unit.hp = 0;
    unit.alive = false;
    if (unit.side === 'enemy' && unit.kind !== 'engine') state.stats.kills += 1;
    pushLog(state, `${unit.name} IS DOWN`);
    pushFx(state, 'burst', unit.x, unit.y, 'DOWN', unit.side === 'enemy' ? '#f15bb5' : '#ffd166');
  }
  return dealt;
}

export function resolveAttack(state, attacker, defender, opts = {}) {
  const preview = previewAttack(state, attacker, defender, opts);
  const label = opts.label || attacker.name;
  attacker.facing = defender.x >= attacker.x ? 1 : -1;
  pushFx(state, 'tracer', defender.x, defender.y, '', attacker.side === 'player' ? '#ffd166' : '#f15bb5');
  state.fx[state.fx.length - 1].fromX = attacker.x;
  state.fx[state.fx.length - 1].fromY = attacker.y;
  if (attacker.side === 'player') state.stats.shots += 1;

  const roll = state.rng() * 100;
  if (roll >= preview.hit) {
    if (attacker.side === 'player') state.stats.misses += 1;
    const why = missReason(preview);
    pushLog(state, `${label} MISSES ${defender.name} — ${why} (HIT ${preview.hit}%)`);
    pushFx(state, 'text', defender.x, defender.y, `MISS — ${why.split(' ')[0]}`, '#cfe8ff');
    return { hit: false, preview, damage: 0 };
  }
  if (attacker.side === 'player') state.stats.hits += 1;
  const crit = state.rng() < 0.1;
  let damage = preview.dmgMin + Math.floor(state.rng() * (preview.dmgMax - preview.dmgMin + 1));
  if (crit) damage += 4;
  const wasMarked = preview.marked;
  if (defender.marked && attacker.side === 'player') defender.marked = false;
  damageUnit(state, defender, damage, attacker);
  const tags = [];
  if (crit) tags.push('CRITICAL');
  if (preview.flank) tags.push('FLANK +2');
  if (wasMarked) tags.push('MARKED +3');
  pushLog(state, `${label} HITS ${defender.name} · HIT ${preview.hit}% · ${damage} DMG${tags.length ? ' · ' + tags.join(' · ') : ''}`);
  pushFx(state, 'text', defender.x, defender.y, crit ? `CRITICAL ${damage}` : `${damage}`, crit ? '#ffe45e' : '#ffffff');
  if (wasMarked || (preview.flank && attacker.side === 'player')) {
    if (attacker.side === 'player') state.stats.combos += 1;
    pushFx(state, 'combo', defender.x, defender.y - 1, wasMarked ? 'MARKED · +3 DMG' : 'FLANK · +2 DMG', '#7fe3c3');
  }

  // Counter-attack: a surviving defender in range answers at half damage.
  if (defender.alive && preview.counter > 0 && attacker.alive) {
    const counterRoll = state.rng() * 100;
    if (counterRoll < 65) {
      damageUnit(state, attacker, preview.counter, defender);
      pushLog(state, `${defender.name} COUNTERS · ${preview.counter} DMG`);
      pushFx(state, 'text', attacker.x, attacker.y, `COUNTER ${preview.counter}`, '#ffb703');
    } else {
      pushLog(state, `${defender.name} COUNTER MISSES`);
    }
  }
  return { hit: true, preview, damage, crit };
}

export function healUnit(state, unit, amount, source) {
  if (!unit.alive) return 0;
  const healed = Math.min(amount, unit.maxHp - unit.hp);
  unit.hp += healed;
  if (source && source.side === 'player') state.stats.heals += healed;
  pushFx(state, 'text', unit.x, unit.y, `+${healed} HP`, '#7fe3c3');
  return healed;
}
