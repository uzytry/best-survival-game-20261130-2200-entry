// Embervale — shared tuning constants.
// One clear job: every number the rest of the game balances against lives here,
// so a tweak never means hunting through render or enemy code.
export const WORLD = { width: 2600, height: 1900, tile: 52 };

export const DAY_LENGTH = 150; // seconds per full day/night cycle
export const NIGHT_START = 0.62; // time-of-day fraction where dusk begins
export const NIGHT_END = 0.98; // fraction where dawn begins

export const PLAYER = {
  radius: 20,
  speed: 205,
  maxHealth: 100,
  maxHunger: 100,
  hungerPerSecond: 0.42, // ~4 minutes from full to empty
  starvePerSecond: 3.2, // health lost while hunger is 0
  regenPerSecond: 1.6, // health regained near a lit campfire
  axeRange: 84,
  axeArc: 1.15, // radians either side of aim
  axeCooldown: 0.42,
  axeDamage: 34,
  gatherHits: { tree: 3, rock: 3, bush: 1, fiber: 1 },
};

export const WOLF = {
  radius: 22,
  daySpeed: 78,
  chaseSpeed: 168,
  wanderSpeed: 46,
  sightRange: 300,
  attackRange: 46,
  biteDamage: 11,
  biteCooldown: 1.1,
  maxHealth: 100,
  meatDrop: 2, // raw meat dropped when slain
};

export const RECIPES = {
  campfire: { name: 'Campfire', key: '1', cost: { wood: 5, stone: 3 }, desc: 'Light + warmth. Wolves keep their distance.' },
  torch: { name: 'Torch', key: '2', cost: { wood: 2, fiber: 1 }, desc: 'Carried light. Widens your lantern glow.' },
  meal: { name: 'Cooked Meal', key: '3', cost: { berry: 3, meat: 1 }, desc: 'Cooked at a campfire. Restores 45 hunger.' },
};

export const ITEMS = {
  wood: { label: 'Wood', color: '#b07a3f' },
  stone: { label: 'Stone', color: '#9aa3ad' },
  fiber: { label: 'Fiber', color: '#7fae5a' },
  berry: { label: 'Berries', color: '#c94f6d' },
  meat: { label: 'Raw Meat', color: '#d98a7a' },
  meal: { label: 'Meal', color: '#e8b64c' },
  torch: { label: 'Torch', color: '#f2a541' },
};

export const START = {
  health: 100,
  hunger: 86,
  inventory: { wood: 0, stone: 0, fiber: 0, berry: 2, meat: 0, meal: 0, torch: 0 },
};

export const COLORS = {
  grassA: '#5d8a4a',
  grassB: '#58824a',
  dirt: '#8a6b48',
  water: '#3f7d9e',
  waterDeep: '#2f6a8c',
  treeTrunk: '#6e4a2f',
  treeLeaf: '#2f6b34',
  treeLeafLight: '#3f8546',
  rock: '#8d949c',
  rockDark: '#6e757d',
  berryBush: '#3a7d3f',
  fiberTuft: '#a8c66a',
  playerCoat: '#c96f2e',
  playerSkin: '#e8b98a',
  wolfFur: '#5a5f6b',
  wolfFurDark: '#434753',
  fireCore: '#ffd23f',
  fireMid: '#ff8c2f',
  fireEdge: '#e5481f',
};
