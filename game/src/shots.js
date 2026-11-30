// Embervale — screenshot staging for the entry's own screenshots.
// One clear job: given ?shot=<name>&seed=<n>, arrange a real, playable game
// state (real world, real HUD, real entities) and freeze its motion so a
// headless render captures the same frame every time. Nothing here is a
// mock: the staged state flows through the same update/draw code as play.
import { makeWorld, nearestCampfire } from './world.js';
import { makePlayer, addItem } from './player.js';
import { spawnWolf } from './enemies.js';
import { WORLD } from './config.js';
import { clamp } from './rng.js';

export const SHOTS = {
  cover: {
    time: 0.58, // golden dusk: day and night in one frame
    player: { x: 0, y: 0, health: 82, hunger: 64 },
    inv: { wood: 12, stone: 8, fiber: 5, berry: 6, meat: 2, meal: 1, torch: 1 },
    campfireAtPlayer: 130,
    wolves: 2,
    wolfDist: 260,
    toast: '+1 Wood — the axe bites true',
    gatherTarget: 'tree',
  },
  gather: {
    time: 0.3, // bright morning
    player: { x: 0, y: 0, health: 96, hunger: 78 },
    inv: { wood: 4, stone: 2, fiber: 3, berry: 5, meat: 0, meal: 0, torch: 0 },
    campfireAtPlayer: 0,
    wolves: 0,
    toast: '+1 Wood',
    gatherTarget: 'tree',
    swing: true,
  },
  night: {
    time: 0.85, // deep night
    player: { x: 0, y: 0, health: 64, hunger: 41 },
    inv: { wood: 9, stone: 6, fiber: 2, berry: 3, meat: 2, meal: 1, torch: 1 },
    campfireAtPlayer: 90,
    wolves: 3,
    wolfDist: 210,
    toast: 'Night falls — the pack is hunting',
  },
  build: {
    time: 0.45, // afternoon light
    player: { x: 0, y: 0, health: 91, hunger: 70 },
    inv: { wood: 11, stone: 7, fiber: 4, berry: 4, meat: 1, meal: 0, torch: 0 },
    campfireAtPlayer: 110,
    wolves: 0,
    toast: 'Campfire built! Its light holds the night back.',
    showCraft: true,
  },
};

export function applyShot(game, name) {
  const shot = SHOTS[name];
  if (!shot) return false;
  const { world, player, wolves } = game;
  game.time = shot.time;
  game.frozen = true; // entities hold their staged pose; fire and water still animate
  game.started = true; // skip the title screen for the shot
  game.showCraft = !!shot.showCraft;

  // Place the player at the clearing, facing the nearest tree.
  player.x = world.clearing.x;
  player.y = world.clearing.y + 30;
  player.health = shot.player.health;
  player.hunger = shot.player.hunger;
  player.inventory = { ...shot.inv };
  player.days = name === 'night' ? 2 : 1;
  player.gathered = shot.inv.wood + shot.inv.stone + shot.inv.fiber + shot.inv.berry;
  player.wolvesDrivenOff = name === 'night' ? 1 : 0;
  player.dead = false;

  // A campfire beside the player, so "something built" is on screen.
  if (shot.campfireAtPlayer > 0) {
    world.campfires.push({ x: player.x + shot.campfireAtPlayer, y: player.y - 40 });
  }
  // Wolves closing in, so the threat is on screen.
  for (let i = 0; i < shot.wolves; i++) {
    const angle = -0.6 + i * 0.9;
    const wolf = spawnWolf(wolves, player.x + Math.cos(angle) * shot.wolfDist, player.y + Math.sin(angle) * shot.wolfDist);
    wolf.state = 'chase';
    wolf.face = Math.atan2(player.y - wolf.y, player.x - wolf.x);
  }
  // Stage a gather: the player mid-swing at a tree with a fresh hit mark.
  if (shot.gatherTarget === 'tree') {
    const tree = world.trees.reduce((best, t) => {
      const d = Math.hypot(t.x - player.x, t.y - player.y);
      return !best || d < best.d ? { t, d } : best;
    }, null);
    if (tree) {
      tree.t.x = player.x + 70;
      tree.t.y = player.y - 24;
      tree.t.hits = 2;
      player.face = Math.atan2(tree.t.y - player.y, tree.t.x - player.x);
      player.swing = shot.swing ? 0.3 : 0.2;
    }
  }
  if (shot.toast) game.toasts.push(shot.toast, 'good');
  game.floaters.push({ text: '+1 Wood', x: player.x + 60, y: player.y - 60, life: 1, color: '#ffd23f' });
  // Centre the camera on the player: a frozen shot never runs the follow code.
  game.camera.x = clamp(player.x - window.innerWidth / 2, 0, Math.max(0, WORLD.width - window.innerWidth));
  game.camera.y = clamp(player.y - window.innerHeight / 2, 0, Math.max(0, WORLD.height - window.innerHeight));
  return true;
}

export function shotSeed(params) {
  const raw = Number.parseInt(params.get('seed') || '7', 10);
  return Number.isFinite(raw) ? raw : 7;
}
