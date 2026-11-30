// Embervale — the ash wolves: spawn, wander, hunt, retreat.
// One clear job: everything a wolf does, from first howl to last bite.
import { WOLF, WORLD } from './config.js';
import { mulberry32, clamp, distance, angleTo, range } from './rng.js';

export function makeWolves(seed) {
  return { list: [], rng: mulberry32(seed ^ 0x9e3779b9), spawnTimer: 6, howlTimer: 0 };
}

export function spawnWolf(pack, x, y) {
  const wolf = {
    x, y,
    hp: WOLF.maxHealth,
    state: 'wander', // wander | chase | flee | dying
    face: 0,
    biteCooldown: 0,
    wanderAngle: range(pack.rng, 0, Math.PI * 2),
    wanderTimer: range(pack.rng, 1, 3),
    growl: 0,
    hitFlash: 0,
    deathTimer: 0,
    speedJitter: range(pack.rng, 0.9, 1.1),
  };
  pack.list.push(wolf);
  return wolf;
}

export function spawnNightPack(pack, player, day, world) {
  // One wolf per night plus one more every second night, at the forest edge.
  const count = 1 + Math.floor((day - 1) / 2);
  for (let i = 0; i < count; i++) {
    const angle = range(pack.rng, 0, Math.PI * 2);
    const dist = range(pack.rng, 620, 820);
    const x = clamp(player.x + Math.cos(angle) * dist, 70, WORLD.width - 70);
    const y = clamp(player.y + Math.sin(angle) * dist, 70, WORLD.height - 70);
    spawnWolf(pack, x, y);
  }
  pack.howlTimer = 0;
}

export function updateWolves(pack, dt, player, world, isNight) {
  const rng = pack.rng;
  pack.spawnTimer -= dt;
  pack.howlTimer -= dt;
  if (isNight && pack.spawnTimer <= 0 && pack.list.filter((w) => w.state !== 'dying').length < 2 + Math.floor(player.days / 2)) {
    spawnNightPack(pack, player, player.days, world);
    pack.spawnTimer = 26;
  }

  let biteEvent = null;
  for (const wolf of pack.list) {
    wolf.biteCooldown = Math.max(0, wolf.biteCooldown - dt);
    wolf.hitFlash = Math.max(0, wolf.hitFlash - dt);
    wolf.growl = Math.max(0, wolf.growl - dt);
    if (wolf.state === 'dying') {
      wolf.deathTimer -= dt;
      continue;
    }
    const dPlayer = distance(wolf.x, wolf.y, player.x, player.y);
    const nearFire = world.campfires.some((f) => distance(wolf.x, wolf.y, f.x, f.y) < 170);
    if (!isNight && wolf.state !== 'flee') {
      wolf.state = 'flee'; // dawn drives the pack back into the trees
    } else if (nearFire && dPlayer < 240) {
      wolf.state = 'wander';
      wolf.growl = 0.6;
    } else if (dPlayer < WOLF.sightRange && !player.dead) {
      wolf.state = 'chase';
    } else if (wolf.state === 'chase' && dPlayer > WOLF.sightRange * 1.6) {
      wolf.state = 'wander';
    }

    let speed = 0;
    let heading = wolf.face;
    if (wolf.state === 'chase') {
      heading = angleTo(wolf.x, wolf.y, player.x, player.y);
      speed = WOLF.chaseSpeed * wolf.speedJitter;
      if (dPlayer < WOLF.attackRange + 14 && wolf.biteCooldown <= 0 && !player.dead) {
        wolf.biteCooldown = WOLF.biteCooldown;
        wolf.growl = 0.8;
        biteEvent = { event: 'bite', wolf, damage: WOLF.biteDamage };
      }
    } else if (wolf.state === 'flee') {
      heading = angleTo(player.x, player.y, wolf.x, wolf.y);
      speed = WOLF.daySpeed * 1.4;
    } else {
      wolf.wanderTimer -= dt;
      if (wolf.wanderTimer <= 0) {
        wolf.wanderAngle = range(rng, 0, Math.PI * 2);
        wolf.wanderTimer = range(rng, 1.5, 4);
      }
      heading = wolf.wanderAngle;
      speed = WOLF.wanderSpeed;
    }
    wolf.face = heading;
    wolf.x = clamp(wolf.x + Math.cos(heading) * speed * dt, 40, WORLD.width - 40);
    wolf.y = clamp(wolf.y + Math.sin(heading) * speed * dt, 40, WORLD.height - 40);
  }
  // Sweep out wolves that fled far away or finished dying.
  pack.list = pack.list.filter((w) => {
    if (w.state === 'dying' && w.deathTimer <= 0) return false;
    if (w.state === 'flee' && distance(w.x, w.y, player.x, player.y) > 1100) return false;
    return true;
  });
  return biteEvent;
}

export function damageWolf(pack, wolf, amount, player) {
  wolf.hp -= amount;
  wolf.hitFlash = 0.25;
  wolf.state = 'chase'; // a hurt wolf gets angry, not scared
  if (wolf.hp <= 0) {
    wolf.state = 'dying';
    wolf.deathTimer = 0.9;
    player.wolvesDrivenOff += 1;
    return { event: 'slain', wolf, meat: WOLF.meatDrop };
  }
  return null;
}

export function wolvesNearPlayer(pack, player, rangePx) {
  return pack.list.filter((w) => w.state !== 'dying' && distance(w.x, w.y, player.x, player.y) < rangePx);
}
