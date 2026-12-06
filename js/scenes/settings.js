// The wall clock opens settings: volumes, haptics, motion. Changes apply and save at once.
import { h, tapOnce } from '../ui.js';
import { feel, setHapticSettings, setTuning, patternNames } from '../haptics.js';
import { setBus } from '../audio.js';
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
    <button class="book-link" data-open="tuning">Tune each haptic…</button>
    <button class="book-link" data-restore>Restore default settings</button>
    <button class="book-close">Close</button></article></div>`);
  root.append(el);
  requestAnimationFrame(() => el.classList.add('on'));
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
