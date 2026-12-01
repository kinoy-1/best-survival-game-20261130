// Emberfall Vale — everything you see: the vale, the hearth's light, the
// wraiths in the fog, the keeper, and the HUD that tells you whether you
// will live to see the dawn. All art is drawn in code; no image files.

import { CONFIG } from './config.js';
import { INVENTORY_SLOTS, BUILD_ITEMS } from './crafting.js';
import { hash2 } from './random.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  // --- helpers ----------------------------------------------------------
  function circle(x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function text(str, x, y, size, color, align = 'left', font = 'Georgia, serif') {
    ctx.font = `${size}px ${font}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  function bar(x, y, w, h, frac, fill, bg = 'rgba(0,0,0,0.55)', border = '#000') {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  }

  // --- the world --------------------------------------------------------
  function drawGround(state, cam) {
    const { world } = state;
    // Grass: two greens checker-drifted by a hash so the ground has grain.
    const tile = 64;
    const x0 = Math.max(0, Math.floor(cam.x / tile) * tile);
    const y0 = Math.max(0, Math.floor(cam.y / tile) * tile);
    const x1 = Math.min(CONFIG.worldWidth, cam.x + W);
    const y1 = Math.min(CONFIG.worldHeight, cam.y + H);
    for (let ty = y0; ty < y1; ty += tile) {
      for (let tx = x0; tx < x1; tx += tile) {
        const h = hash2(tx / tile, ty / tile);
        ctx.fillStyle = h > 0.66 ? '#2f4e28' : h > 0.33 ? '#2c4a26' : '#294625';
        ctx.fillRect(tx, ty, tile, tile);
        if (h > 0.86) {
          ctx.fillStyle = '#35582d';
          ctx.fillRect(tx + 8, ty + 10, 18, 6);
        }
      }
    }
    // Dirt clearing around the hearth, worn by many feet.
    const hx = world.hearth.x;
    const hy = world.hearth.y;
    ctx.fillStyle = '#4a3b28';
    ctx.beginPath();
    ctx.ellipse(hx, hy, 120, 92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#54432e';
    ctx.beginPath();
    ctx.ellipse(hx, hy, 84, 62, 0, 0, Math.PI * 2);
    ctx.fill();

    // The pond: still water that catches the sky.
    const p = world.pond;
    ctx.fillStyle = '#1d3a4d';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120, 190, 220, 0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x - 18, p.y - 12, p.rx * 0.7, p.ry * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    // The old shrine ring: standing stones, older than the vale's name.
    for (const s of world.shrineStones) {
      ctx.fillStyle = '#6d6f7a';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.r * 0.7, s.r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8b8d99';
      ctx.beginPath();
      ctx.ellipse(s.x - 3, s.y - s.r * 0.4, s.r * 0.45, s.r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawResource(r, time) {
    if (!r.alive) {
      // A stump or a stump's ghost: the vale remembers what was taken.
      ctx.fillStyle = 'rgba(60, 42, 24, 0.8)';
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r * 0.6, r.r * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (r.kind === 'tree') {
      const sway = Math.sin(time * 1.2 + r.sway) * 3;
      ctx.fillStyle = '#4a2f1c';
      ctx.fillRect(r.x - 5, r.y - 6, 10, 26);
      ctx.fillStyle = r.ember ? '#7a3d16' : '#1f4d24';
      ctx.beginPath();
      ctx.arc(r.x + sway, r.y - 26, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = r.ember ? '#ff7b24' : '#2f6b33';
      ctx.beginPath();
      ctx.arc(r.x + sway - 6, r.y - 32, 16, 0, Math.PI * 2);
      ctx.fill();
      if (r.ember) {
        ctx.fillStyle = 'rgba(255, 180, 60, 0.9)';
        circle(r.x + sway + 8, r.y - 34, 3, 'rgba(255, 190, 80, 0.95)');
        circle(r.x + sway - 12, r.y - 20, 2.4, 'rgba(255, 190, 80, 0.9)');
      }
    } else if (r.kind === 'rock') {
      ctx.fillStyle = '#5d6068';
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7e818a';
      ctx.beginPath();
      ctx.ellipse(r.x - 5, r.y - 6, r.r * 0.55, r.r * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      const tw = 0.5 + 0.5 * Math.sin(time * 2 + r.sparkle);
      ctx.fillStyle = `rgba(255, 240, 180, ${0.25 + tw * 0.5})`;
      circle(r.x + 6, r.y - 4, 2.2, `rgba(255, 240, 180, ${0.25 + tw * 0.5})`);
    } else if (r.kind === 'herb') {
      const glow = 0.55 + 0.45 * Math.sin(time * 2.4 + r.glow);
      ctx.fillStyle = '#2f6b4f';
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(140, 255, 200, ${glow})`;
      circle(r.x - 6, r.y - 4, 3.2, `rgba(150, 255, 205, ${glow})`);
      circle(r.x + 5, r.y - 2, 2.6, `rgba(150, 255, 205, ${glow})`);
      circle(r.x, r.y - 8, 2.2, `rgba(150, 255, 205, ${glow})`);
    } else if (r.kind === 'berry') {
      ctx.fillStyle = '#3d5a2a';
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c94f6d';
      circle(r.x - 6, r.y - 3, 3.4, '#d65a72');
      circle(r.x + 6, r.y - 4, 3.4, '#d65a72');
      circle(r.x, r.y + 2, 3.4, '#c94f6d');
    }
    // Hits left: the resource thins as you work it.
    if (r.hitsLeft < r.maxHits) {
      bar(r.x - 16, r.y - r.r - 16, 32, 5, r.hitsLeft / r.maxHits, '#ffcf5e');
    }
  }

  function drawHearth(state, time) {
    const { hearth } = state.world;
    const flame = Math.max(0, hearth.flame);
    const flick = Math.sin(time * 9 + hearth.flicker) * 2 + Math.sin(time * 23) * 1.2;
    // Stone ring.
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      ctx.fillStyle = '#6a6d75';
      circle(hearth.x + Math.cos(a) * 30, hearth.y + Math.sin(a) * 30, 8, '#6a6d75');
    }
    ctx.fillStyle = '#241a12';
    circle(hearth.x, hearth.y, 22, '#241a12');
    if (flame > 0) {
      const h = 14 + (flame / 100) * 26 + flick;
      const grad = ctx.createRadialGradient(hearth.x, hearth.y, 4, hearth.x, hearth.y, 60 + flame * 0.4);
      grad.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
      grad.addColorStop(0.35, 'rgba(255, 140, 40, 0.75)');
      grad.addColorStop(1, 'rgba(255, 80, 20, 0)');
      ctx.fillStyle = grad;
      circle(hearth.x, hearth.y, 60 + flame * 0.4, grad);
      // The flame itself: three tongues that never sit still.
      ctx.fillStyle = '#ff8c2e';
      ctx.beginPath();
      ctx.moveTo(hearth.x - 12, hearth.y + 6);
      ctx.quadraticCurveTo(hearth.x - 8 + flick, hearth.y - h, hearth.x, hearth.y - h - 6);
      ctx.quadraticCurveTo(hearth.x + 8 - flick, hearth.y - h * 0.7, hearth.x + 12, hearth.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.moveTo(hearth.x - 6, hearth.y + 6);
      ctx.quadraticCurveTo(hearth.x - 3, hearth.y - h * 0.55, hearth.x, hearth.y - h * 0.75);
      ctx.quadraticCurveTo(hearth.x + 3, hearth.y - h * 0.5, hearth.x + 6, hearth.y + 6);
      ctx.closePath();
      ctx.fill();
      if (hearth.surgeTimer > 0) {
        ctx.strokeStyle = `rgba(255, 200, 90, ${0.5 + 0.4 * Math.sin(time * 14)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(hearth.x, hearth.y, 44 + Math.sin(time * 14) * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // A dead hearth is a black pit with cold smoke.
      ctx.fillStyle = 'rgba(120, 120, 130, 0.5)';
      ctx.font = '11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('the fire is out', hearth.x, hearth.y - 34);
    }
    // Cookpot hangs over the fire once built.
    if (state.build.hasCookpot) {
      ctx.fillStyle = '#2b2b30';
      ctx.beginPath();
      ctx.ellipse(state.build.cookpotX, state.build.cookpotY, 14, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2b2b30';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(state.build.cookpotX - 12, state.build.cookpotY - 4);
      ctx.lineTo(hearth.x - 10, hearth.y - 26);
      ctx.moveTo(state.build.cookpotX + 12, state.build.cookpotY - 4);
      ctx.lineTo(hearth.x + 10, hearth.y - 26);
      ctx.stroke();
    }
  }

  function drawBuilds(state, time) {
    for (const l of state.build.lanterns) {
      const fl = 0.7 + 0.3 * Math.sin(time * 6 + l.flicker);
      const grad = ctx.createRadialGradient(l.x, l.y - 18, 2, l.x, l.y - 18, CONFIG.lanternRadius * 0.7);
      grad.addColorStop(0, `rgba(255, 200, 100, ${0.35 * fl})`);
      grad.addColorStop(1, 'rgba(255, 160, 50, 0)');
      ctx.fillStyle = grad;
      circle(l.x, l.y - 18, CONFIG.lanternRadius * 0.7, grad);
      ctx.fillStyle = '#4a2f1c';
      ctx.fillRect(l.x - 3, l.y - 20, 6, 24);
      ctx.fillStyle = '#ffd76a';
      circle(l.x, l.y - 24, 7 + fl * 2, '#ffd76a');
      ctx.fillStyle = '#8a5a20';
      ctx.fillRect(l.x - 9, l.y - 32, 18, 4);
    }
    for (const f of state.build.fences) {
      if (f.health <= 0) continue;
      ctx.strokeStyle = '#5a3d22';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(f.x - 18, f.y - 10);
      ctx.lineTo(f.x + 18, f.y - 10);
      ctx.moveTo(f.x - 18, f.y + 2);
      ctx.lineTo(f.x + 18, f.y + 2);
      ctx.stroke();
      ctx.strokeStyle = '#7a5228';
      ctx.lineWidth = 3;
      for (const px of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.moveTo(f.x + px, f.y - 16);
        ctx.lineTo(f.x + px, f.y + 8);
        ctx.stroke();
      }
      if (f.health < f.maxHealth) {
        bar(f.x - 18, f.y - 26, 36, 5, f.health / f.maxHealth, '#c98a4a');
      }
    }
  }

  function drawPlayer(state, time) {
    const p = state.player;
    const bob = p.moving ? Math.sin(p.walkPhase) * 2 : Math.sin(time * 2) * 1;
    const flash = p.hitFlash > 0;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 14, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cloak: the keeper's deep-green travelling cloak.
    ctx.fillStyle = flash ? '#ffdddd' : '#2e5d43';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 18 + bob * 0.4);
    ctx.quadraticCurveTo(p.x - 15, p.y + 4, p.x - 12, p.y + 15);
    ctx.lineTo(p.x + 12, p.y + 15);
    ctx.quadraticCurveTo(p.x + 15, p.y + 4, p.x, p.y - 18 + bob * 0.4);
    ctx.closePath();
    ctx.fill();
    // Hood and face in the lantern-light.
    ctx.fillStyle = flash ? '#ffdddd' : '#24493a';
    circle(p.x, p.y - 14 + bob * 0.4, 10, flash ? '#ffdddd' : '#24493a');
    ctx.fillStyle = '#f3d9a4';
    circle(p.x + Math.cos(p.angle) * 3, p.y - 14 + Math.sin(p.angle) * 3 + bob * 0.4, 5.5, '#f3d9a4');
    // The keeper's lantern swings at the hip.
    const lx = p.x - Math.cos(p.angle) * 12;
    const ly = p.y + 12;
    ctx.strokeStyle = '#8a5a20';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - 8, p.y + 6);
    ctx.lineTo(lx, ly);
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    circle(lx, ly, 4.5, '#ffd76a');
    // Hatchet swing arc while gathering.
    if (p.swingTimer > 0) {
      const t = 1 - p.swingTimer / CONFIG.gatherSeconds;
      const a0 = p.angle - 1.2 + t * 2.4;
      ctx.strokeStyle = 'rgba(220, 230, 255, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 34, a0 - 0.5, a0 + 0.5);
      ctx.stroke();
    }
    if (p.hasBow) {
      ctx.strokeStyle = '#7a4a22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(p.angle) * 18, p.y + Math.sin(p.angle) * 18, 12, p.angle - 1.1, p.angle + 1.1);
      ctx.stroke();
    }
  }

  function drawWraith(w, time) {
    const flick = Math.sin(time * 7 + w.wobble) * 2;
    // A wraith is smoke with eyes: it has no body to hit, only a will.
    const grad = ctx.createRadialGradient(w.x, w.y, 2, w.x, w.y, w.radius + 14);
    grad.addColorStop(0, w.isBoss ? 'rgba(60, 8, 20, 0.95)' : 'rgba(30, 30, 48, 0.92)');
    grad.addColorStop(0.7, w.isBoss ? 'rgba(120, 10, 30, 0.55)' : 'rgba(50, 50, 80, 0.5)');
    grad.addColorStop(1, 'rgba(20, 20, 36, 0)');
    ctx.fillStyle = grad;
    circle(w.x, w.y, w.radius + 14, grad);
    // Tattered hem.
    ctx.fillStyle = w.isBoss ? '#3d0a16' : '#232338';
    ctx.beginPath();
    ctx.moveTo(w.x - w.radius * 0.8, w.y);
    ctx.quadraticCurveTo(w.x - w.radius, w.y + w.radius * 0.9 + flick, w.x - w.radius * 0.4, w.y + w.radius * 0.8);
    ctx.quadraticCurveTo(w.x, w.y + w.radius + flick, w.x + w.radius * 0.4, w.y + w.radius * 0.8);
    ctx.quadraticCurveTo(w.x + w.radius, w.y + w.radius * 0.9 + flick, w.x + w.radius * 0.8, w.y);
    ctx.closePath();
    ctx.fill();
    // The eyes are the only honest thing about it.
    const ex = Math.cos(w.wobble * 0.4) * 2;
    ctx.fillStyle = w.hitFlash > 0 ? '#ffffff' : w.eyes;
    circle(w.x - 7 + ex, w.y - 4, w.isBoss ? 5 : 3.4, w.hitFlash > 0 ? '#ffffff' : w.eyes);
    circle(w.x + 7 + ex, w.y - 4, w.isBoss ? 5 : 3.4, w.hitFlash > 0 ? '#ffffff' : w.eyes);
    if (w.isBoss) {
      // The Hollow King's crown of cold fire.
      ctx.strokeStyle = '#ff2e4d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.42;
        const r1 = w.radius - 6;
        const r2 = w.radius + 8;
        ctx.moveTo(w.x + Math.cos(a - 0.16) * r1, w.y - 12 + Math.sin(a - 0.16) * r1 * 0.4);
        ctx.lineTo(w.x + Math.cos(a) * r2, w.y - 12 + Math.sin(a) * r2 * 0.4 - 8);
        ctx.lineTo(w.x + Math.cos(a + 0.16) * r1, w.y - 12 + Math.sin(a + 0.16) * r1 * 0.4);
      }
      ctx.stroke();
      bar(w.x - 46, w.y - w.radius - 22, 92, 7, Math.max(0, w.health / w.maxHealth), '#ff2e4d');
      text('THE HOLLOW KING', w.x, w.y - w.radius - 34, 13, '#ffb3c0', 'center');
    } else if (w.health < w.maxHealth) {
      bar(w.x - 16, w.y - w.radius - 12, 32, 4, Math.max(0, w.health / w.maxHealth), '#bfe9ff');
    }
  }

  function drawArrows(state) {
    for (const a of state.arrows) {
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(a.x - a.vx * 0.02, a.y - a.vy * 0.02);
      ctx.lineTo(a.x, a.y);
      ctx.stroke();
      ctx.fillStyle = '#ffdf8a';
      circle(a.x, a.y, 3, '#ffdf8a');
    }
  }

  // --- night, weather and light -----------------------------------------
  // The night veil lives on its own offscreen canvas: the veil darkens the
  // whole view, then holes are punched where the lights burn, and the
  // finished veil is laid over the world. (Punching holes on the main
  // canvas would erase the world itself.)
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = W;
  lightCanvas.height = H;
  const lctx = lightCanvas.getContext('2d');

  function drawNightAndLight(state, cam, time) {
    const darkness = state.darkness; // 0 = full day, 1 = deep night
    if (darkness <= 0.01 && state.world.hearth.flame <= 0) return;
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, W, H);
    lctx.fillStyle = `rgba(6, 8, 24, ${0.62 * darkness})`;
    lctx.fillRect(0, 0, W, H);
    if (state.world.hearth.flame > 0 || state.build.lanterns.length > 0) {
      lctx.globalCompositeOperation = 'destination-out';
      const hr = state.world.hearthLightRadius(0);
      const hx = state.world.hearth.x - cam.x;
      const hy = state.world.hearth.y - cam.y;
      let g = lctx.createRadialGradient(hx, hy, 10, hx, hy, hr);
      g.addColorStop(0, 'rgba(0,0,0,0.96)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.75)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(hx, hy, hr, 0, Math.PI * 2);
      lctx.fill();
      for (const l of state.build.lanterns) {
        const lx = l.x - cam.x;
        const ly = l.y - 18 - cam.y;
        g = lctx.createRadialGradient(lx, ly, 4, lx, ly, CONFIG.lanternRadius);
        g.addColorStop(0, 'rgba(0,0,0,0.9)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = g;
        lctx.beginPath();
        lctx.arc(lx, ly, CONFIG.lanternRadius, 0, Math.PI * 2);
        lctx.fill();
      }
      // The keeper's own lantern light follows them.
      const p = state.player;
      const px = p.x - cam.x;
      const py = p.y - cam.y;
      g = lctx.createRadialGradient(px, py, 6, px, py, 110);
      g.addColorStop(0, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(px, py, 110, 0, Math.PI * 2);
      lctx.fill();
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(lightCanvas, 0, 0);
    ctx.restore();
  }

  function drawMist(state, cam, time) {
    for (const m of state.world.motes) {
      if (m.x < cam.x - 80 || m.x > cam.x + W + 80 || m.y < cam.y - 80 || m.y > cam.y + H + 80) continue;
      const a = 0.028 + 0.022 * Math.sin(time * 0.6 + m.phase);
      ctx.fillStyle = `rgba(200, 210, 235, ${a})`;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y, m.r * 0.8, m.r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.isNight) {
      for (const f of state.world.fireflies) {
        if (f.x < cam.x || f.x > cam.x + W || f.y < cam.y || f.y > cam.y + H) continue;
        const a = 0.25 + 0.55 * Math.max(0, Math.sin(f.phase * 2));
        ctx.fillStyle = `rgba(190, 255, 170, ${a})`;
        circle(f.x, f.y, 2, `rgba(190, 255, 170, ${a})`);
      }
    }
  }

  function drawFloaters(state) {
    for (const f of state.floaters) {
      const a = Math.max(0, 1 - f.age / f.life);
      text(f.text, f.x, f.y - f.age * 34, 15, `rgba(255, 235, 180, ${a})`, 'center', 'bold Georgia, serif');
    }
  }

  function drawPlacingGhost(state) {
    if (!state.build.placing) return;
    const item = BUILD_ITEMS.find((b) => b.id === state.build.placing);
    if (!item) return;
    const x = state.input.aimX;
    const y = state.input.aimY;
    ctx.globalAlpha = 0.65;
    if (item.id === 'lanternTotem') {
      ctx.fillStyle = '#ffd76a';
      circle(x, y - 24, 9, '#ffd76a');
      ctx.fillStyle = '#4a2f1c';
      ctx.fillRect(x - 3, y - 20, 6, 24);
    } else if (item.id === 'thornFence') {
      ctx.strokeStyle = '#c98a4a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x - 18, y - 8);
      ctx.lineTo(x + 18, y - 8);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255, 215, 106, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.stroke();
    text(`${item.name} — click to place, right-click / Esc to cancel`, x, y + 40, 13, '#ffe9b0', 'center');
  }

  // --- HUD ----------------------------------------------------------------
  function drawHud(state) {
    const p = state.player;
    const inv = state.inventory;
    // HUD coordinates are screen coordinates: no camera translation here.
    ctx.save();
    // Top-left: the keeper's own body — health, hunger, the hearth's flame.
    ctx.fillStyle = 'rgba(8, 10, 20, 0.72)';
    ctx.fillRect(14, 12, 300, 108);
    ctx.strokeStyle = 'rgba(255, 200, 100, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(14.5, 12.5, 300, 108);
    text('❤  HEALTH', 24, 30, 13, '#ff8f8f', 'left', 'bold Georgia, serif');
    bar(24, 40, 190, 12, p.health / p.maxHealth, p.health < 30 ? '#e23b3b' : '#c94f4f');
    text(`${Math.ceil(p.health)} / ${p.maxHealth}`, 220, 46, 12, '#f3e6c8');
    text('🍗  HUNGER', 24, 66, 13, '#ffcf7d', 'left', 'bold Georgia, serif');
    bar(24, 76, 190, 12, p.hunger / CONFIG.playerMaxHunger, p.hunger < 25 ? '#e08a2e' : '#d8a24a');
    text(`${Math.ceil(p.hunger)}`, 220, 82, 12, '#f3e6c8');
    const flameFrac = state.world.hearth.flame / CONFIG.hearthMaxFlame;
    const flameColor = state.world.hearth.flame <= 0 ? '#555' : state.world.hearth.flame <= CONFIG.hearthLowFlame ? '#ff5a3c' : '#ff8c2e';
    text('🔥  HEARTH', 24, 102, 13, '#ffb347', 'left', 'bold Georgia, serif');
    bar(24, 112, 190, 10, flameFrac, flameColor);
    text(state.world.hearth.flame <= 0 ? 'OUT!' : `${Math.ceil(state.world.hearth.flame)}`, 220, 117, 12, '#f3e6c8');

    // Top-centre: the day, the hour, and the rank you have earned.
    const rank = CONFIG.ranks[p.rank];
    text(`DAY ${state.day}`, W / 2, 26, 22, '#ffe9b0', 'center', 'bold Georgia, serif');
    text(state.isNight ? '— NIGHT —' : '— DAY —', W / 2, 52, 14, state.isNight ? '#9db4ff' : '#ffd76a', 'center');
    // Time dial: a small sun/moon arc across the top.
    const dayFrac = state.timeOfDay; // 0..1 across the whole day+night
    const dialX = W / 2 - 90 + dayFrac * 180;
    const dialY = 78 - Math.sin(dayFrac * Math.PI) * 16;
    ctx.strokeStyle = 'rgba(255, 233, 176, 0.6)';
    ctx.beginPath();
    ctx.arc(W / 2, 82, 90, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = state.isNight ? '#dfe8ff' : '#ffd76a';
    circle(dialX, dialY, 8, state.isNight ? '#dfe8ff' : '#ffd76a');
    text(`Rank: ${rank.name}  •  XP ${p.xp}  •  Score ${p.score}`, W / 2, 106, 13, '#cfe0ff', 'center');

    // Top-right: relics carried.
    if (p.relics.length > 0) {
      text('RELICS', W - 24, 26, 12, '#bfe9ff', 'right', 'bold Georgia, serif');
      p.relics.forEach((r, i) => {
        const def = CONFIG.relics[r];
        text(`✦ ${def ? def.name : r}`, W - 24, 46 + i * 18, 12, '#cfe0ff', 'right');
      });
    }

    // Bottom: the pack — what you carry, and what it costs to spend it.
    const slotW = 92;
    const totalW = INVENTORY_SLOTS.length * slotW + 20;
    const bx = (W - totalW) / 2;
    const by = H - 64;
    ctx.fillStyle = 'rgba(8, 10, 20, 0.72)';
    ctx.fillRect(bx, by, totalW, 52);
    ctx.strokeStyle = 'rgba(255, 200, 100, 0.5)';
    ctx.strokeRect(bx + 0.5, by + 0.5, totalW, 52);
    INVENTORY_SLOTS.forEach((s, i) => {
      const x = bx + 10 + i * slotW;
      text(`${s.icon} ${s.label}`, x, by + 15, 12, '#e8dcc0', 'left');
      text(`× ${inv[s.key]}`, x, by + 36, 16, '#ffffff', 'left', 'bold Georgia, serif');
      if (s.hotkey) text(`[${s.hotkey}]`, x + slotW - 26, by + 36, 11, '#9db4ff', 'left');
    });

    // Hints line, contextual: the game teaches by naming the next move.
    let hint = '';
    if (state.nearResource) hint = `Press SPACE to ${state.nearResource.kind === 'tree' ? 'chop' : state.nearResource.kind === 'rock' ? 'mine' : 'gather'} — ${state.nearResource.kind}`;
    else if (state.nearHearth) hint = 'Press E to feed the hearth (1 emberwood)  •  F for Ember Surge  •  B to build';
    else if (state.isNight) hint = 'Night: stay in the light — wraiths fear the hearth and the lanterns';
    else hint = 'WASD move  •  SPACE gather  •  E feed hearth  •  B build  •  Q eat stew';
    text(hint, W / 2, H - 78, 13, 'rgba(240, 230, 200, 0.85)', 'center');

    // Messages: the vale talks back in one line at a time.
    if (state.message && state.messageTimer > 0) {
      text(state.message, W / 2, 140, 16, '#ffe9b0', 'center', 'bold Georgia, serif');
    }
    if (state.bossActive) {
      text('🌑  THE HOLLOW KING WALKS THE VALE  🌑', W / 2, 164, 15, '#ff8fa3', 'center', 'bold Georgia, serif');
    }
    ctx.restore();
  }

  function drawBuildMenu(state) {
    // Screen coordinates: no camera translation here.
    ctx.save();
    ctx.fillStyle = 'rgba(5, 6, 14, 0.82)';
    ctx.fillRect(W / 2 - 260, H / 2 - 190, 520, 380);
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 2;
    ctx.strokeRect(W / 2 - 260, H / 2 - 190, 520, 380);
    text('— BUILD —', W / 2, H / 2 - 162, 20, '#ffb347', 'center', 'bold Georgia, serif');
    text('Spend what you gathered to answer the night.', W / 2, H / 2 - 136, 13, '#cfe0ff', 'center');
    BUILD_ITEMS.forEach((item, i) => {
      const y = H / 2 - 104 + i * 62;
      const afford = Object.entries(item.cost).every(([k, v]) => (state.inventory[k] ?? 0) >= v);
      ctx.fillStyle = afford ? 'rgba(255, 200, 100, 0.12)' : 'rgba(255, 255, 255, 0.04)';
      ctx.fillRect(W / 2 - 240, y, 480, 52);
      text(`[${item.hotkey}]  ${item.name}`, W / 2 - 228, y + 14, 16, afford ? '#ffe9b0' : '#8a8a9a', 'left', 'bold Georgia, serif');
      text(item.desc, W / 2 - 228, y + 36, 12, '#cfe0ff', 'left');
      const cost = Object.entries(item.cost).map(([k, v]) => `${v} ${k}`).join(' + ') || 'free';
      text(cost, W / 2 + 228, y + 14, 12, afford ? '#9fe08a' : '#e08a8a', 'right');
    });
    text('Press 1–4 to build, B or Esc to close. Cookpot lets you cook stew at the hearth (C).', W / 2, H / 2 + 158, 12, '#9db4ff', 'center');
    ctx.restore();
  }

  function drawTitle(state, time) {
    // Screen coordinates: no camera translation here.
    ctx.save();
    ctx.fillStyle = 'rgba(5, 6, 14, 0.55)';
    ctx.fillRect(0, 0, W, H);
    const pulse = 0.75 + 0.25 * Math.sin(time * 2.2);
    text('EMBERFALL VALE', W / 2, H / 2 - 150, 58, `rgba(255, 179, 71, ${pulse})`, 'center', 'bold Georgia, serif');
    text('a survival game of the last hearth-fire', W / 2, H / 2 - 104, 18, '#e8dcc0', 'center', 'italic Georgia, serif');
    text('By day, gather emberwood, flint, moonherb and berries.', W / 2, H / 2 - 56, 16, '#f3e6c8', 'center');
    text('By night the wraiths come — and only the hearth’s light holds them back.', W / 2, H / 2 - 30, 16, '#f3e6c8', 'center');
    text('Feed the fire. Build lanterns. Survive five nights.', W / 2, H / 2 - 4, 16, '#ffe9b0', 'center', 'bold Georgia, serif');
    text('On the fifth night, the Hollow King walks.', W / 2, H / 2 + 24, 15, '#ff8fa3', 'center', 'italic Georgia, serif');
    text('WASD move  •  mouse aim  •  SPACE gather  •  E feed hearth  •  F Ember Surge', W / 2, H / 2 + 66, 14, '#cfe0ff', 'center');
    text('B build  •  Q eat stew  •  C cook (needs Cookpot)  •  P pause  •  M mute', W / 2, H / 2 + 90, 14, '#cfe0ff', 'center');
    text('— CLICK TO BEGIN —', W / 2, H / 2 + 140, 20, '#ffd76a', 'center', 'bold Georgia, serif');
    text('Hearthbond: your health is tied to the hearth’s flame. Keep it burning.', W / 2, H / 2 + 176, 13, '#9db4ff', 'center', 'italic Georgia, serif');
    ctx.restore();
  }

  function drawGameOver(state) {
    // Screen coordinates: no camera translation here.
    ctx.save();
    ctx.fillStyle = 'rgba(5, 6, 14, 0.78)';
    ctx.fillRect(0, 0, W, H);
    if (state.victory) {
      text('THE VALE ENDURES', W / 2, H / 2 - 90, 46, '#ffd76a', 'center', 'bold Georgia, serif');
      text('The Hollow King is unmade, and the hearth burns on.', W / 2, H / 2 - 44, 17, '#e8dcc0', 'center', 'italic Georgia, serif');
    } else {
      text('THE FIRE WENT OUT', W / 2, H / 2 - 90, 46, '#ff8fa3', 'center', 'bold Georgia, serif');
      text('The wraiths close in as the last ember dies.', W / 2, H / 2 - 44, 17, '#e8dcc0', 'center', 'italic Georgia, serif');
    }
    text(`You survived ${state.player.nightsSurvived} night${state.player.nightsSurvived === 1 ? '' : 's'}  •  ${state.player.wraithsSlain} wraiths banished  •  ${state.player.crafted} things built`, W / 2, H / 2 + 6, 16, '#f3e6c8', 'center');
    text(`Score: ${state.player.score}`, W / 2, H / 2 + 40, 20, '#ffe9b0', 'center', 'bold Georgia, serif');
    text('Press R to begin a new vale', W / 2, H / 2 + 90, 15, '#cfe0ff', 'center');
    ctx.restore();
  }

  function drawPaused(state) {
    // Screen coordinates: no camera translation here.
    ctx.save();
    ctx.fillStyle = 'rgba(5, 6, 14, 0.6)';
    ctx.fillRect(0, 0, W, H);
    text('PAUSED', W / 2, H / 2 - 10, 40, '#ffe9b0', 'center', 'bold Georgia, serif');
    text('Press P to return to the vale', W / 2, H / 2 + 32, 15, '#cfe0ff', 'center');
    ctx.restore();
  }

  // --- the frame ----------------------------------------------------------
  function draw(state, time) {
    const cam = state.camera;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.translate(-cam.x, -cam.y);
    drawGround(state, cam);
    for (const r of state.world.resources) drawResource(r, time);
    drawBuilds(state, time);
    drawHearth(state, time);
    for (const w of state.wraiths) if (!w.dead) drawWraith(w, time);
    drawArrows(state);
    drawPlayer(state, time);
    drawMist(state, cam, time);
    drawFloaters(state);
    drawPlacingGhost(state);
    ctx.restore();

    drawNightAndLight(state, cam, time);
    if (state.phase === 'playing' || state.phase === 'over') drawHud(state);
    if (state.build.buildMenuOpen && state.phase === 'playing') drawBuildMenu(state);
    if (state.phase === 'title') drawTitle(state, time);
    if (state.phase === 'over') drawGameOver(state);
    if (state.phase === 'paused') drawPaused(state);
  }

  return { draw, canvas, ctx };
}
