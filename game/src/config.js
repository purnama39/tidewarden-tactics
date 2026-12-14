// Tidewarden Tactics — game constants, terrain types and unit class definitions.
// Everything balance-related lives here so the rest of the code stays mechanical.

export const TILE = 56;            // pixels per tile
export const BOARD_W = 14;         // tiles across
export const BOARD_H = 9;          // tiles down

export const TERRAIN = {
  sand:   { name: 'Sand',    cost: 1,  defense: 0,  color: '#d9c48f', accent: '#c9b27a', walk: true },
  grass:  { name: 'Meadow',  cost: 1,  defense: 0,  color: '#8fb573', accent: '#7ba35f', walk: true },
  rock:   { name: 'High Rock', cost: 2, defense: 25, color: '#8a8f9a', accent: '#767b87', walk: true },
  tide:   { name: 'Shallows', cost: 2, defense: -10, color: '#6aa9c9', accent: '#5b97b8', walk: true },
  reef:   { name: 'Reef',    cost: 3,  defense: 10, color: '#4d7f9b', accent: '#42708a', walk: true },
  wall:   { name: 'Sea Wall', cost: 0,  defense: 0,  color: '#5c5650', accent: '#4a443f', walk: false },
  beacon: { name: 'Beacon',  cost: 1,  defense: 20, color: '#c98f4d', accent: '#b57c3e', walk: true },
};

// Unit classes. The player field is Tidewardens; the enemy force is the Drift Scourge.
export const CLASSES = {
  vanguard: {
    name: 'Vanguard', team: 'warden',
    hp: 26, move: 4, range: 1, might: 7, guard: 3,
    ability: 'Bulwark', abilityDesc: 'Brace: +8 defense until your next turn, and enemies that strike you lose 3 HP.',
    abilityRange: 0, abilityCooldown: 2,
    role: 'melee wall',
  },
  tidecaller: {
    name: 'Tidecaller', team: 'warden',
    hp: 20, move: 3, range: 3, might: 6, guard: 1,
    ability: 'Undertow', abilityDesc: 'Pull a foe 2 tiles toward you across shallow water.',
    abilityRange: 4, abilityCooldown: 2,
    role: 'ranged control',
  },
  striker: {
    name: 'Striker', team: 'warden',
    hp: 18, move: 5, range: 1, might: 8, guard: 1,
    ability: 'Riptide Lunge', abilityDesc: 'Leap 3 tiles and strike for double might.',
    abilityRange: 3, abilityCooldown: 3,
    role: 'assassin',
  },
  drumcrab: {
    name: 'Driftclaw', team: 'scourge',
    hp: 24, move: 3, range: 1, might: 6, guard: 2,
    role: 'melee grunt',
  },
  spitter: {
    name: 'Saltspitter', team: 'scourge',
    hp: 16, move: 3, range: 3, might: 5, guard: 0,
    role: 'ranged harasser',
  },
  bully: {
    name: 'Reefbreaker', team: 'scourge',
    hp: 34, move: 2, range: 1, might: 10, guard: 4,
    role: 'heavy',
  },
};

// A campaign of three maps. Each entry is a row of terrain keys; w = wall.
// Maps end when every Scourge is defeated or every Warden falls.
export const CAMPAIGN = [
  {
    name: 'Cove of First Light',
    goal: 'Drive the Scourge scouts from the cove.',
    rows: [
      'sssggssgsssgss',
      'ssrggsssggrsss',
      'sggggsssgggggs',
      'sggggttttgggss',
      'sggggtrrtgggrs',
      'sggggttttggggs',
      'ssggggggggrsss',
      'sssggwbwgsssss',
      'ssssssssssssss',
    ],
    wardens: [
      { cls: 'vanguard',  x: 6, y: 7 },
      { cls: 'tidecaller', x: 7, y: 6 },
      { cls: 'striker',   x: 5, y: 6 },
    ],
    scourge: [
      { cls: 'drumcrab', x: 3, y: 2 },
      { cls: 'drumcrab', x: 10, y: 3 },
      { cls: 'spitter',  x: 11, y: 1 },
      { cls: 'spitter',  x: 2, y: 1 },
    ],
  },
  {
    name: 'The Shallows Run',
    goal: 'Cross the tidal flats and break the Reefbreaker.',
    rows: [
      'gggttttggggrss',
      'gggtttttgggggs',
      'sggtttrttggggs',
      'sgggtttttggggs',
      'sggggttttgggss',
      'ssggrttttgggss',
      'sssggtttgggrss',
      'sssgggggggssss',
      'ssssgwbwgsssss',
    ],
    wardens: [
      { cls: 'vanguard',  x: 5, y: 7 },
      { cls: 'tidecaller', x: 7, y: 7 },
      { cls: 'striker',   x: 9, y: 7 },
    ],
    scourge: [
      { cls: 'bully',   x: 7, y: 2 },
      { cls: 'drumcrab', x: 4, y: 3 },
      { cls: 'drumcrab', x: 10, y: 4 },
      { cls: 'spitter', x: 2, y: 2 },
      { cls: 'spitter', x: 12, y: 3 },
    ],
  },
  {
    name: 'Storm Beacon',
    goal: 'Hold the beacon ridge and end the Scourge tide.',
    rows: [
      'sssggsssgsssss',
      'ssrggbrgggrsss',
      'sgggwbgwgggggs',
      'sgggggggrggggs',
      'sggtttggtttggs',
      'sggttrggrttggs',
      'sggtttggtttggs',
      'ssggggggggggss',
      'ssssssssssssss',
    ],
    wardens: [
      { cls: 'vanguard',  x: 6, y: 2 },
      { cls: 'tidecaller', x: 5, y: 2 },
      { cls: 'striker',   x: 7, y: 2 },
    ],
    scourge: [
      { cls: 'bully',    x: 6, y: 8 },
      { cls: 'bully',    x: 1, y: 7 },
      { cls: 'drumcrab', x: 3, y: 6 },
      { cls: 'drumcrab', x: 11, y: 6 },
      { cls: 'spitter',  x: 0, y: 4 },
      { cls: 'spitter',  x: 13, y: 4 },
    ],
  },
];

export const ACTION_POINTS_MESSAGE_MS = 1600;
export const AI_THINK_MS = 420;
