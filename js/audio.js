// Three buses (music, ambience, effects). Levels raised from the brief's starting mix after the
// first phone test (too quiet on a phone speaker). iOS keeps audio locked until a touch, so music
// and ambience asked for earlier wait and start on unlock. Music can rotate through a playlist.
const LEVEL_DB = { music: -12, ambience: -18, effects: -8 };
const DUCK = 0.6, DUCK_TIME = 0.3;
const db = d => Math.pow(10, d / 20);

export function createAudio(settings, makeCtx = () => new (globalThis.AudioContext || globalThis.webkitAudioContext)(),
                            fetcher = (u) => fetch(u), base = 'assets/audio/') {
  let ctx = null;
  try { ctx = makeCtx(); } catch { ctx = null; }
  const levels = { music: settings.music ?? 1, ambience: settings.ambience ?? 1, effects: settings.effects ?? 1 };
  const buses = {};
  const cache = new Map();
  const loops = {};               // bus -> current source
  const pending = {};             // bus -> name asked for before unlock
  let unlocked = false, ducked = false;
  let list = null, idx = 0, opts = { repeats: 2, fade: 2.5 }, timer = null, current = null;

  const target = bus => db(LEVEL_DB[bus]) * levels[bus] * (bus === 'music' && ducked ? DUCK : 1);
  if (ctx) for (const bus of Object.keys(LEVEL_DB)) {
    const g = ctx.createGain(); g.gain.value = target(bus); g.connect(ctx.destination); buses[bus] = g;
  }

  function load(name) {
    if (!cache.has(name)) {
      cache.set(name, fetcher(`${base}${name}.m4a`)
        .then(r => r.arrayBuffer()).then(ab => ctx.decodeAudioData(ab))
        .catch(() => { cache.delete(name); return null; }));
    }
    return cache.get(name);
  }

  // Loops are keyed by layer ('ambience', 'season', ...); extra layers play on the ambience bus.
  function startLoop(key, name) {
    if (!name) { try { loops[key]?.stop(); } catch {} loops[key] = null; return; }
    load(name).then(buf => {
      if (!buf) return;
      try { loops[key]?.stop(); } catch {}
      const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(buses[key] || buses.ambience); s.start();
      loops[key] = s;
    });
  }

  // Music plays through its own gain node so tracks can crossfade.
  function playTrack(name) {
    clearTimeout(timer);
    load(name).then(buf => {
      if (!buf || !list || list[idx] !== name) return;
      const now = ctx.currentTime, g = ctx.createGain(), src = ctx.createBufferSource();
      g.gain.value = opts.fade ? 0 : 1; g.connect(buses.music);
      src.buffer = buf; src.loop = true; src.connect(g); src.start();
      if (opts.fade) g.gain.linearRampToValueAtTime(1, now + opts.fade);
      const old = current; current = { src, g };
      if (old) {
        try { old.g.gain.cancelScheduledValues(now); old.g.gain.setValueAtTime(old.g.gain.value, now); old.g.gain.linearRampToValueAtTime(0, now + (opts.fade || 0.01)); } catch {}
        setTimeout(() => { try { old.src.stop(); } catch {} }, (opts.fade || 0) * 1000 + 50);
      }
      // Short loops (under a minute) play `repeats` times; full songs play once.
      const times = buf.duration < 60 ? opts.repeats : 1;
      if (Number.isFinite(buf.duration) && list.length > 1) timer = setTimeout(next, buf.duration * times * 1000 - opts.fade * 500);
    });
  }
  function next() { if (!list) return; idx = (idx + 1) % list.length; playTrack(list[idx]); }

  function playLoop(bus, name) {
    if (!ctx) return;
    if (!unlocked) { pending[bus] = name; return; }
    startLoop(bus, name);
  }

  return {
    buses,
    async unlockAudio() {
      if (!ctx || unlocked) return;
      // Inside the tap: play one silent sample (older iOS needs it), then resume.
      try { const b = ctx.createBuffer(1, 1, 22050), src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination); src.start(0); } catch {}
      try { await ctx.resume(); } catch {}
      unlocked = true;
      for (const [bus, name] of Object.entries(pending)) {
        if (bus === 'music') playTrack(name); else startLoop(bus, name);
      }
      for (const k of Object.keys(pending)) delete pending[k];
    },
    playSfx(name, bus = 'effects') {
      if (!ctx || !unlocked) return;   // a click arriving late would feel wrong; drop it
      load(name).then(buf => {
        if (!buf) return;
        const s = ctx.createBufferSource(); s.buffer = buf; s.connect(buses[bus] || buses.effects); s.start();
      });
    },
    playMusic(name) { this.playPlaylist([name]); },
    playPlaylist(names, o = {}) {
      if (!ctx) return;
      list = [...names]; idx = 0; opts = { ...opts, ...o };
      if (!unlocked) { pending.music = list[0]; return; }
      playTrack(list[0]);
    },
    nextTrack: () => next(),
    playAmbience(name) { playLoop('ambience', name); },
    playLayer(key, name) {
      if (!ctx) return;
      if (!unlocked) { if (name) pending[key] = name; else delete pending[key]; return; }
      startLoop(key, name);
    },
    preload(names) { if (ctx) names.forEach(load); },
    setBus(bus, level) {
      levels[bus] = level;
      if (buses[bus]) buses[bus].gain.value = target(bus);
    },
    duck(on) {
      ducked = !!on;
      if (!ctx) return;
      const g = buses.music.gain;
      g.cancelScheduledValues(ctx.currentTime);
      g.setValueAtTime(g.value, ctx.currentTime);
      g.linearRampToValueAtTime(target('music'), ctx.currentTime + DUCK_TIME);
    },
  };
}

// Game-wide instance.
let audio = createAudio({}, () => { throw new Error('not initialised'); });
export function initAudio(settings) { audio = createAudio(settings); return audio; }
export const unlockAudio = () => audio.unlockAudio();
export const playSfx = (n, bus) => audio.playSfx(n, bus);
export const playMusic = n => audio.playMusic(n);
export const playPlaylist = (n, o) => audio.playPlaylist(n, o);
export const playAmbience = n => audio.playAmbience(n);
export const playLayer = (k, n) => audio.playLayer(k, n);
export const setBus = (b, l) => audio.setBus(b, l);
export const duck = on => audio.duck(on);
export const preloadAudio = names => audio.preload(names);
