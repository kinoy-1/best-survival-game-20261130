// Emberfall Vale — procedural sound. Every sound the vale makes is
// synthesised with WebAudio at run time: no audio files ship with the game.
// The hearth crackles, the hatchet thocks, wraiths hiss, and a low drone
// pad follows the day into night. Nothing plays before the first gesture.

export function createAudio() {
  let ctx = null;
  let master = null;
  let padNodes = null;
  let crackleTimer = 0;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function resume() {
    if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freq, dur, type, vol, slideTo = null, delay = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, type = 'bandpass', delay = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur);
  }

  // The ambient pad: two detuned low oscillators through a slow filter.
  // Day is a warm major hum; night drops a semitone and darkens.
  function startPad(isNight) {
    if (!ctx || padNodes) return;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const o3 = ctx.createOscillator();
    o1.type = 'sine';
    o2.type = 'sine';
    o3.type = 'triangle';
    o1.frequency.value = isNight ? 55 : 65.41; // A1 / C2
    o2.frequency.value = isNight ? 82.41 : 98; // E2 / G2
    o3.frequency.value = isNight ? 110 : 130.81; // A2 / C3
    const g = ctx.createGain();
    g.gain.value = 0.045;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = isNight ? 320 : 640;
    o1.connect(filter);
    o2.connect(filter);
    o3.connect(filter);
    filter.connect(g);
    g.connect(master);
    o1.start();
    o2.start();
    o3.start();
    padNodes = { o1, o2, o3, g, filter };
  }

  function setPadNight(isNight) {
    if (!padNodes || !ctx) return;
    const t = ctx.currentTime;
    padNodes.o1.frequency.linearRampToValueAtTime(isNight ? 55 : 65.41, t + 2);
    padNodes.o2.frequency.linearRampToValueAtTime(isNight ? 82.41 : 98, t + 2);
    padNodes.o3.frequency.linearRampToValueAtTime(isNight ? 110 : 130.81, t + 2);
    padNodes.filter.frequency.linearRampToValueAtTime(isNight ? 320 : 640, t + 2);
  }

  function stopPad() {
    if (!padNodes) return;
    try {
      padNodes.o1.stop();
      padNodes.o2.stop();
      padNodes.o3.stop();
    } catch { /* already stopped */ }
    padNodes = null;
  }

  const api = {
    unlock() {
      resume();
      startPad(false);
    },
    setNight(isNight) {
      if (ctx) setPadNight(isNight);
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() {
      return muted;
    },
    chop() {
      tone(180, 0.09, 'square', 0.16, 70);
      noise(0.06, 0.12, 900, 'lowpass');
    },
    mine() {
      tone(1200, 0.05, 'square', 0.1, 500);
      noise(0.05, 0.14, 2400, 'highpass');
    },
    pickup() {
      tone(660, 0.09, 'sine', 0.16, 990);
      tone(990, 0.12, 'sine', 0.12, 1320, 0.06);
    },
    craft() {
      tone(392, 0.12, 'triangle', 0.18, 523);
      tone(523, 0.14, 'triangle', 0.16, 784, 0.08);
      tone(784, 0.2, 'triangle', 0.14, 1046, 0.16);
    },
    eat() {
      tone(300, 0.08, 'sine', 0.14, 420);
      tone(420, 0.08, 'sine', 0.12, 300, 0.09);
    },
    hurt() {
      tone(160, 0.22, 'sawtooth', 0.2, 60);
      noise(0.18, 0.16, 500, 'lowpass');
    },
    wraithDie() {
      tone(440, 0.4, 'sawtooth', 0.12, 55);
      noise(0.4, 0.14, 1600, 'bandpass');
    },
    wraithHiss() {
      noise(0.5, 0.07, 3200, 'highpass');
    },
    surge() {
      noise(0.7, 0.28, 700, 'bandpass');
      tone(98, 0.7, 'sine', 0.22, 392);
      tone(196, 0.6, 'triangle', 0.12, 784, 0.1);
    },
    feedHearth() {
      noise(0.25, 0.16, 1200, 'bandpass');
      tone(220, 0.25, 'sine', 0.14, 440);
    },
    build() {
      tone(262, 0.1, 'triangle', 0.16, 330);
      tone(330, 0.12, 'triangle', 0.16, 392, 0.07);
      noise(0.08, 0.1, 800, 'lowpass', 0.05);
    },
    rankUp() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, f, i * 0.09));
    },
    bossRoar() {
      tone(65, 1.1, 'sawtooth', 0.26, 40);
      noise(1.0, 0.2, 300, 'lowpass');
    },
    dawn() {
      [392, 523, 659].forEach((f, i) => tone(f, 0.3, 'sine', 0.1, f * 1.5, i * 0.12));
    },
    gameOver() {
      [330, 262, 196, 131].forEach((f, i) => tone(f, 0.4, 'triangle', 0.16, f * 0.9, i * 0.22));
    },
    // Called every frame: the hearth crackles while you stand near it.
    updateCrackle(dt, nearHearth, flame) {
      if (!ctx || muted || !nearHearth || flame <= 0) return;
      crackleTimer -= dt;
      if (crackleTimer <= 0) {
        crackleTimer = 0.12 + Math.random() * 0.3;
        noise(0.05 + Math.random() * 0.05, 0.03 + (flame / 100) * 0.05, 1800 + Math.random() * 1200, 'bandpass');
      }
    },
    dispose() {
      stopPad();
      if (ctx) ctx.close().catch(() => {});
      ctx = null;
    },
  };
  return api;
}
