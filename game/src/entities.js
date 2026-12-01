// Emberfall Vale — the living things: the Hearthkeeper, the wraiths that
// come with the night, the Hollow King who rules the fifth night, and the
// embers an Ember Bow looses. Movement, hunger, fear and the Hearthbond
// all live here; the drawing lives in render.js.

import { CONFIG, rankForXp } from './config.js';

export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    radius: CONFIG.playerRadius,
    angle: -Math.PI / 2, // facing (mouse aim)
    health: CONFIG.playerMaxHealth,
    maxHealth: CONFIG.playerMaxHealth,
    hunger: CONFIG.playerMaxHunger,
    xp: 0,
    rank: 0,
    level: 1,
    moveX: 0, moveY: 0,
    moving: false,
    swingTimer: 0,
    swingTarget: null,
    hurtTimer: 0,
    hitFlash: 0,
    walkPhase: 0,
    hasBow: false,
    bowCooldown: 0,
    relics: [],
    score: 0,
    wraithsSlain: 0,
    nightsSurvived: 0,
    crafted: 0,
    gathered: 0,
  };
}

export function playerRankBonus(player) {
  const rank = CONFIG.ranks[player.rank];
  return rank ? rank.lightBonus : 0;
}

export function playerHasRelic(player, id) {
  return player.relics.includes(id);
}

export function addXp(player, amount, onRankUp) {
  player.xp += amount;
  const newRank = rankForXp(player.xp);
  if (newRank > player.rank) {
    player.rank = newRank;
    const def = CONFIG.ranks[newRank];
    player.maxHealth = def.maxHealth;
    player.health = Math.min(player.maxHealth, player.health + 30);
    if (onRankUp) onRankUp(def);
    return def;
  }
  return null;
}

export function updatePlayer(player, dt, input, world, isNight, onHurt) {
  // Movement: WASD / arrows, normalised so diagonals are not faster.
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len > 0) {
    mx /= len;
    my /= len;
  }
  const speed = CONFIG.playerSpeed;
  player.vx = mx * speed;
  player.vy = my * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.max(24, Math.min(CONFIG.worldWidth - 24, player.x));
  player.y = Math.max(24, Math.min(CONFIG.worldHeight - 24, player.y));
  player.moving = len > 0;
  if (player.moving) player.walkPhase += dt * 11;
  player.angle = Math.atan2(input.aimY - player.y, input.aimX - player.x);

  // Hunger always falls; a full belly is the first survival rule.
  const hungerRate = playerHasRelic(player, 'frostberryCharm')
    ? CONFIG.hungerDrainPerSecond * 0.7
    : CONFIG.hungerDrainPerSecond;
  player.hunger = Math.max(0, player.hunger - hungerRate * dt);
  if (player.hunger <= 0) {
    player.health -= CONFIG.starveDamagePerSecond * dt;
    if (onHurt) onHurt('starving');
  }

  // Hearthbond: near a lit hearth you mend; near a dead one you fade.
  const nearHearth = Math.hypot(player.x - world.hearth.x, player.y - world.hearth.y)
    < CONFIG.hearthRegenRadius;
  if (nearHearth && world.hearth.flame > 0) {
    player.health = Math.min(player.maxHealth, player.health + CONFIG.hearthRegenPerSecond * dt);
  }
  if (world.hearth.flame <= CONFIG.hearthLowFlame && world.hearth.flame <= 0) {
    player.health -= CONFIG.hearthLowDrainPerSecond * dt;
    if (onHurt) onHurt('the dark');
  }

  if (player.swingTimer > 0) player.swingTimer -= dt;
  if (player.bowCooldown > 0) player.bowCooldown -= dt;
  if (player.hurtTimer > 0) player.hurtTimer -= dt;
  if (player.hitFlash > 0) player.hitFlash -= dt;
  if (player.health <= 0) player.health = 0;
  return nearHearth;
}

// --- wraiths ------------------------------------------------------------

let wraithSeq = 0;
export function spawnWraith(x, y, night, isBoss = false) {
  wraithSeq += 1;
  const hpScale = 1 + (night - 1) * 0.18;
  const base = {
    id: wraithSeq,
    kind: 'wraith',
    x, y,
    radius: isBoss ? CONFIG.bossRadius : 15,
    health: isBoss ? CONFIG.bossHealth : CONFIG.wraithBaseHealth * hpScale,
    maxHealth: isBoss ? CONFIG.bossHealth : CONFIG.wraithBaseHealth * hpScale,
    speed: isBoss ? CONFIG.bossSpeed : CONFIG.wraithSpeed * (0.9 + Math.random() * 0.25),
    damage: isBoss ? CONFIG.bossDamage : CONFIG.wraithDamage,
    attackTimer: 0,
    hitFlash: 0,
    wobble: Math.random() * Math.PI * 2,
    isBoss,
    eyes: isBoss ? '#ff2e4d' : '#bfe9ff',
    dead: false,
  };
  return base;
}

export function updateWraith(w, dt, state) {
  const { player, world } = state;
  const lanterns = state.build.lanterns;
  w.wobble += dt * 3;
  if (w.hitFlash > 0) w.hitFlash -= dt;
  if (w.attackTimer > 0) w.attackTimer -= dt;

  // A wraith wants the hearth's flame, and the keeper standing by it.
  // Lit ground slows it and makes it hesitate at the edge of the light.
  const hearthDist = Math.hypot(w.x - world.hearth.x, w.y - world.hearth.y);
  const lit = world.isLit(w.x, w.y, lanterns, playerRankBonus(player));
  let targetX = player.x;
  let targetY = player.y;
  if (!w.isBoss && hearthDist < 130 && world.hearth.flame > 0) {
    targetX = world.hearth.x;
    targetY = world.hearth.y;
  }
  const dx = targetX - w.x;
  const dy = targetY - w.y;
  const d = Math.hypot(dx, dy) || 1;
  let speed = w.speed;
  if (lit && !w.isBoss) speed *= CONFIG.wraithLightRepel;
  // Wraiths drift sideways as they close in, like smoke in wind.
  const wob = Math.sin(w.wobble) * 22;
  const px = -dy / d;
  const py = dx / d;
  w.x += ((dx / d) * speed + px * wob * 0.4) * dt;
  w.y += ((dy / d) * speed + py * wob * 0.4) * dt;

  // Drinking the flame: a wraith at the hearth steals its fire.
  if (!w.isBoss && hearthDist < world.hearth.radius + 26 && world.hearth.flame > 0) {
    world.hearth.flame = Math.max(0, world.hearth.flame - CONFIG.wraithFlameDrainPerSecond * dt);
  }

  // Touching the keeper hurts.
  const pd = Math.hypot(w.x - player.x, w.y - player.y);
  if (pd < w.radius + player.radius + 2 && w.attackTimer <= 0) {
    w.attackTimer = CONFIG.wraithAttackCooldown;
    player.health -= w.damage;
    player.hurtTimer = 0.5;
    player.hitFlash = CONFIG.hitFlashSeconds;
    state.events.push({ type: 'player-hurt', amount: w.damage, x: player.x, y: player.y });
    return 'hit-player';
  }
  return null;
}

export function damageWraith(w, amount, state) {
  w.health -= amount;
  w.hitFlash = CONFIG.hitFlashSeconds;
  if (w.health <= 0 && !w.dead) {
    w.dead = true;
    state.player.wraithsSlain += 1;
    state.player.score += CONFIG.scorePerWraith;
    addXp(state.player, w.isBoss ? CONFIG.bossXp : CONFIG.xpPerWraith, state.onRankUp);
    state.events.push({ type: 'wraith-die', x: w.x, y: w.y, boss: w.isBoss });
    if (w.isBoss) {
      state.player.relics.push('crownEmber');
      state.events.push({ type: 'boss-slain', x: w.x, y: w.y });
    }
    return 'slain';
  }
  return 'hit';
}

// --- ember arrows -------------------------------------------------------

export function fireArrow(player, arrows) {
  if (player.bowCooldown > 0 || !player.hasBow) return false;
  player.bowCooldown = CONFIG.bowCooldownSeconds;
  arrows.push({
    x: player.x + Math.cos(player.angle) * 22,
    y: player.y + Math.sin(player.angle) * 22,
    vx: Math.cos(player.angle) * CONFIG.arrowSpeed,
    vy: Math.sin(player.angle) * CONFIG.arrowSpeed,
    life: CONFIG.bowRange / CONFIG.arrowSpeed,
    damage: CONFIG.bowDamage,
  });
  return true;
}

export function updateArrows(arrows, wraiths, dt, state) {
  for (const a of arrows) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.life -= dt;
    for (const w of wraiths) {
      if (w.dead) continue;
      if (Math.hypot(a.x - w.x, a.y - w.y) < w.radius + 6) {
        damageWraith(w, a.damage, state);
        a.life = 0;
        state.events.push({ type: 'arrow-hit', x: a.x, y: a.y });
        break;
      }
    }
  }
  return arrows.filter((a) => a.life > 0);
}
