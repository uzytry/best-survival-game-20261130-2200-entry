// Embervale — the vale itself: terrain, pond, and everything gatherable.
// One clear job: build the world from a seed and answer "what is near this point".
import { WORLD, PLAYER } from './config.js';
import { mulberry32, range, rangeInt } from './rng.js';

export function makeWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    fibers: [],
    flowers: [],
    stumps: [],
    campfires: [],
    walls: [],
    pond: { x: WORLD.width * 0.72, y: WORLD.height * 0.3, rx: 260, ry: 170 },
    clearing: { x: WORLD.width * 0.5, y: WORLD.height * 0.52, r: 190 },
  };

  const farFrom = (x, y, minDist) => {
    if (Math.hypot(x - world.clearing.x, y - world.clearing.y) < world.clearing.r + minDist) return false;
    const px = (x - world.pond.x) / world.pond.rx;
    const py = (y - world.pond.y) / world.pond.ry;
    return px * px + py * py > 1.25;
  };

  const scatter = (count, minGap, place) => {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 40) {
      guard++;
      const x = range(rng, 90, WORLD.width - 90);
      const y = range(rng, 90, WORLD.height - 90);
      if (!farFrom(x, y, 60)) continue;
      if (world.trees.some((t) => Math.hypot(t.x - x, t.y - y) < minGap)) continue;
      if (world.rocks.some((t) => Math.hypot(t.x - x, t.y - y) < minGap)) continue;
      place(x, y);
      placed++;
    }
  };

  scatter(64, 110, (x, y) => world.trees.push({
    x, y, hits: 0, needed: PLAYER.gatherHits.tree, sway: range(rng, 0, Math.PI * 2),
    size: range(rng, 0.85, 1.25), kind: rangeInt(rng, 0, 2),
  }));
  scatter(30, 120, (x, y) => world.rocks.push({
    x, y, hits: 0, needed: PLAYER.gatherHits.rock, size: range(rng, 0.8, 1.3),
  }));
  scatter(26, 110, (x, y) => world.bushes.push({
    x, y, hits: 0, needed: PLAYER.gatherHits.bush, berries: rangeInt(rng, 2, 4),
    size: range(rng, 0.85, 1.2),
  }));
  scatter(34, 90, (x, y) => world.fibers.push({
    x, y, hits: 0, needed: PLAYER.gatherHits.fiber, size: range(rng, 0.8, 1.3),
  }));
  for (let i = 0; i < 90; i++) {
    const x = range(rng, 40, WORLD.width - 40);
    const y = range(rng, 40, WORLD.height - 40);
    if (!farFrom(x, y, 20)) continue;
    world.flowers.push({ x, y, hue: rangeInt(rng, 0, 3), phase: range(rng, 0, Math.PI * 2) });
  }
  return world;
}

export function nearestGatherable(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  const check = (list, kind) => {
    for (const node of list) {
      const d = Math.hypot(node.x - x, node.y - y);
      if (d < bestDist) { bestDist = d; best = { kind, node, dist: d }; }
    }
  };
  check(world.trees, 'tree');
  check(world.rocks, 'rock');
  check(world.bushes, 'bush');
  check(world.fibers, 'fiber');
  return best;
}

export function removeGatherable(world, target) {
  const lists = { tree: world.trees, rock: world.rocks, bush: world.bushes, fiber: world.fibers };
  const list = lists[target.kind];
  const i = list.indexOf(target.node);
  if (i >= 0) list.splice(i, 1);
  if (target.kind === 'tree') world.stumps.push({ x: target.node.x, y: target.node.y });
}

export function inPond(world, x, y) {
  const px = (x - world.pond.x) / world.pond.rx;
  const py = (y - world.pond.y) / world.pond.ry;
  return px * px + py * py < 1;
}

export function nearestCampfire(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const fire of world.campfires) {
    const d = Math.hypot(fire.x - x, fire.y - y);
    if (d < bestDist) { bestDist = d; best = fire; }
  }
  return best;
}
