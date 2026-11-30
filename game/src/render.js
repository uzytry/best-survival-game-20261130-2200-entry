// Embervale — everything the eye sees, drawn on one canvas.
// One clear job: world, creatures, firelight, day/night, and the HUD.
import { WORLD, COLORS, ITEMS } from './config.js';
import { clamp, lerp } from './rng.js';
import { hotbarEntries, recipeList } from './items.js';

// One offscreen canvas for the night-darkness layer (see drawWorld).
const lightCanvas = document.createElement('canvas');

export function makeCamera() {
  return { x: 0, y: 0, shake: 0 };
}

function skyColors(time) {
  // time 0..1 across the day. Returns [top, horizon, darkness 0..1].
  if (time < 0.5) return ['#7ec0ee', '#cfeef7', 0];
  if (time < 0.62) { // golden dusk
    const t = (time - 0.5) / 0.12;
    return [mixColor('#7ec0ee', '#e88a4a', t), mixColor('#cfeef7', '#f7c489', t), lerp(0, 0.22, t)];
  }
  if (time < 0.98) { // night
    const t = (time - 0.62) / 0.36;
    const dark = lerp(0.22, 0.78, Math.min(1, t * 1.4));
    return [mixColor('#e88a4a', '#0b1026', Math.min(1, t * 1.6)), mixColor('#f7c489', '#1c2440', Math.min(1, t * 1.6)), dark];
  }
  const t = (time - 0.98) / 0.02; // dawn flash
  return [mixColor('#0b1026', '#7ec0ee', t), mixColor('#1c2440', '#cfeef7', t), lerp(0.78, 0, t)];
}

function mixColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(t, 0, 1))).toString(16).padStart(2, '0')).join('');
}

function drawTree(ctx, tree, now) {
  const sway = Math.sin(now / 900 + tree.sway) * 2.5;
  ctx.save();
  ctx.translate(tree.x + sway, tree.y);
  ctx.fillStyle = COLORS.treeTrunk;
  ctx.fillRect(-5 * tree.size, -26 * tree.size, 10 * tree.size, 26 * tree.size);
  ctx.fillStyle = COLORS.treeLeaf;
  ctx.beginPath();
  ctx.arc(-10 * tree.size, -34 * tree.size, 20 * tree.size, 0, Math.PI * 2);
  ctx.arc(10 * tree.size, -34 * tree.size, 20 * tree.size, 0, Math.PI * 2);
  ctx.arc(0, -50 * tree.size, 22 * tree.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.treeLeafLight;
  ctx.beginPath();
  ctx.arc(-6 * tree.size, -44 * tree.size, 12 * tree.size, 0, Math.PI * 2);
  ctx.arc(8 * tree.size, -38 * tree.size, 10 * tree.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.fillStyle = COLORS.rockDark;
  ctx.beginPath();
  ctx.ellipse(0, 4 * rock.size, 26 * rock.size, 14 * rock.size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.rock;
  ctx.beginPath();
  ctx.ellipse(-3 * rock.size, 0, 22 * rock.size, 15 * rock.size, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b9bfc7';
  ctx.beginPath();
  ctx.ellipse(-8 * rock.size, -5 * rock.size, 8 * rock.size, 5 * rock.size, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBush(ctx, bush, now) {
  ctx.save();
  ctx.translate(bush.x, bush.y);
  ctx.fillStyle = COLORS.berryBush;
  ctx.beginPath();
  ctx.arc(-12 * bush.size, 0, 14 * bush.size, 0, Math.PI * 2);
  ctx.arc(12 * bush.size, 0, 14 * bush.size, 0, Math.PI * 2);
  ctx.arc(0, -10 * bush.size, 15 * bush.size, 0, Math.PI * 2);
  ctx.fill();
  const twinkle = 0.7 + 0.3 * Math.sin(now / 500 + bush.x);
  ctx.fillStyle = `rgba(201,79,109,${twinkle})`;
  for (let i = 0; i < bush.berries; i++) {
    const a = (i / Math.max(1, bush.berries)) * Math.PI * 2 + bush.x;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 12 * bush.size, -4 * bush.size + Math.sin(a) * 7 * bush.size, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFiber(ctx, fiber, now) {
  const sway = Math.sin(now / 700 + fiber.x) * 3;
  ctx.save();
  ctx.translate(fiber.x, fiber.y);
  ctx.strokeStyle = COLORS.fiberTuft;
  ctx.lineWidth = 2.5;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 5 * fiber.size, 0);
    ctx.quadraticCurveTo(i * 6 * fiber.size + sway, -14 * fiber.size, i * 8 * fiber.size + sway * 1.4, -20 * fiber.size);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCampfire(ctx, fire, now) {
  ctx.save();
  ctx.translate(fire.x, fire.y);
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.ellipse(0, 6, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a3826';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-16, 8); ctx.lineTo(16, 2); ctx.moveTo(16, 8); ctx.lineTo(-16, 2); ctx.stroke();
  const flick = Math.sin(now / 90 + fire.x) * 0.5 + Math.sin(now / 47) * 0.5;
  const h = 30 + flick * 5;
  ctx.fillStyle = COLORS.fireEdge;
  ctx.beginPath();
  ctx.moveTo(-13, 4); ctx.quadraticCurveTo(-10, -h * 0.7, 0, -h); ctx.quadraticCurveTo(10, -h * 0.7, 13, 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = COLORS.fireMid;
  ctx.beginPath();
  ctx.moveTo(-9, 4); ctx.quadraticCurveTo(-7, -h * 0.5, 0, -h * 0.72); ctx.quadraticCurveTo(7, -h * 0.5, 9, 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = COLORS.fireCore;
  ctx.beginPath();
  ctx.ellipse(0, -2, 5, 8 + flick * 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Smoke curls.
  ctx.fillStyle = 'rgba(200,200,200,0.35)';
  const sy = ((now / 1400 + fire.x) % 1);
  ctx.beginPath();
  ctx.arc(Math.sin(now / 600 + fire.x) * 8, -34 - sy * 40, 5 + sy * 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWolf(ctx, wolf, now) {
  ctx.save();
  ctx.translate(wolf.x, wolf.y);
  const dying = wolf.state === 'dying';
  const alpha = dying ? clamp(wolf.deathTimer, 0, 1) : 1;
  ctx.globalAlpha = alpha;
  ctx.rotate(wolf.face);
  ctx.fillStyle = wolf.hitFlash > 0 ? '#c9ced6' : COLORS.wolfFur;
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = wolf.hitFlash > 0 ? '#c9ced6' : COLORS.wolfFurDark;
  ctx.beginPath();
  ctx.moveTo(20, -8); ctx.lineTo(32, -16); ctx.lineTo(30, -2); ctx.closePath();
  ctx.moveTo(20, 8); ctx.lineTo(32, 16); ctx.lineTo(30, 2); ctx.closePath();
  ctx.fill();
  // Snout + nose.
  ctx.fillStyle = COLORS.wolfFurDark;
  ctx.beginPath(); ctx.ellipse(28, 0, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d1f26';
  ctx.beginPath(); ctx.arc(35, 0, 3, 0, Math.PI * 2); ctx.fill();
  // Tail.
  ctx.strokeStyle = COLORS.wolfFurDark;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-24, 0); ctx.quadraticCurveTo(-34, -6 + Math.sin(now / 200) * 4, -38, -10); ctx.stroke();
  // Legs: small paws under the body, stepping with the run cycle.
  ctx.fillStyle = COLORS.wolfFurDark;
  const step = Math.sin(now / 120 + wolf.x) * 3;
  for (const [lx, ly] of [[12, -9], [12, 9], [-12, -9], [-12, 9]]) {
    ctx.beginPath();
    ctx.ellipse(lx + (ly < 0 ? step : -step), ly + 8, 4, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eyes: ember-red at night, pale by day.
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath(); ctx.arc(16, -5, 2.6, 0, Math.PI * 2); ctx.arc(16, 5, 2.6, 0, Math.PI * 2); ctx.fill();
  if (wolf.growl > 0) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('!', 26, -22);
  }
  ctx.restore();
}

function drawPlayer(ctx, player, now) {
  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.hurtFlash > 0) ctx.globalAlpha = 0.55 + 0.45 * Math.sin(now / 40);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 16, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
  const bob = player.moving ? Math.sin(now / 130) * 2 : 0;
  ctx.translate(0, bob);
  ctx.rotate(player.face);
  // Axe arm + axe (swings when player.swing > 0).
  const swing = player.swing > 0 ? Math.sin((1 - player.swing / 0.42) * Math.PI) * 1.1 : 0;
  ctx.save();
  ctx.rotate(-0.5 - swing);
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(10, 12); ctx.lineTo(34, 22); ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath(); ctx.moveTo(34, 22); ctx.lineTo(44, 14); ctx.lineTo(44, 30); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Body: hooded coat.
  ctx.fillStyle = COLORS.playerCoat;
  ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a4a1d';
  ctx.beginPath(); ctx.arc(-2, 0, 13, 0, Math.PI * 2); ctx.fill();
  // Hood + face.
  ctx.fillStyle = COLORS.playerCoat;
  ctx.beginPath(); ctx.arc(8, 0, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.playerSkin;
  ctx.beginPath(); ctx.arc(13, 0, 6.5, 0, Math.PI * 2); ctx.fill();
  // Lantern glow dot on the belt.
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(-6, 12, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFloatingTexts(ctx, texts, camera) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px sans-serif';
  for (const t of texts) {
    ctx.globalAlpha = clamp(t.life, 0, 1);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x - camera.x, t.y - camera.y - (1 - t.life) * 30);
  }
  ctx.restore();
}

export function drawWorld(ctx, game, now) {
  const { world, player, wolves, camera, time } = game;
  const [skyTop, skyHorizon, darkness] = skyColors(time);
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  // Ground: two-tone grass checker with a dirt clearing and the pond.
  ctx.fillStyle = COLORS.grassA;
  ctx.fillRect(0, 0, w, h);
  const tile = WORLD.tile;
  const x0 = Math.max(0, Math.floor(camera.x / tile) - 1);
  const y0 = Math.max(0, Math.floor(camera.y / tile) - 1);
  const x1 = Math.min(Math.ceil((camera.x + w) / tile) + 1, Math.ceil(WORLD.width / tile));
  const y1 = Math.min(Math.ceil((camera.y + h) / tile) + 1, Math.ceil(WORLD.height / tile));
  for (let ty = y0; ty < y1; ty++) {
    for (let tx = x0; tx < x1; tx++) {
      if ((tx + ty) % 2 === 0) {
        ctx.fillStyle = COLORS.grassB;
        ctx.fillRect(tx * tile - camera.x, ty * tile - camera.y, tile, tile);
      }
    }
  }
  // Dirt clearing at spawn: a soft-edged worn patch, not a flat disc.
  const cg = ctx.createRadialGradient(
    world.clearing.x - camera.x, world.clearing.y - camera.y, 20,
    world.clearing.x - camera.x, world.clearing.y - camera.y, world.clearing.r,
  );
  cg.addColorStop(0, COLORS.dirt);
  cg.addColorStop(0.75, COLORS.dirt);
  cg.addColorStop(1, 'rgba(138,107,72,0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(world.clearing.x - camera.x, world.clearing.y - camera.y, world.clearing.r, 0, Math.PI * 2);
  ctx.fill();
  // Pond.
  ctx.fillStyle = COLORS.waterDeep;
  ctx.beginPath();
  ctx.ellipse(world.pond.x - camera.x, world.pond.y - camera.y, world.pond.rx, world.pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.water;
  ctx.beginPath();
  ctx.ellipse(world.pond.x - camera.x, world.pond.y - camera.y, world.pond.rx - 16, world.pond.ry - 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const ry = Math.sin(now / 900 + i * 2.1) * 6;
    ctx.beginPath();
    ctx.ellipse(world.pond.x - camera.x + (i - 1) * 70, world.pond.y - camera.y + (i - 1) * 30 + ry, 34, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Flowers.
  for (const f of world.flowers) {
    if (f.x < camera.x - 20 || f.x > camera.x + w + 20 || f.y < camera.y - 20 || f.y > camera.y + h + 20) continue;
    ctx.fillStyle = ['#e86a8a', '#f2d54b', '#ffffff', '#c99df2'][f.hue];
    ctx.beginPath();
    ctx.arc(f.x - camera.x, f.y - camera.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stumps where trees fell.
  for (const s of world.stumps) {
    ctx.fillStyle = '#8a6a45';
    ctx.beginPath(); ctx.ellipse(s.x - camera.x, s.y - camera.y, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9a06a';
    ctx.beginPath(); ctx.ellipse(s.x - camera.x, s.y - camera.y, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Gatherables, sorted with the player and wolves by y for depth.
  const drawables = [];
  for (const t of world.trees) drawables.push({ y: t.y, draw: () => drawTree(ctx, t, now) });
  for (const r of world.rocks) drawables.push({ y: r.y, draw: () => drawRock(ctx, r) });
  for (const b of world.bushes) drawables.push({ y: b.y, draw: () => drawBush(ctx, b, now) });
  for (const f of world.fibers) drawables.push({ y: f.y, draw: () => drawFiber(ctx, f, now) });
  for (const f of world.campfires) drawables.push({ y: f.y, draw: () => drawCampfire(ctx, f, now) });
  for (const wolf of wolves.list) drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, now) });
  drawables.push({ y: player.y, draw: () => drawPlayer(ctx, player, now) });
  drawables.sort((a, b) => a.y - b.y);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  for (const d of drawables) d.draw();
  ctx.restore();

  // Floating pickup text.
  drawFloatingTexts(ctx, game.floaters, camera);

  // Day/night overlay + light pools. The darkness lives on an offscreen
  // canvas so the pools punch holes in the dark only, never in the world.
  if (darkness > 0.02) {
    if (lightCanvas.width !== w || lightCanvas.height !== h) {
      lightCanvas.width = w;
      lightCanvas.height = h;
    }
    const lctx = lightCanvas.getContext('2d');
    lctx.clearRect(0, 0, w, h);
    lctx.fillStyle = `rgba(8,10,32,${darkness})`;
    lctx.fillRect(0, 0, w, h);
    lctx.globalCompositeOperation = 'destination-out';
    const glow = (x, y, r) => {
      const g = lctx.createRadialGradient(x, y, 10, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath(); lctx.arc(x, y, r, 0, Math.PI * 2); lctx.fill();
    };
    const px = player.x - camera.x;
    const py = player.y - camera.y;
    const torchBonus = (player.inventory.torch || 0) > 0 ? 90 : 0;
    glow(px, py, 190 + torchBonus);
    for (const f of world.campfires) glow(f.x - camera.x, f.y - camera.y, 260);
    lctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCanvas, 0, 0);
    // Warm tint over the lit pools.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const warm = (x, y, r, a) => {
      const g = ctx.createRadialGradient(x, y, 10, x, y, r);
      g.addColorStop(0, `rgba(255,170,60,${a})`);
      g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    };
    warm(px, py, 170 + torchBonus, 0.10);
    for (const f of world.campfires) warm(f.x - camera.x, f.y - camera.y, 240, 0.16);
    ctx.restore();
  }

  // Sun / moon in the sky strip.
  drawSkyBody(ctx, time, w);

  // Off-screen wolf warnings: red pips at the screen edge.
  for (const wolf of wolves.list) {
    if (wolf.state === 'dying') continue;
    const sx = wolf.x - camera.x;
    const sy = wolf.y - camera.y;
    if (sx > -20 && sx < w + 20 && sy > -20 && sy < h + 20) continue;
    const cx = clamp(sx, 30, w - 30);
    const cy = clamp(sy, 70, h - 30);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.atan2(sy - cy, sx - cx));
    ctx.fillStyle = '#ff4b33';
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  return { skyTop, skyHorizon, darkness };
}

function drawSkyBody(ctx, time, w) {
  const dayFrac = time;
  let x, y, r, color, glow;
  if (dayFrac < 0.62) {
    // Sun arcs across the top.
    const t = dayFrac / 0.62;
    x = 80 + t * (w - 160);
    y = 66 - Math.sin(t * Math.PI) * 34;
    r = 20;
    color = '#ffd23f';
    glow = 'rgba(255,210,63,0.35)';
  } else {
    const t = (dayFrac - 0.62) / 0.38;
    x = 80 + t * (w - 160);
    y = 58 - Math.sin(t * Math.PI) * 26;
    r = 16;
    color = '#e8ecf7';
    glow = 'rgba(200,210,240,0.3)';
  }
  ctx.save();
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r + 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  if (dayFrac >= 0.62) {
    ctx.fillStyle = 'rgba(160,170,200,0.7)';
    ctx.beginPath(); ctx.arc(x - 5, y - 3, 3.5, 0, Math.PI * 2); ctx.arc(x + 6, y + 5, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawHud(ctx, game, now) {
  const { player, time } = game;
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  // Top-left panel: health, hunger, day + clock.
  ctx.save();
  ctx.fillStyle = 'rgba(12,16,10,0.72)';
  roundRect(ctx, 12, 12, 268, 108, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 12, 12, 268, 108, 10);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`DAY ${player.days}`, 26, 34);
  // Day/night dial.
  const dialX = 248;
  const dialY = 34;
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(dialX, dialY, 13, 0, Math.PI * 2); ctx.stroke();
  const dialAngle = -Math.PI / 2 + time * Math.PI * 2;
  ctx.fillStyle = time < 0.62 ? '#ffd23f' : '#e8ecf7';
  ctx.beginPath();
  ctx.arc(dialX + Math.cos(dialAngle) * 13, dialY + Math.sin(dialAngle) * 13, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '12px sans-serif';
  ctx.fillStyle = time < 0.5 ? '#ffe9a8' : time < 0.62 ? '#ffb37a' : time < 0.98 ? '#aab4e8' : '#ffe9a8';
  ctx.fillText(time < 0.5 ? 'Morning' : time < 0.62 ? 'Dusk — night soon' : time < 0.98 ? 'Night — stay by the fire' : 'Dawn', 26, 56);
  bar(ctx, 26, 70, 240, 13, player.health / 100, '#e5484d', '#3a1518', '♥ ' + Math.ceil(player.health));
  bar(ctx, 26, 90, 240, 13, player.hunger / 100, '#f2a541', '#3a2a12', '🍗 ' + Math.ceil(player.hunger));
  ctx.restore();

  // Objective line, top centre.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = 'rgba(12,16,10,0.72)';
  const objective = player.days === 1
    ? 'Gather wood & stone — build a campfire before dark'
    : `Survive the night — Day ${player.days}`;
  const ow = ctx.measureText(objective).width + 28;
  roundRect(ctx, w / 2 - ow / 2, 12, ow, 30, 15);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(objective, w / 2, 28);
  ctx.restore();

  // Inventory hotbar, bottom centre.
  const entries = hotbarEntries(player.inventory);
  const slot = 56;
  const gap = 8;
  const barW = entries.length * slot + (entries.length - 1) * gap;
  const bx = (w - barW) / 2;
  const by = h - slot - 16;
  ctx.save();
  entries.forEach((entry, i) => {
    const x = bx + i * (slot + gap);
    ctx.fillStyle = 'rgba(12,16,10,0.75)';
    roundRect(ctx, x, by, slot, slot, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, by, slot, slot, 8);
    ctx.stroke();
    // Item swatch.
    ctx.fillStyle = entry.color;
    ctx.beginPath();
    ctx.arc(x + slot / 2, by + 20, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(entry.count), x + slot / 2, by + 44);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText(entry.label, x + slot / 2, by + 52);
  });
  ctx.restore();

  // Crafting panel, bottom-left (toggle with C or always visible, compact).
  if (game.showCraft) {
    const recipes = recipeList();
    const pw = 300;
    const ph = 30 + recipes.length * 52;
    const px = 12;
    const py = h - ph - 92;
    ctx.save();
    ctx.fillStyle = 'rgba(12,16,10,0.82)';
    roundRect(ctx, px, py, pw, ph, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    roundRect(ctx, px, py, pw, ph, 10);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('CRAFT  [C to close]', px + 14, py + 18);
    recipes.forEach((r, i) => {
      const y = py + 34 + i * 52;
      const afford = Object.entries(r.cost).every(([k, n]) => (player.inventory[k] || 0) >= n);
      ctx.fillStyle = afford ? '#fff' : 'rgba(255,255,255,0.45)';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(`[${r.key}] ${r.name} — ${r.costText}`, px + 14, y);
      ctx.font = '11px sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillText(r.desc, px + 14, y + 15);
    });
    ctx.restore();
  } else {
    ctx.save();
    ctx.fillStyle = 'rgba(12,16,10,0.72)';
    roundRect(ctx, 12, h - 118, 228, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('C — crafting    Q — eat    R — restart', 22, h - 105);
    ctx.restore();
  }

  // Toasts, above the hotbar.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px sans-serif';
  game.toasts.list.forEach((t, i) => {
    ctx.globalAlpha = clamp(t.life, 0, 1);
    ctx.fillStyle = t.kind === 'bad' ? '#ff8a7a' : t.kind === 'good' ? '#a8e6a1' : '#fff';
    ctx.fillText(t.text, w / 2, h - 96 - i * 20);
  });
  ctx.restore();

  // Low-health vignette.
  if (player.health < 30 && !player.dead) {
    const pulse = 0.16 + 0.08 * Math.sin(now / 300);
    const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.32, w / 2, h / 2, h * 0.75);
    g.addColorStop(0, 'rgba(180,20,20,0)');
    g.addColorStop(1, `rgba(180,20,20,${pulse})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
}

function bar(ctx, x, y, width, height, frac, fill, track, label) {
  ctx.fillStyle = track;
  roundRect(ctx, x, y, width, height, height / 2);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0.01) {
    roundRect(ctx, x, y, Math.max(height, width * clamp(frac, 0, 1)), height, height / 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + height / 2 + 0.5);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawTitle(ctx, game) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,24,0.66)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERVALE', w / 2, h / 2 - 90);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('Survive the long night.', w / 2, h / 2 - 52);
  ctx.fillStyle = '#fff';
  ctx.font = '16px sans-serif';
  ctx.fillText('Gather wood, stone and berries. Build a campfire before dark.', w / 2, h / 2 + 2);
  ctx.fillText('Ash wolves hunt at night — your axe, your fire, your wits.', w / 2, h / 2 + 28);
  ctx.fillStyle = '#a8e6a1';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('WASD move · Mouse aim · Click / Space chop · E gather · 1/2/3 craft · Q eat', w / 2, h / 2 + 72);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Click to begin', w / 2, h / 2 + 118);
  ctx.restore();
}

export function drawGameOver(ctx, game) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.save();
  ctx.fillStyle = 'rgba(20,6,6,0.72)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('The vale claims you.', w / 2, h / 2 - 60);
  ctx.fillStyle = '#fff';
  ctx.font = '18px sans-serif';
  ctx.fillText(`You survived ${game.player.days} day${game.player.days === 1 ? '' : 's'} · gathered ${game.player.gathered} resources · drove off ${game.player.wolvesDrivenOff} wolves`, w / 2, h / 2 - 12);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press R to try again', w / 2, h / 2 + 34);
  ctx.restore();
}
