// Embervale — the survivor: movement, hunger, health, inventory, crafting.
// One clear job: everything about the player character's state and actions.
import { PLAYER, RECIPES, ITEMS, START, WOLF } from './config.js';
import { clamp, distance } from './rng.js';

export function makePlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    face: 0, // aim angle in radians
    moving: false,
    health: START.health,
    hunger: START.hunger,
    inventory: { ...START.inventory },
    axeCooldown: 0,
    swing: 0, // swing animation timer, 0 = idle
    swingAngle: 0,
    hurtFlash: 0,
    eatFlash: 0,
    days: 1,
    gathered: 0,
    wolvesDrivenOff: 0,
    dead: false,
  };
}

export function movePlayer(player, input, dt, world, blockers) {
  if (player.dead) return;
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(dx, dy);
  if (len > 0) { dx /= len; dy /= len; }
  const speed = PLAYER.speed * (player.hunger <= 0 ? 0.75 : 1);
  player.vx = dx * speed;
  player.vy = dy * speed;
  player.x = clamp(player.x + player.vx * dt, 40, 2560);
  player.y = clamp(player.y + player.vy * dt, 40, 1860);
  player.moving = len > 0;
  // Soft push-out from solid trunks, boulders and the pond's edge.
  for (const solid of blockers) {
    const d = distance(player.x, player.y, solid.x, solid.y);
    const min = PLAYER.radius + solid.r;
    if (d > 0 && d < min) {
      const push = (min - d) / d;
      player.x += (player.x - solid.x) * push;
      player.y += (player.y - solid.y) * push;
    }
  }
  if (world && world.pond) {
    const px = (player.x - world.pond.x) / world.pond.rx;
    const py = (player.y - world.pond.y) / world.pond.ry;
    if (px * px + py * py < 0.92) {
      const a = Math.atan2(py, px);
      player.x = world.pond.x + Math.cos(a) * world.pond.rx * 0.96;
      player.y = world.pond.y + Math.sin(a) * world.pond.ry * 0.96;
    }
  }
}

export function tickNeeds(player, dt, nearFire) {
  if (player.dead) return;
  player.hunger = clamp(player.hunger - PLAYER.hungerPerSecond * dt, 0, PLAYER.maxHunger);
  if (player.hunger <= 0) {
    player.health = clamp(player.health - PLAYER.starvePerSecond * dt, 0, PLAYER.maxHealth);
  } else if (nearFire && player.health < PLAYER.maxHealth) {
    player.health = clamp(player.health + PLAYER.regenPerSecond * dt, 0, PLAYER.maxHealth);
  }
  if (player.health <= 0) player.dead = true;
  player.axeCooldown = Math.max(0, player.axeCooldown - dt);
  player.swing = Math.max(0, player.swing - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);
  player.eatFlash = Math.max(0, player.eatFlash - dt);
}

export function addItem(player, key, amount) {
  player.inventory[key] = (player.inventory[key] || 0) + amount;
}

export function canAfford(player, cost) {
  return Object.entries(cost).every(([key, n]) => (player.inventory[key] || 0) >= n);
}

export function craft(player, recipeKey, nearFire) {
  const recipe = RECIPES[recipeKey];
  if (!recipe) return { ok: false, why: 'Unknown recipe.' };
  if (recipeKey === 'meal' && !nearFire) {
    return { ok: false, why: 'Cook a meal at a campfire.' };
  }
  if (!canAfford(player, recipe.cost)) {
    const missing = Object.entries(recipe.cost)
      .filter(([key, n]) => (player.inventory[key] || 0) < n)
      .map(([key]) => ITEMS[key].label).join(', ');
    return { ok: false, why: `Need more ${missing}.` };
  }
  for (const [key, n] of Object.entries(recipe.cost)) player.inventory[key] -= n;
  if (recipeKey === 'meal') {
    addItem(player, 'meal', 1);
    return { ok: true, made: 'meal', text: 'Cooked Meal crafted!' };
  }
  if (recipeKey === 'torch') {
    addItem(player, 'torch', 1);
    return { ok: true, made: 'torch', text: 'Torch crafted! Your light reaches further.' };
  }
  return { ok: true, made: 'campfire', text: 'Campfire built! Its light holds the night back.' };
}

export function eat(player, key) {
  if (key === 'berry' && player.inventory.berry > 0) {
    player.inventory.berry -= 1;
    player.hunger = clamp(player.hunger + 14, 0, PLAYER.maxHunger);
    player.eatFlash = 0.5;
    return { ok: true, text: 'Ate berries. +14 hunger.' };
  }
  if (key === 'meal' && player.inventory.meal > 0) {
    player.inventory.meal -= 1;
    player.hunger = clamp(player.hunger + 45, 0, PLAYER.maxHunger);
    player.health = clamp(player.health + 8, 0, PLAYER.maxHealth);
    player.eatFlash = 0.5;
    return { ok: true, text: 'Ate a hot meal. +45 hunger, +8 health.' };
  }
  if (key === 'meat' && player.inventory.meat > 0) {
    player.inventory.meat -= 1;
    player.hunger = clamp(player.hunger + 8, 0, PLAYER.maxHunger);
    player.eatFlash = 0.5;
    return { ok: true, text: 'Ate raw meat. +8 hunger. Cook it next time.' };
  }
  return { ok: false, why: 'Nothing to eat.' };
}

export function hurtPlayer(player, amount) {
  if (player.dead) return;
  player.health = clamp(player.health - amount, 0, PLAYER.maxHealth);
  player.hurtFlash = 0.45;
  if (player.health <= 0) player.dead = true;
}

export function wolfIsScared(wolf, world) {
  // A lit campfire within 170px keeps a wolf from closing in.
  return world.campfires.some((f) => distance(wolf.x, wolf.y, f.x, f.y) < 170);
}
export { WOLF };
