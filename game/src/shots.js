// Emberfall Vale — screenshot setups. A `?shot=` query on the page asks
// the game to open in a fixed, staged moment — a real render of the
// game's own code, frozen so the maker's screenshots are reproducible.
//   ?shot=cover  — bright day, the keeper chopping emberwood by the hearth
//   ?shot=night  — night, wraiths closing in, lanterns lit
//   ?shot=craft  — the build menu open, a stocked pack, a totem placed
//   ?shot=boss   — the fifth night: the Hollow King under a surging hearth
// No shot parameter: the game opens on its title screen, as a player sees.

import { CONFIG } from './config.js';
import { createInventory } from './crafting.js';

export function shotParam() {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('shot');
  } catch {
    return null;
  }
}

export function applyShot(state, shot) {
  const { world, player, inventory, build } = state;
  state.phase = 'playing';
  state.shotMode = true; // the loop freezes: one still frame, every time
  player.x = world.hearth.x + 96;
  player.y = world.hearth.y + 62;

  if (shot === 'cover') {
    state.day = 1;
    state.timeOfDay = 0.22; // mid-morning
    state.isNight = false;
    world.hearth.flame = 82;
    inventory.wood = 6;
    inventory.flint = 3;
    inventory.herb = 2;
    inventory.berry = 5;
    player.health = 96;
    player.hunger = 88;
    player.xp = 42;
    // The keeper stands mid-swing at an emberwood tree.
    const tree = world.resources.find((r) => r.kind === 'tree' && r.alive
      && Math.hypot(r.x - player.x, r.y - player.y) < 200);
    if (tree) {
      player.x = tree.x - 60;
      player.y = tree.y + 30;
      player.swingTimer = CONFIG.gatherSeconds * 0.5;
      player.angle = Math.atan2(tree.y - player.y, tree.x - player.x);
      tree.hitsLeft = 2;
    }
    state.message = 'Gather by day — the night is coming.';
    state.messageTimer = 99;
  } else if (shot === 'night') {
    state.day = 2;
    state.timeOfDay = 0.72; // deep night
    state.isNight = true;
    state.darkness = 1;
    world.hearth.flame = 64;
    inventory.wood = 11;
    inventory.flint = 5;
    inventory.herb = 3;
    inventory.berry = 4;
    inventory.stew = 1;
    player.health = 74;
    player.hunger = 61;
    player.xp = 138;
    player.rank = 1;
    // Two lantern totems already stand, and the wraiths are at the edge.
    build.lanterns.push(
      { x: world.hearth.x - 150, y: world.hearth.y - 90, radius: CONFIG.lanternRadius, flicker: 1 },
      { x: world.hearth.x + 160, y: world.hearth.y + 110, radius: CONFIG.lanternRadius, flicker: 3 },
    );
    build.fences.push({ x: world.hearth.x - 40, y: world.hearth.y + 150, health: 48, maxHealth: CONFIG.fenceHealth });
    const spots = [
      [world.hearth.x - 260, world.hearth.y - 40],
      [world.hearth.x + 280, world.hearth.y + 60],
      [world.hearth.x - 180, world.hearth.y + 240],
      [world.hearth.x + 120, world.hearth.y - 270],
      [world.hearth.x - 320, world.hearth.y + 140],
    ];
    state.spawnWraithsAt(spots, 2);
    state.message = 'Night two — hold the light.';
    state.messageTimer = 99;
  } else if (shot === 'craft') {
    state.day = 3;
    state.timeOfDay = 0.3;
    state.isNight = false;
    world.hearth.flame = 90;
    inventory.wood = 14;
    inventory.flint = 8;
    inventory.herb = 4;
    inventory.berry = 7;
    inventory.stew = 2;
    player.health = 100;
    player.hunger = 92;
    player.xp = 268;
    player.rank = 2;
    build.lanterns.push(
      { x: world.hearth.x - 140, y: world.hearth.y + 80, radius: CONFIG.lanternRadius, flicker: 2 },
    );
    build.hasCookpot = true;
    build.cookpotX = world.hearth.x + 44;
    build.cookpotY = world.hearth.y + 30;
    build.buildMenuOpen = true;
    state.message = 'Build: lanterns hold the night back.';
    state.messageTimer = 99;
  } else if (shot === 'boss') {
    state.day = 5;
    state.timeOfDay = 0.8;
    state.isNight = true;
    state.darkness = 1;
    world.hearth.flame = 78;
    world.hearth.surgeTimer = 1.6;
    inventory.wood = 9;
    inventory.flint = 6;
    inventory.herb = 5;
    inventory.berry = 3;
    inventory.stew = 2;
    player.health = 88;
    player.hunger = 70;
    player.xp = 640;
    player.rank = 3;
    player.hasBow = true;
    player.relics = ['sunshard', 'frostberryCharm'];
    build.lanterns.push(
      { x: world.hearth.x - 170, y: world.hearth.y - 100, radius: CONFIG.lanternRadius, flicker: 1 },
      { x: world.hearth.x + 180, y: world.hearth.y - 60, radius: CONFIG.lanternRadius, flicker: 4 },
      { x: world.hearth.x + 60, y: world.hearth.y + 170, radius: CONFIG.lanternRadius, flicker: 2 },
    );
    build.fences.push({ x: world.hearth.x - 90, y: world.hearth.y + 150, health: 60, maxHealth: CONFIG.fenceHealth });
    state.spawnBoss();
    // Bring the King into frame: he walks in from the dark in a real game,
    // but the staged shot must show him, crown and health bar and all.
    const king = state.wraiths.find((w) => w.isBoss);
    if (king) {
      king.x = world.hearth.x + 250;
      king.y = world.hearth.y - 120;
    }
    state.spawnWraithsAt([
      [world.hearth.x - 300, world.hearth.y - 120],
      [world.hearth.x + 320, world.hearth.y + 90],
      [world.hearth.x - 240, world.hearth.y + 260],
    ], 5);
    state.bossActive = true;
    state.message = 'Night five — the Hollow King walks.';
    state.messageTimer = 99;
  }
  state.camera.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, player.x - CONFIG.viewWidth / 2));
  state.camera.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.viewHeight, player.y - CONFIG.viewHeight / 2));
}
