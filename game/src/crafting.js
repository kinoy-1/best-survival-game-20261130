// Emberfall Vale — the keeper's pack and the things it becomes.
// Gathering fills the inventory; crafting spends it on answers to the
// night: light, walls, food and a bow. Every recipe is a choice that
// spends one resource to save another.

import { CONFIG } from './config.js';

export function createInventory() {
  return {
    wood: 0, // emberwood, from trees
    flint: 0, // flint, from rocks
    herb: 0, // moonherb, from glowing bushes
    berry: 0, // emberberries, from berry bushes
    stew: 0, // ember stew, cooked at the hearth
  };
}

export const INVENTORY_SLOTS = [
  { key: 'wood', label: 'Emberwood', icon: '🪵', hotkey: '' },
  { key: 'flint', label: 'Flint', icon: '🪨', hotkey: '' },
  { key: 'herb', label: 'Moonherb', icon: '🌿', hotkey: '' },
  { key: 'berry', label: 'Emberberry', icon: '🫐', hotkey: '' },
  { key: 'stew', label: 'Ember Stew', icon: '🍲', hotkey: 'Q' },
];

// The build menu: what the keeper can raise in the vale.
export const BUILD_ITEMS = [
  {
    id: 'lanternTotem',
    name: 'Lantern Totem',
    desc: 'A post of emberwood crowned with a captive flame. Its light holds the wraiths back.',
    cost: { wood: 4, flint: 2 },
    hotkey: '1',
  },
  {
    id: 'thornFence',
    name: 'Thorn Fence',
    desc: 'Braided thornwood. Wraiths must chew through it before they reach you.',
    cost: { wood: 3, flint: 0 },
    hotkey: '2',
  },
  {
    id: 'cookpot',
    name: 'Cookpot',
    desc: 'An iron pot hung over the hearth. Lets you cook Ember Stew (2 berries + 1 moonherb).',
    cost: { wood: 2, flint: 2 },
    hotkey: '3',
  },
  {
    id: 'emberBow',
    name: 'Ember Bow',
    desc: 'A bow strung with ember-thread. Aim with the mouse, click to loose a burning arrow.',
    cost: { wood: 5, flint: 3 },
    hotkey: '4',
  },
];

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] ?? 0) >= v);
}

export function payCost(inv, cost) {
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
}

export function createBuildState() {
  return {
    lanterns: [], // {x, y, radius, flicker}
    fences: [], // {x, y, health, maxHealth}
    hasCookpot: false,
    cookpotX: 0,
    cookpotY: 0,
    placing: null, // BUILD_ITEMS id currently being placed, or null
    buildMenuOpen: false,
  };
}

export function placeBuild(build, itemId, x, y, inv, state) {
  const item = BUILD_ITEMS.find((b) => b.id === itemId);
  if (!item) return { ok: false, reason: 'no such build' };
  if (!canAfford(inv, item.cost)) return { ok: false, reason: 'not enough resources' };
  // Nothing may be built on top of the hearth or too close to it.
  if (Math.hypot(x - state.world.hearth.x, y - state.world.hearth.y) < 70) {
    return { ok: false, reason: 'too close to the hearth' };
  }
  payCost(inv, item.cost);
  if (itemId === 'lanternTotem') {
    build.lanterns.push({ x, y, radius: CONFIG.lanternRadius, flicker: Math.random() * 6 });
  } else if (itemId === 'thornFence') {
    build.fences.push({ x, y, health: CONFIG.fenceHealth, maxHealth: CONFIG.fenceHealth });
  } else if (itemId === 'cookpot') {
    build.hasCookpot = true;
    build.cookpotX = state.world.hearth.x + 44;
    build.cookpotY = state.world.hearth.y + 30;
  } else if (itemId === 'emberBow') {
    state.player.hasBow = true;
  }
  state.player.crafted += 1;
  state.player.score += CONFIG.scorePerCraft;
  return { ok: true, item };
}

export function cookStew(inv, build) {
  if (!build.hasCookpot) return { ok: false, reason: 'build a Cookpot at the hearth first' };
  const cost = { berry: 2, herb: 1 };
  if (!canAfford(inv, cost)) return { ok: false, reason: 'need 2 berries and 1 moonherb' };
  payCost(inv, cost);
  inv.stew += 1;
  return { ok: true };
}

export function eatFood(player, inv, kind) {
  if (kind === 'stew') {
    if (inv.stew <= 0) return false;
    inv.stew -= 1;
    player.hunger = Math.min(CONFIG.playerMaxHunger, player.hunger + CONFIG.stewHunger);
    player.health = Math.min(player.maxHealth, player.health + CONFIG.stewHealth);
    return true;
  }
  if (kind === 'berry') {
    if (inv.berry <= 0) return false;
    inv.berry -= 1;
    player.hunger = Math.min(CONFIG.playerMaxHunger, player.hunger + CONFIG.berryHunger);
    player.health = Math.min(player.maxHealth, player.health + CONFIG.berryHealth);
    return true;
  }
  return false;
}

// Wraiths chew fences before they can reach the keeper behind them.
export function wraithHitsFence(w, fences, dt) {
  for (const f of fences) {
    if (f.health <= 0) continue;
    const d = Math.hypot(w.x - f.x, w.y - f.y);
    if (d < w.radius + 26) {
      f.health -= 18 * dt;
      return true; // blocked this step
    }
  }
  return false;
}
