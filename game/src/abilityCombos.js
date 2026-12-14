// Fourteen abilities and the combos they make together: mark into harpoon,
// push into deep water, shield wall over kelp, mortar splash, arc chain.

import { inBounds, manhattan, tileAt, unitAt } from './gridAndTerrain.js';
import { pushFx, pushLog } from './gameState.js';
import { damageUnit, healUnit, resolveAttack } from './combatResolver.js';
import { hasLineOfSight } from './coverAndLineOfSight.js';

export const ABILITIES = {
  shieldWall: { id: 'shieldWall', name: 'SHIELD WALL', target: 'self', range: 0, cooldown: 2, desc: 'You and adjacent allies gain 20% cover until next turn' },
  brace: { id: 'brace', name: 'BRACE', target: 'self', range: 0, cooldown: 3, desc: 'Recover 5 HP and hold the line' },
  markShot: { id: 'markShot', name: 'MARK SHOT', target: 'enemy', range: 4, cooldown: 1, desc: '2 damage and MARK: next ally hit +3 damage' },
  pinShot: { id: 'pinShot', name: 'PIN SHOT', target: 'enemy', range: 3, cooldown: 2, desc: '3 damage and root the husk for a turn' },
  mend: { id: 'mend', name: 'MEND', target: 'ally', range: 3, cooldown: 1, desc: 'Restore 6 HP to an ally' },
  tidePush: { id: 'tidePush', name: 'TIDE PUSH', target: 'enemy', range: 3, cooldown: 2, desc: 'Shove a husk 2 tiles. Deep water: 4 damage' },
  mortar: { id: 'mortar', name: 'SPLASH MORTAR', target: 'enemy', range: 3, cooldown: 2, desc: '5 damage, splashes clustered husks for 3' },
  arcCoil: { id: 'arcCoil', name: 'ARC COIL', target: 'enemy', range: 3, cooldown: 2, desc: '4 damage, chains 2 to a neighbouring husk' },
  dash: { id: 'dash', name: 'DASH', target: 'self', range: 0, cooldown: 2, desc: '+3 movement this turn, still attack after' },
  flankStrike: { id: 'flankStrike', name: 'FLANK STRIKE', target: 'enemy', range: 1, cooldown: 1, desc: 'Melee strike, +3 damage from the flank' },
  slam: { id: 'slam', name: 'SLAM', target: 'enemy', range: 1, cooldown: 2, desc: 'Knocks the target back a tile' },
  venom: { id: 'venom', name: 'VENOM STING', target: 'enemy', range: 1, cooldown: 2, desc: 'Slows the target movement by 2' },
  plating: { id: 'plating', name: 'PLATING', target: 'self', range: 0, cooldown: 3, desc: 'Brace plating: 20% cover until next turn' },
  acid: { id: 'acid', name: 'ACID SPIT', target: 'enemy', range: 3, cooldown: 2, desc: 'Corrodes cover and armour for 2 turns' },
};

export function abilityReady(unit, abilityId) {
  return (unit.cooldowns[abilityId] || 0) <= 0;
}

export function abilityTargets(state, caster, abilityId) {
  const ability = ABILITIES[abilityId];
  if (!ability || ability.target === 'self') return [];
  return state.units.filter((u) => {
    if (!u.alive || u.id === caster.id) return false;
    const dist = manhattan(caster.x, caster.y, u.x, u.y);
    if (dist < 1 || dist > ability.range) return false;
    if (!hasLineOfSight(state, caster.x, caster.y, u.x, u.y)) return false;
    if (ability.target === 'ally') return u.side === caster.side && u.hp < u.maxHp;
    return u.side !== caster.side && u.side !== 'neutral';
  });
}

function combo(state, x, y, text) {
  state.stats.combos += 1;
  pushFx(state, 'combo', x, y - 1, text, '#7fe3c3');
  pushLog(state, `COMBO: ${text}`);
}

function pushUnit(state, caster, target, tiles) {
  const dx = Math.sign(target.x - caster.x);
  const dy = Math.sign(target.y - caster.y);
  const stepX = Math.abs(target.x - caster.x) >= Math.abs(target.y - caster.y) ? dx : 0;
  const stepY = stepX === 0 ? dy : 0;
  let pushed = 0;
  for (let i = 0; i < tiles; i++) {
    const nx = target.x + stepX;
    const ny = target.y + stepY;
    if (!inBounds(nx, ny)) {
      damageUnit(state, target, 3, caster);
      pushFx(state, 'text', target.x, target.y, 'SLAMMED 3', '#ffe45e');
      break;
    }
    const tile = tileAt(state, nx, ny);
    if (tile === 'd') {
      target.x = nx; target.y = ny; pushed++;
      damageUnit(state, target, 4, caster);
      combo(state, nx, ny, 'PUSHED INTO THE TIDE · 4 DMG');
      break;
    }
    if (tile === '#' || tile === 'c' || unitAt(state, nx, ny)) {
      damageUnit(state, target, 3, caster);
      pushFx(state, 'text', target.x, target.y, 'CRASH 3', '#ffe45e');
      break;
    }
    target.x = nx; target.y = ny; pushed++;
  }
  return pushed;
}

export function applyAbility(state, caster, abilityId, target) {
  const ability = ABILITIES[abilityId];
  if (!ability || !abilityReady(caster, abilityId)) return { ok: false, msg: 'ON COOLDOWN' };
  caster.cooldowns[abilityId] = ability.cooldown;
  const label = `${caster.name} ${ability.name}`;
  switch (abilityId) {
    case 'shieldWall': {
      caster.shield = true;
      for (const u of state.units) {
        if (u.alive && u.side === caster.side && manhattan(u.x, u.y, caster.x, caster.y) === 1) u.shield = true;
      }
      pushLog(state, `${label}: adjacent allies COVER +20% (stacks to 45%)`);
      pushFx(state, 'combo', caster.x, caster.y - 1, 'SHIELD WALL · COVER 45%', '#7fe3c3');
      state.stats.combos += 1;
      return { ok: true, endsAction: true };
    }
    case 'plating':
      caster.shield = true;
      pushLog(state, `${label}: COVER +20%`);
      return { ok: true, endsAction: true };
    case 'brace': {
      const healed = healUnit(state, caster, 5, caster);
      pushLog(state, `${label}: +${healed} HP`);
      return { ok: true, endsAction: true };
    }
    case 'dash':
      caster.moveLeft += 3;
      caster.acted = false;
      pushLog(state, `${label}: +3 MOVE (now ${caster.moveLeft})`);
      pushFx(state, 'text', caster.x, caster.y, 'DASH +3', '#ffe8a3');
      return { ok: true, endsAction: false };
    case 'mend': {
      const healed = healUnit(state, target, 6, caster);
      pushLog(state, `${label} -> ${target.name}: +${healed} HP`);
      return { ok: true, endsAction: true };
    }
    case 'markShot': {
      const r = resolveAttack(state, caster, target, { bonusDmg: -3, noCounter: true, rangeOverride: 4, label });
      if (r.hit && target.alive) {
        target.marked = true;
        pushFx(state, 'combo', target.x, target.y - 1, 'MARKED · NEXT HIT +3', '#ffe45e');
        pushLog(state, `${target.name} MARKED: next ally hit +3 DMG`);
      }
      return { ok: true, endsAction: true };
    }
    case 'pinShot': {
      const r = resolveAttack(state, caster, target, { bonusDmg: -2, noCounter: true, rangeOverride: 3, label });
      if (r.hit && target.alive) {
        target.rooted = 1;
        pushFx(state, 'text', target.x, target.y, 'ROOTED', '#cfe8ff');
      }
      return { ok: true, endsAction: true };
    }
    case 'tidePush': {
      pushFx(state, 'ring', target.x, target.y, '', '#7fe3c3');
      const moved = pushUnit(state, caster, target, 2);
      pushLog(state, `${label}: ${target.name} shoved ${moved} tile${moved === 1 ? '' : 's'}`);
      if (tileAt(state, target.x, target.y) === '~') {
        damageUnit(state, target, 2, caster);
        combo(state, target.x, target.y, 'DUNKED · +2 DMG');
      }
      return { ok: true, endsAction: true };
    }
    case 'mortar': {
      pushFx(state, 'ring', target.x, target.y, 'SPLASH', '#ffb703');
      const r = resolveAttack(state, caster, target, { bonusDmg: -1, noCounter: true, rangeOverride: 3, label });
      let splashed = 0;
      for (const u of state.units) {
        if (u.alive && u.side === 'enemy' && u.id !== target.id
          && Math.abs(u.x - target.x) <= 1 && Math.abs(u.y - target.y) <= 1) {
          damageUnit(state, u, 3, caster);
          pushFx(state, 'text', u.x, u.y, 'SPLASH 3', '#ffb703');
          splashed++;
        }
      }
      if (r.hit && splashed > 0) combo(state, target.x, target.y, `SPLASH · ${splashed + 1} HUSKS HIT`);
      return { ok: true, endsAction: true };
    }
    case 'arcCoil': {
      const r = resolveAttack(state, caster, target, { bonusDmg: -2, noCounter: true, rangeOverride: 3, label });
      if (r.hit) {
        const neighbour = state.units.find((u) => u.alive && u.side === 'enemy' && u.id !== target.id
          && manhattan(u.x, u.y, target.x, target.y) === 1);
        if (neighbour) {
          damageUnit(state, neighbour, 2, caster);
          pushFx(state, 'text', neighbour.x, neighbour.y, 'ARC 2', '#ffe45e');
          combo(state, target.x, target.y, 'ARC CHAIN · +2 DMG');
        }
      }
      return { ok: true, endsAction: true };
    }
    case 'flankStrike': {
      resolveAttack(state, caster, target, { bonusDmg: 1, label });
      return { ok: true, endsAction: true };
    }
    case 'slam': {
      const r = resolveAttack(state, caster, target, { label });
      if (r.hit && target.alive) pushUnit(state, caster, target, 1);
      return { ok: true, endsAction: true };
    }
    case 'venom': {
      const r = resolveAttack(state, caster, target, { bonusDmg: -1, label });
      if (r.hit && target.alive) {
        target.slowed = 2;
        pushFx(state, 'text', target.x, target.y, 'SLOWED -2 MOVE', '#f15bb5');
      }
      return { ok: true, endsAction: true };
    }
    case 'acid': {
      const r = resolveAttack(state, caster, target, { bonusDmg: -1, noCounter: true, rangeOverride: 3, label });
      if (r.hit && target.alive) {
        target.corroded = 2;
        pushFx(state, 'text', target.x, target.y, 'CORRODED', '#9b5de5');
      }
      return { ok: true, endsAction: true };
    }
    default:
      return { ok: false, msg: 'UNKNOWN ABILITY' };
  }
}
