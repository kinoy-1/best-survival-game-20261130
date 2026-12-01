// Emberfall Vale — the world itself: the hearth at its heart, the
// emberwood trees, flint rocks, moonherb and berry bushes the keeper
// gathers, and the mist, fireflies and pond that give the vale its mood.
// Generation is seeded, so the same seed grows the same vale.

import { CONFIG } from './config.js';
import { makeRng, hash2 } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const { worldWidth: W, worldHeight: H } = CONFIG;

  // The hearth stands at the centre of the clearing, the one fixed point.
  const hearth = {
    x: W / 2,
    y: H / 2,
    flame: 70,
    radius: 26,
    flicker: 0,
    surgeTimer: 0,
    surgeCooldown: 0,
  };

  function scatter(count, minDistFromHearth, minDistBetween, make) {
    const placed = [];
    let guard = 0;
    while (placed.length < count && guard < count * 40) {
      guard++;
      const x = rng.range(60, W - 60);
      const y = rng.range(60, H - 60);
      if (Math.hypot(x - hearth.x, y - hearth.y) < minDistFromHearth) continue;
      if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < minDistBetween)) continue;
      placed.push(make(x, y, placed.length));
    }
    return placed;
  }

  const trees = scatter(CONFIG.treeCount, 120, 70, (x, y, i) => ({
    kind: 'tree', id: `tree-${i}`, x, y, r: 22,
    hitsLeft: CONFIG.chopHitsTree, maxHits: CONFIG.chopHitsTree,
    alive: true, sway: rng.range(0, Math.PI * 2), respawnTimer: 0,
    ember: rng.chance(0.4), // emberwood trees burn orange at the crown
  }));
  const rocks = scatter(CONFIG.rockCount, 110, 80, (x, y, i) => ({
    kind: 'rock', id: `rock-${i}`, x, y, r: 20,
    hitsLeft: CONFIG.mineHitsRock, maxHits: CONFIG.mineHitsRock,
    alive: true, respawnTimer: 0, sparkle: rng.range(0, Math.PI * 2),
  }));
  const herbs = scatter(CONFIG.herbBushCount, 100, 60, (x, y, i) => ({
    kind: 'herb', id: `herb-${i}`, x, y, r: 16,
    hitsLeft: CONFIG.gatherHitsBush, maxHits: CONFIG.gatherHitsBush,
    alive: true, respawnTimer: 0, glow: rng.range(0, Math.PI * 2),
  }));
  const berries = scatter(CONFIG.berryBushCount, 100, 60, (x, y, i) => ({
    kind: 'berry', id: `berry-${i}`, x, y, r: 16,
    hitsLeft: CONFIG.gatherHitsBush, maxHits: CONFIG.gatherHitsBush,
    alive: true, respawnTimer: 0,
  }));

  // A still pond in the north-west, purely for mood and navigation.
  const pond = { x: W * 0.24, y: H * 0.22, rx: 150, ry: 95 };
  // A ring of standing stones in the south-east: the old shrine.
  const shrineStones = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    shrineStones.push({
      x: W * 0.78 + Math.cos(a) * 90,
      y: H * 0.76 + Math.sin(a) * 70,
      r: 14 + hash2(i, 3) * 8,
    });
  }

  // Drifting mist motes and fireflies: weather the vale wears.
  const motes = [];
  for (let i = 0; i < 90; i++) {
    motes.push({
      x: rng.range(0, W), y: rng.range(0, H),
      r: rng.range(18, 60), speed: rng.range(4, 14),
      phase: rng.range(0, Math.PI * 2),
    });
  }
  const fireflies = [];
  for (let i = 0; i < 40; i++) {
    fireflies.push({
      x: rng.range(0, W), y: rng.range(0, H),
      phase: rng.range(0, Math.PI * 2), speed: rng.range(0.4, 1.4),
    });
  }

  const world = {
    seed,
    hearth,
    pond,
    shrineStones,
    motes,
    fireflies,
    trees,
    rocks,
    herbs,
    berries,
    resources: [...trees, ...rocks, ...herbs, ...berries],
  };

  // --- queries the game loop uses --------------------------------------

  world.resourcesNear = function (x, y, range) {
    let best = null;
    let bestD = Infinity;
    for (const r of world.resources) {
      if (!r.alive) continue;
      const d = Math.hypot(r.x - x, r.y - y) - r.r;
      if (d < range && d < bestD) {
        bestD = d;
        best = r;
      }
    }
    return best;
  };

  world.hearthLightRadius = function (rankBonus = 0) {
    const f = Math.max(0, hearth.flame);
    let radius = CONFIG.hearthBaseRadius + f * CONFIG.hearthRadiusPerFlame + rankBonus;
    if (hearth.surgeTimer > 0) radius += 170;
    return radius;
  };

  // A point is lit when it sits inside the hearth's glow or a lantern's.
  world.isLit = function (x, y, lanterns, rankBonus = 0) {
    if (Math.hypot(x - hearth.x, y - hearth.y) < world.hearthLightRadius(rankBonus)) return true;
    for (const l of lanterns) {
      if (Math.hypot(x - l.x, y - l.y) < CONFIG.lanternRadius) return true;
    }
    return false;
  };

  world.update = function (dt, isNight) {
    // The flame burns down; the night drinks it faster.
    const drain = isNight ? CONFIG.hearthNightDrainPerSecond : CONFIG.hearthDrainPerSecond;
    hearth.flame = Math.max(0, hearth.flame - drain * dt);
    hearth.flicker += dt;
    if (hearth.surgeTimer > 0) hearth.surgeTimer -= dt;
    if (hearth.surgeCooldown > 0) hearth.surgeCooldown -= dt;

    // Felled trees and picked bushes grow back after a while.
    for (const r of world.resources) {
      if (!r.alive) {
        r.respawnTimer -= dt;
        if (r.respawnTimer <= 0) {
          r.alive = true;
          r.hitsLeft = r.maxHits;
        }
      }
    }
    for (const m of motes) {
      m.x += m.speed * dt;
      if (m.x > W + 80) m.x = -80;
    }
    for (const f of fireflies) {
      f.phase += dt * f.speed;
      f.x += Math.sin(f.phase * 0.7) * 12 * dt;
      f.y += Math.cos(f.phase * 0.5) * 9 * dt;
    }
  };

  world.harvest = function (resource) {
    resource.hitsLeft -= 1;
    if (resource.hitsLeft <= 0) {
      resource.alive = false;
      resource.respawnTimer = CONFIG.respawnSeconds;
      return 'felled';
    }
    return 'hit';
  };

  return world;
}
