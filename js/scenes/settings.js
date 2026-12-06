// The wall clock opens settings: volumes, haptics, motion. Changes apply and save at once.
import { h, tapOnce } from '../ui.js';
import { feel, setHapticSettings, setTuning, patternNames } from '../haptics.js';
import { setBus, playLayer } from '../audio.js';
import { seasonOf, seasonLayer, stoveLayer } from '../seasons.js';
import { weatherFor } from '../weather.js';
import { updateSetting, restoreDefaults } from '../settings-model.js';
import { openTuning } from './tuning.js';

const slider = (key, label, v, max = 1, step = 0.05) =>
  `<label class="row"><span>${label}</span><input type="range" data-key="${key}" min="0" max="${max}" step="${step}" value="${v}"></label>`;
const toggle = (key, label, v) =>
  `<label class="row"><span>${label}</span><input type="checkbox" data-key="${key}" ${v ? 'checked' : ''}></label>`;

export function openSettings(root, store) {
  const s = store.get().settings;
  const el = h(`<div class="book-overlay"><article class="book settings">
    <h3>Settings</h3>
    ${slider('music', 'Music', s.music)}${slider('ambience', 'Rain and garden', s.ambience)}${slider('effects', 'Bench sounds', s.effects)}
    ${toggle('haptics', 'Haptics', s.haptics)}${slider('hapticStrength', 'Haptic strength', s.hapticStrength, 1.5)}
    ${toggle('reducedMotion', 'Reduce motion', s.reducedMotion)}
    <label class="row"><span>Season</span><select data-key="season">${['calendar', 'spring', 'summer', 'autumn', 'winter']
      .map(v => `<option value="${v}" ${s.season === v ? 'selected' : ''}>${v === 'calendar' ? 'Follow the calendar' : v[0].toUpperCase() + v.slice(1)}</option>`).join('')}</select></label>
    <label class="row"><span>Weather</span><select data-key="weather">${[['auto', 'Changes on its own'], ['rain', 'Rainy'], ['wind', 'Windy'], ['clear', 'Clear']]
      .map(([v, l]) => `<option value="${v}" ${s.weather === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <button class="book-link" data-open="tuning">Tune each haptic…</button>
    <button class="book-link" data-restore>Restore default settings</button>
    <button class="book-close">Close</button></article></div>`);
  root.append(el);
  requestAnimationFrame(() => el.classList.add('on'));
  const seasonSel = el.querySelector('select[data-key=season]');
  seasonSel.addEventListener('change', () => {
    store.set(updateSetting(store.get(), 'season', seasonSel.value));
    playLayer('season', seasonLayer(seasonOf(undefined, store.get().settings.season)));
    playLayer('stove', stoveLayer(seasonOf(undefined, store.get().settings.season)));
    feel('snap_guide');
  });
  const weatherSel = el.querySelector('select[data-key=weather]');
  weatherSel.addEventListener('change', () => {
    store.set(updateSetting(store.get(), 'weather', weatherSel.value));
    const st = store.get().settings;
    dispatchEvent(new CustomEvent('watchmaker:weather', { detail: weatherFor(seasonOf(undefined, st.season), st.weather) }));
    feel('snap_guide');
  });
  el.querySelectorAll('input').forEach(inp => inp.addEventListener('input', () => {
    const key = inp.dataset.key, value = inp.type === 'checkbox' ? inp.checked : Number(inp.value);
    store.set(updateSetting(store.get(), key, value));
    const st = store.get().settings;
    if (['music', 'ambience', 'effects'].includes(key)) setBus(key, st[key]);
    if (key === 'haptics' || key === 'hapticStrength') { setHapticSettings(st); feel('snap_guide'); }
    if (key === 'reducedMotion') document.documentElement.classList.toggle('reduce-motion', st.reducedMotion);
  }));
  el.querySelector('[data-open=tuning]').addEventListener('click', () => openTuning(root, store));
  el.querySelector('[data-restore]').addEventListener('click', () => {
    store.set(restoreDefaults(store.get()));
    const st = store.get().settings;
    for (const bus of ['music', 'ambience', 'effects']) setBus(bus, st[bus]);
    for (const n of patternNames()) setTuning(n, { intensityScale: 1, sharpnessShift: 0 });
    setHapticSettings(st);
    document.documentElement.classList.toggle('reduce-motion', st.reducedMotion);
    seasonSel.value = st.season; weatherSel.value = st.weather;
    playLayer('season', seasonLayer(seasonOf(undefined, st.season)));
    playLayer('stove', stoveLayer(seasonOf(undefined, st.season)));
    dispatchEvent(new CustomEvent('watchmaker:weather', { detail: weatherFor(seasonOf(undefined, st.season), st.weather) }));
    el.querySelectorAll('input').forEach(inp => {
      const v = st[inp.dataset.key];
      if (inp.type === 'checkbox') inp.checked = !!v; else inp.value = v;
    });
    feel('stamp');
    const b = el.querySelector('[data-restore]'); b.textContent = 'Defaults restored';
    setTimeout(() => { b.textContent = 'Restore default settings'; }, 1600);
  });
  return tapOnce(el.querySelector('.book-close')).then(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 300); });
}
