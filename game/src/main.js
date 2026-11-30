// Embervale — entry point: boot the canvas, run the loop, wire input to systems.
// One clear job: own the frame. Everything else lives in its own module.
import { WORLD, DAY_LENGTH, NIGHT_START, NIGHT_END, PLAYER } from './config.js';
import { makeWorld, nearestGatherable, removeGatherable, nearestCampfire, inPond } from './world.js';
import { makePlayer, movePlayer, tickNeeds, addItem, craft, eat, hurtPlayer } from './player.js';
import { makeWolves, updateWolves, damageWolf, spawnNightPack } from './enemies.js';
import { makeToasts } from './items.js';
import { makeInput, consumePress, endFrame } from './input.js';
import { makeAudio } from './audio.js';
import { drawWorld, drawHud, drawTitle, drawGameOver, makeCamera } from './render.js';
import { applyShot, shotSeed } from './shots.js';
import { clamp, distance } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);

function resize() {
  canvas.width = Math.floor(window.innerWidth);
  canvas.height = Math.floor(window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

const seed = shotSeed(params);
const world = makeWorld(seed);
const player = makePlayer(world.clearing.x, world.clearing.y + 30);
const wolves = makeWolves(seed + 101);
const input = makeInput(canvas);
const audio = makeAudio();
const camera = makeCamera();

const game = {
  world, player, wolves, camera,
  time: 0.32, // mid-morning at the start
  started: false,
  frozen: false,
  showCraft: false,
  toasts: makeToasts(),
  floaters: [],
  lastHowlDay: 0,
  nightAnnounced: false,
  axeHitMarks: [],
};

const shotName = params.get('shot');
if (shotName) applyShot(game, shotName);

function isNight() {
  return game.time >= NIGHT_START && game.time < NIGHT_END;
}

function solidBlockers() {
  const list = [];
  for (const t of world.trees) list.push({ x: t.x, y: t.y, r: 12 });
  for (const r of world.rocks) list.push({ x: r.x, y: r.y, r: 22 * r.size });
  return list;
}

function tryAxeSwing() {
  if (player.axeCooldown > 0 || player.dead) return;
  player.axeCooldown = PLAYER.axeCooldown;
  player.swing = PLAYER.axeCooldown;
  player.swingAngle = player.face;
  audio.chop();
  const reach = PLAYER.axeRange;
  const arc = PLAYER.axeArc;
  const inArc = (x, y) => {
    const d = distance(player.x, player.y, x, y);
    if (d > reach + 24) return false;
    const a = Math.atan2(y - player.y, x - player.x);
    let diff = Math.abs(a - player.face);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    return diff < arc;
  };
  // Wolves first: defence beats gathering.
  for (const wolf of wolves.list) {
    if (wolf.state === 'dying') continue;
    if (inArc(wolf.x, wolf.y)) {
      const result = damageWolf(wolves, wolf, PLAYER.axeDamage, player);
      game.floaters.push({ text: `-${PLAYER.axeDamage}`, x: wolf.x, y: wolf.y - 30, life: 0.9, color: '#ff8a7a' });
      if (result && result.event === 'slain') {
        addItem(player, 'meat', result.meat);
        game.toasts.push(`Wolf driven off! +${result.meat} Raw Meat`, 'good');
        audio.howl();
      }
      return;
    }
  }
  // Then the nearest gatherable in the swing arc.
  const target = nearestGatherable(world, player.x, player.y, reach + 30);
  if (target && inArc(target.node.x, target.node.y)) {
    target.node.hits += 1;
    game.axeHitMarks.push({ x: target.node.x, y: target.node.y - 20, life: 0.4 });
    if (target.node.hits >= target.node.needed) {
      const yields = { tree: ['wood', 3], rock: ['stone', 3], bush: ['berry', target.node.berries], fiber: ['fiber', 2] };
      const [item, amount] = yields[target.kind];
      addItem(player, item, amount);
      player.gathered += amount;
      game.toasts.push(`+${amount} ${item === 'wood' ? 'Wood' : item === 'stone' ? 'Stone' : item === 'berry' ? 'Berries' : 'Fiber'}`, 'good');
      game.floaters.push({ text: `+${amount}`, x: target.node.x, y: target.node.y - 40, life: 1, color: '#ffd23f' });
      audio.pickup();
      removeGatherable(world, target);
    }
  }
}

function tryCraft(key) {
  const fire = nearestCampfire(world, player.x, player.y, 220);
  const result = craft(player, key, !!fire);
  if (!result.ok) {
    game.toasts.push(result.why, 'bad');
    audio.denied();
    return;
  }
  audio.craft();
  if (result.made === 'campfire') {
    const a = player.face;
    world.campfires.push({ x: player.x + Math.cos(a) * 64, y: player.y + Math.sin(a) * 64 });
    audio.fire();
  }
  game.toasts.push(result.text, 'good');
}

function update(dt) {
  if (game.frozen) {
    game.toasts.tick(dt);
    for (const f of game.floaters) f.life -= dt;
    game.floaters = game.floaters.filter((f) => f.life > 0);
    return;
  }
  if (!game.started) return;
  if (player.dead) {
    if (consumePress(input, 'KeyR')) restart();
    return;
  }
  // Day clock.
  const prevTime = game.time;
  game.time = (game.time + dt / DAY_LENGTH) % 1;
  if (prevTime < 1 && game.time < prevTime) {
    player.days += 1;
    game.toasts.push(`Day ${player.days} — you survived the night.`, 'good');
    audio.dawn();
  }
  if (isNight() && !game.nightAnnounced) {
    game.nightAnnounced = true;
    game.toasts.push('Night falls — the pack is hunting.', 'bad');
    audio.howl();
    spawnNightPack(wolves, player, player.days, world);
  }
  if (!isNight()) game.nightAnnounced = false;

  // Aim follows the mouse.
  const wx = input.mouseX + camera.x;
  const wy = input.mouseY + camera.y;
  player.face = Math.atan2(wy - player.y, wx - player.x);

  movePlayer(player, input, dt, world, solidBlockers());
  const fire = nearestCampfire(world, player.x, player.y, 190);
  tickNeeds(player, dt, !!fire);

  if (input.clicked || consumePress(input, 'Space')) tryAxeSwing();
  if (consumePress(input, 'KeyE')) tryAxeSwing();
  if (consumePress(input, 'KeyC')) game.showCraft = !game.showCraft;
  if (consumePress(input, 'Digit1')) tryCraft('campfire');
  if (consumePress(input, 'Digit2')) tryCraft('torch');
  if (consumePress(input, 'Digit3')) tryCraft('meal');
  if (consumePress(input, 'KeyQ')) {
    const eaten = player.inventory.meal > 0 ? eat(player, 'meal')
      : player.inventory.berry > 0 ? eat(player, 'berry')
      : eat(player, 'meat');
    if (eaten.ok) { game.toasts.push(eaten.text, 'good'); audio.eat(); }
    else { game.toasts.push(eaten.why, 'bad'); audio.denied(); }
  }
  if (consumePress(input, 'KeyR')) restart();

  const bite = updateWolves(wolves, dt, player, world, isNight());
  if (bite) {
    hurtPlayer(player, bite.damage);
    camera.shake = 7;
    audio.hurt();
    game.toasts.push(`Bitten! -${bite.damage} health`, 'bad');
    if (player.dead) game.toasts.push('The vale claims you.', 'bad');
  }
  game.toasts.tick(dt);
  for (const f of game.floaters) f.life -= dt;
  game.floaters = game.floaters.filter((f) => f.life > 0);
  for (const m of game.axeHitMarks) m.life -= dt;
  game.axeHitMarks = game.axeHitMarks.filter((m) => m.life > 0);

  // Camera follows the player, clamped to the world.
  const tx = clamp(player.x - canvas.width / 2, 0, WORLD.width - canvas.width);
  const ty = clamp(player.y - canvas.height / 2, 0, WORLD.height - canvas.height);
  camera.x = tx + (camera.shake > 0 ? (Math.random() - 0.5) * camera.shake : 0);
  camera.y = ty + (camera.shake > 0 ? (Math.random() - 0.5) * camera.shake : 0);
  camera.shake = Math.max(0, camera.shake - dt * 22);

  status.textContent = `Day ${player.days}, health ${Math.ceil(player.health)}, hunger ${Math.ceil(player.hunger)}.`;
}

function restart() {
  const fresh = makeWorld(seed + player.days);
  world.trees = fresh.trees; world.rocks = fresh.rocks; world.bushes = fresh.bushes;
  world.fibers = fresh.fibers; world.flowers = fresh.flowers;
  world.campfires = []; world.stumps = [];
  wolves.list = [];
  Object.assign(player, makePlayer(world.clearing.x, world.clearing.y + 30));
  game.time = 0.32;
  game.showCraft = false;
  game.toasts.push('A new dawn in the vale. Gather before dark.', 'good');
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.started && !shotName) {
    if (input.clicked) {
      game.started = true;
      audio.unlock();
      game.toasts.push('Gather wood, stone and berries — build a campfire before dark.', 'good');
    }
  }
  update(dt);
  const sky = drawWorld(ctx, game, now);
  drawHud(ctx, game, now);
  if (!game.started && !shotName) drawTitle(ctx, game);
  if (player.dead) drawGameOver(ctx, game);
  endFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
