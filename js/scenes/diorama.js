// The miniature cutaway: the home screen. Physical objects are the only buttons.
import { h, sleep, reducedMotion } from '../ui.js';

const IMG_W = 1290, IMG_H = 2292;
// Hotspots in % of the image.
const SPOTS = {
  desk:     { x: 27, y: 59, w: 22, h: 8,  label: 'The bench' },
  research: { x: 65, y: 52, w: 12, h: 5,  label: 'Research' },
  journal:  { x: 77, y: 42, w: 12, h: 10, label: 'Journal' },
  clock:    { x: 58, y: 45, w: 9,  h: 8,  label: 'Settings' },
};

export function mountDiorama(root, handlers) {
  const world = h(`<div class="world"><img class="backdrop" src="assets/img/bench.jpg" alt="" draggable="false"></div>`);
  root.append(world);
  const spots = {};
  for (const [name, s] of Object.entries(SPOTS)) {
    const el = h(`<button class="spot spot-${name}" aria-label="${s.label}" style="left:${s.x - s.w / 2}%;top:${s.y - s.h / 2}%;width:${s.w}%;height:${s.h}%"></button>`);
    el.addEventListener('click', () => handlers[name]?.());
    world.append(el); spots[name] = el;
  }
  // The envelope is a small drawn object lying on the desk.
  const env = h(`<div class="desk-envelope" style="left:${SPOTS.desk.x - 4}%;top:${SPOTS.desk.y - 2.2}%"><svg viewBox="0 0 40 26"><rect x="1" y="1" width="38" height="24" rx="2" fill="#efe6d0" stroke="#b8a682"/><path d="M1 2 L20 15 L39 2" fill="none" stroke="#b8a682"/><circle cx="20" cy="15" r="4" fill="#5B1F28"/></svg></div>`);
  world.append(env);
  const marker = h(`<div class="diamond-mark"><i></i><span></span></div>`);
  world.append(marker);

  function layout() {
    const vw = root.clientWidth || innerWidth, vh = root.clientHeight || innerHeight;
    const s = Math.max(vw / IMG_W, vh / IMG_H);
    const w = IMG_W * s, hh = IMG_H * s;
    Object.assign(world.style, { width: `${w}px`, height: `${hh}px`, left: `${(vw - w) / 2}px`, top: `${(vh - hh) / 2}px` });
  }
  layout();
  addEventListener('resize', layout);

  return {
    /** Show the envelope and where the gold diamond points. mode: 'envelope' | 'resume' | 'rest' */
    setMode(mode) {
      env.style.display = mode === 'envelope' ? '' : 'none';
      marker.style.display = mode === 'rest' ? 'none' : '';
      marker.style.left = `max(${SPOTS.desk.x}%, 160px)`; marker.style.top = `${SPOTS.desk.y - 6}%`;
      marker.querySelector('span').textContent = mode === 'envelope' ? 'A letter has arrived' : mode === 'resume' ? 'Resume work' : '';
    },
    async glideIn() {
      marker.style.opacity = '0';
      world.style.transformOrigin = `${SPOTS.desk.x}% ${SPOTS.desk.y}%`;
      world.classList.add('zoomed');
      await sleep(reducedMotion() ? 0 : 900);
    },
    async glideOut() {
      world.classList.remove('zoomed');
      await sleep(reducedMotion() ? 0 : 900);
      marker.style.opacity = '';
    },
  };
}
