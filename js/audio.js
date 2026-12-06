// Three buses (music, ambience, effects) at the brief's starting levels. iOS keeps audio
// locked until a touch, so music and ambience asked for earlier wait and start on unlock.
const LEVEL_DB = { music: -18, ambience: -24, effects: -12 };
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

  function startLoop(bus, name) {
    load(name).then(buf => {
      if (!buf) return;
      try { loops[bus]?.stop(); } catch {}
      const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(buses[bus]); s.start();
      loops[bus] = s;
    });
  }

  function playLoop(bus, name) {
    if (!ctx) return;
    if (!unlocked) { pending[bus] = name; return; }
    startLoop(bus, name);
  }

  return {
    buses,
    async unlockAudio() {
      if (!ctx || unlocked) return;
      try { await ctx.resume(); } catch {}
      unlocked = true;
      for (const [bus, name] of Object.entries(pending)) startLoop(bus, name);
      for (const k of Object.keys(pending)) delete pending[k];
    },
    playSfx(name) {
      if (!ctx || !unlocked) return;   // a click arriving late would feel wrong; drop it
      load(name).then(buf => {
        if (!buf) return;
        const s = ctx.createBufferSource(); s.buffer = buf; s.connect(buses.effects); s.start();
      });
    },
    playMusic(name) { playLoop('music', name); },
    playAmbience(name) { playLoop('ambience', name); },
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
export const playSfx = n => audio.playSfx(n);
export const playMusic = n => audio.playMusic(n);
export const playAmbience = n => audio.playAmbience(n);
export const setBus = (b, l) => audio.setBus(b, l);
export const duck = on => audio.duck(on);
export const preloadAudio = names => audio.preload(names);
