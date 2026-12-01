// Emberfall Vale — tuning constants for the whole game.
// One place holds every number the designers tune: the day/night rhythm,
// the hearth's hunger, the wraiths' courage, the crafting costs and the
// Hearthkeeper ranks. Nothing else in the game hard-codes a balance number.

export const CONFIG = {
  // World
  worldWidth: 2600,
  worldHeight: 2000,
  viewWidth: 1280,
  viewHeight: 800,

  // Time: one full day is daySeconds + nightSeconds of real play.
  daySeconds: 75,
  nightSeconds: 55,
  dawnSeconds: 8, // dawn/dusk blend at each edge of the night

  // Player
  playerSpeed: 205,
  playerRadius: 16,
  playerMaxHealth: 100,
  playerMaxHunger: 100,
  hungerDrainPerSecond: 0.55, // starving starts to hurt when hunger hits 0
  starveDamagePerSecond: 2.5,
  hearthRegenPerSecond: 4.0, // Hearthbond: standing in hearth light heals
  gatherRange: 74,
  gatherSeconds: 0.55, // time per swing of the hatchet
  chopHitsTree: 3,
  mineHitsRock: 3,
  gatherHitsBush: 2,

  // Hearth (the heart of the game: Hearthbond ties your health to its flame)
  hearthMaxFlame: 100,
  hearthDrainPerSecond: 0.85, // flame burns down on its own
  hearthNightDrainPerSecond: 1.35, // the night drinks the fire faster
  hearthFeedWood: 22, // flame gained per emberwood fed
  hearthBaseRadius: 150,
  hearthRadiusPerFlame: 1.15, // light radius grows with flame
  hearthRegenRadius: 190, // standing inside this heals (Hearthbond)
  hearthLowFlame: 25, // below this the vale goes dark and you start to fade
  hearthLowDrainPerSecond: 1.5, // HP drain while the hearth is nearly out

  // Ember Surge: spend emberwood, flare the hearth, banish the night.
  surgeWoodCost: 3,
  surgeRadius: 330,
  surgeDamage: 60,
  surgeCooldownSeconds: 6,
  surgeFlameCost: 8,

  // Wraiths
  wraithBaseHealth: 30,
  wraithSpeed: 78,
  wraithDamage: 9,
  wraithAttackCooldown: 0.9,
  wraithNightSpawnInterval: 4.2, // seconds between spawns at night
  wraithMaxAlive: 26,
  wraithFlameDrainPerSecond: 4.0, // a wraith at the hearth drinks the flame
  wraithLightRepel: 0.55, // wraiths slow inside lit ground
  wraithXp: 12,

  // The Hollow King — the boss of night five.
  bossNight: 5,
  bossHealth: 520,
  bossSpeed: 62,
  bossDamage: 22,
  bossRadius: 34,
  bossXp: 250,

  // Resources the vale grows (respawn keeps the loop going)
  treeCount: 46,
  rockCount: 26,
  herbBushCount: 18,
  berryBushCount: 20,
  respawnSeconds: 45,

  // Crafting (crafting.js holds the recipes; costs live here)
  recipes: {
    lanternTotem: { wood: 4, flint: 2, name: 'Lantern Totem' },
    thornFence: { wood: 3, flint: 0, name: 'Thorn Fence' },
    cookpot: { wood: 2, flint: 2, name: 'Cookpot' },
    emberBow: { wood: 5, flint: 3, name: 'Ember Bow' },
    emberStew: { berry: 2, herb: 1, name: 'Ember Stew' },
  },
  lanternRadius: 130,
  lanternFlameCost: 0, // lanterns burn on their own ember, no upkeep
  fenceHealth: 60,
  bowDamage: 26,
  bowRange: 420,
  bowCooldownSeconds: 0.55,
  arrowSpeed: 560,
  stewHunger: 42,
  stewHealth: 26,
  berryHunger: 9,
  berryHealth: 3,

  // Progression: Hearthkeeper ranks and the relics they unlock.
  ranks: [
    { name: 'Spark', xp: 0, maxHealth: 100, lightBonus: 0 },
    { name: 'Ember', xp: 100, maxHealth: 110, lightBonus: 12 },
    { name: 'Flame', xp: 250, maxHealth: 125, lightBonus: 24 },
    { name: 'Blaze', xp: 500, maxHealth: 140, lightBonus: 38 },
    { name: 'Inferno', xp: 900, maxHealth: 160, lightBonus: 55 },
  ],
  relics: {
    sunshard: { name: 'Sunshard', desc: 'Days last 20s longer' },
    frostberryCharm: { name: 'Frostberry Charm', desc: 'Hunger drains 30% slower' },
    wraithbaneEmber: { name: 'Wraithbane Ember', desc: 'Ember Surge hits twice as hard' },
    crownEmber: { name: 'Crown Ember', desc: 'The hearth never falls below 25 flame' },
  },
  xpPerGather: 4,
  xpPerCraft: 15,
  xpPerNightSurvived: 60,
  xpPerWraith: 12,

  // Scoring
  scorePerNight: 100,
  scorePerWraith: 15,
  scorePerCraft: 25,

  // Feel
  cameraLerp: 6.5,
  hitFlashSeconds: 0.12,
  pickupFloatSeconds: 0.9,
  shakeOnHit: 5,
};

// Derived helpers so the rest of the game never re-derives a number.
export function dayLengthSeconds(cfg = CONFIG) {
  return cfg.daySeconds + cfg.nightSeconds;
}
export function rankForXp(xp, cfg = CONFIG) {
  let rank = 0;
  for (let i = 0; i < cfg.ranks.length; i++) {
    if (xp >= cfg.ranks[i].xp) rank = i;
  }
  return rank;
}
