// The five tide-warden classes and the four husk types: stats, silhouettes,
// colours and ability ids. One clear job: who the units are.

export const WARDEN_CLASSES = {
  anchor: {
    kind: 'anchor', name: 'ANCHOR', letter: 'A', shape: 'shield',
    hp: 26, move: 3, range: 1, dmg: 6, acc: 82, armor: 1, speed: 4,
    color: '#f2b33d', dark: '#8a5a12', role: 'Shield wall: adjacent allies gain cover',
    abilities: ['shieldWall', 'brace'],
  },
  harpooner: {
    kind: 'harpooner', name: 'HARPOONER', letter: 'H', shape: 'spear',
    hp: 18, move: 4, range: 4, dmg: 5, acc: 80, armor: 0, speed: 7,
    color: '#ffd166', dark: '#9c6b1e', role: 'Marks targets: next ally hit +3 damage',
    abilities: ['markShot', 'pinShot'],
  },
  tidecaller: {
    kind: 'tidecaller', name: 'TIDECALLER', letter: 'T', shape: 'wave',
    hp: 17, move: 4, range: 3, dmg: 4, acc: 78, armor: 0, speed: 6,
    color: '#7fe3c3', dark: '#1e7a5c', role: 'Heals allies, shoves husks into the tide',
    abilities: ['mend', 'tidePush'],
  },
  sparkwright: {
    kind: 'sparkwright', name: 'SPARKWRIGHT', letter: 'S', shape: 'mortar',
    hp: 16, move: 3, range: 3, dmg: 6, acc: 76, armor: 0, speed: 5,
    color: '#ffb703', dark: '#8a5a12', role: 'Splash mortar and chaining arc coil',
    abilities: ['mortar', 'arcCoil'],
  },
  runner: {
    kind: 'runner', name: 'RUNNER', letter: 'R', shape: 'dart',
    hp: 17, move: 6, range: 1, dmg: 6, acc: 84, armor: 0, speed: 9,
    color: '#ffe8a3', dark: '#9c6b1e', role: 'Fast flanker: +2 damage from the flank',
    abilities: ['dash', 'flankStrike'],
  },
  keeper: {
    kind: 'keeper', name: 'LANTERN KEEPER', letter: 'K', shape: 'lantern',
    hp: 20, move: 5, range: 1, dmg: 2, acc: 70, armor: 1, speed: 6,
    color: '#fff3c4', dark: '#9c6b1e', role: 'Escort to the tide gate. Keep the light alive',
    abilities: [],
  },
  captive: {
    kind: 'captive', name: 'SIGNAL RUNNER', letter: '!', shape: 'dart',
    hp: 14, move: 6, range: 1, dmg: 2, acc: 70, armor: 0, speed: 8,
    color: '#c8f7dc', dark: '#1e7a5c', role: 'Free her, then reach the west gate',
    abilities: [],
  },
};

export const HUSK_TYPES = {
  husk: {
    kind: 'husk', name: 'RUST HUSK', letter: 'U', shape: 'claw',
    hp: 13, move: 4, range: 1, dmg: 5, acc: 74, armor: 0, speed: 5,
    color: '#e4572e', dark: '#7a2410', role: 'Melee automaton. Slam knocks you back',
    abilities: ['slam'],
  },
  stinger: {
    kind: 'stinger', name: 'STINGER', letter: 'G', shape: 'sting',
    hp: 10, move: 6, range: 1, dmg: 5, acc: 80, armor: 0, speed: 9,
    color: '#f15bb5', dark: '#7c1d54', role: 'Fast flanker. Venom sting slows movement',
    abilities: ['venom'],
  },
  bulwark: {
    kind: 'bulwark', name: 'BULWARK', letter: 'B', shape: 'plate',
    hp: 22, move: 3, range: 1, dmg: 6, acc: 72, armor: 2, speed: 3,
    color: '#c1440e', dark: '#5f1d06', role: 'Armoured wall. Plating shrugs off 2 damage',
    abilities: ['plating'],
  },
  spitter: {
    kind: 'spitter', name: 'SPITTER', letter: 'P', shape: 'spout',
    hp: 11, move: 4, range: 3, dmg: 4, acc: 76, armor: 0, speed: 6,
    color: '#9b5de5', dark: '#4a2480', role: 'Ranged acid. Corrodes armour and cover',
    abilities: ['acid'],
  },
  engine: {
    kind: 'engine', name: 'TIDE ENGINE', letter: 'E', shape: 'engine',
    hp: 20, move: 0, range: 2, dmg: 4, acc: 70, armor: 1, speed: 1,
    color: '#d90429', dark: '#5f0212', role: 'Destroy it to still the flood',
    abilities: [],
  },
  pylon: {
    kind: 'pylon', name: 'LANTERN PYLON', letter: 'L', shape: 'lantern',
    hp: 32, move: 0, range: 0, dmg: 0, acc: 0, armor: 1, speed: 0,
    color: '#ffe8a3', dark: '#9c6b1e', role: 'Hold it: if the light dies, the causeway falls',
    abilities: [],
  },
};

export function classDef(kind) {
  return WARDEN_CLASSES[kind] || HUSK_TYPES[kind];
}

export const SQUAD_ORDER = ['anchor', 'harpooner', 'tidecaller', 'sparkwright', 'runner'];
