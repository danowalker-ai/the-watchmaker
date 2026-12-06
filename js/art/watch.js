// Code-drawn fictional watches. Returns SVG markup strings; every part a repair touches
// carries data-part (and an invisible hit area of at least 44 px at 1:1 display scale).
// viewBox is 0 0 300 560: the watch sits upright with straps running off the top and bottom.
// Where generated photo art exists (photo.js) it replaces the drawn case, dial, hands and backs.
import { photoCircle, photoHand, photoBox, PHOTOS, has, PHOTO_BASE } from './photo.js';

export const PART_NAMES = ['case', 'crown', 'dial', 'screen', 'seconds_hand', 'band', 'release_button', 'strap',
  'spring_bar', 'lug', 'link', 'pin', 'clasp', 'caseback', 'notch', 'movement', 'battery', 'gasket'];

const W = 300, H = 560, CX = 150, CY = 280;
const METAL = {
  steel: ['#e9edee', '#a9b2b5', '#6f797c'], 'brushed steel': ['#d9dddc', '#9aa19f', '#646b69'],
  gold: ['#f3dc93', '#c9a14a', '#8a6a24'], silver: ['#eef1f2', '#b9c0c3', '#7b8387'], graphite: ['#6b7276', '#3d4347', '#202528'],
};
const STRAP = {
  sport_silicone: ['#2d3a3f', '#1c2629'], worn_canvas: ['#6e6a4f', '#4c4935'], black_leather: ['#2a1e1c', '#151010'],
  sport_loop: ['#7E9274', '#56664f'], silicone_rose: ['#C3949A', '#94676d'], leather_tan: ['#a8693f', '#6e4226'],
  leather_honey: ['#b98a4e', '#7d5a2c'], leather_oxblood: ['#5B1F28', '#36111a'], leather_navy: ['#2A3E6B', '#18254a'],
  steel_bracelet: null,
};

let uid = 0;
const metal = (id, name) => {
  const [a, b, c] = METAL[name] || METAL.steel;
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
};
const hit = (x, y, w, h) => `<rect x="${x - Math.max(0, (44 - w) / 2)}" y="${y - Math.max(0, (44 - h) / 2)}" width="${Math.max(w, 44)}" height="${Math.max(h, 44)}" fill="transparent"/>`;
const part = (name, inner, extra = '') => `<g data-part="${name}"${extra}>${inner}</g>`;

function hands(r, color = '#1b2226', sec = '#A4483A') {
  // 10:09:30, the classic resting time
  const hr = `<rect x="${CX - 3}" y="${CY - r * 0.5}" width="6" height="${r * 0.5}" rx="3" fill="${color}" transform="rotate(-55 ${CX} ${CY})"/>`;
  const mn = `<rect x="${CX - 2}" y="${CY - r * 0.78}" width="4" height="${r * 0.78}" rx="2" fill="${color}" transform="rotate(54 ${CX} ${CY})"/>`;
  const s = part('seconds_hand', `<g class="sec" style="transform-origin:${CX}px ${CY}px"><rect x="${CX - 0.9}" y="${CY - r * 0.86}" width="1.8" height="${r * 1.04}" fill="${sec}"/><circle cx="${CX}" cy="${CY}" r="3.5" fill="${sec}"/></g>`);
  return hr + mn + s;
}

function indices(r, color, style) {
  let out = '';
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 - 90) * Math.PI / 180, x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r;
    if (style === 'arabic') {
      const n = i === 0 ? 12 : i;
      out += `<text x="${x.toFixed(1)}" y="${(y + 6).toFixed(1)}" text-anchor="middle" font-family="Futura, 'Avenir Next', sans-serif" font-size="${i % 3 === 0 ? 15 : 10}" font-weight="600" fill="${color}">${n}</text>`;
    } else {
      const len = i % 3 === 0 ? 12 : 7, w = i % 3 === 0 ? 3.2 : 2;
      out += `<rect x="${(CX - w / 2).toFixed(1)}" y="${(CY - r - len / 2).toFixed(1)}" width="${w}" height="${len}" fill="${color}" transform="rotate(${i * 30} ${CX} ${CY})"/>`;
    }
  }
  return out;
}

const STRAP_PHOTO = { leather_honey: 'HoneyLeather', leather_tan: 'HoneyLeather', leather_oxblood: 'OxbloodLeather',
  leather_navy: 'NavyLeather', black_leather: 'BlackLeather', worn_canvas: 'WornCanvas' };

/** Photo strap half: scaled so its lug end is `width` wide, anchored at the lug end. */
function photoStrap(end, kind, width, from, to) {
  const name = `Strap_${STRAP_PHOTO[kind]}_${end === 'top' ? 'Top' : 'Bottom'}`, p = PHOTOS[name];
  if (!STRAP_PHOTO[kind] || !p) return '';
  const k = width / p.bw, w = p.w * k, h = p.h * k;
  const y = end === 'top' ? Math.max(from, to) - h : Math.min(from, to);
  return `<image href="${PHOTO_BASE}${name}.webp" x="${(CX - w / 2).toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}"/>`;
}

function strapPiece(end, kind, width, from, to) {
  const photo = photoStrap(end, kind, width, from, to);
  if (photo) return photo;
  const [a, b] = STRAP[kind] || STRAP.black_leather;
  const x = CX - width / 2, y = Math.min(from, to), h = Math.abs(to - from);
  const holes = end === 'bottom'
    ? [0, 1, 2, 3, 4].map(i => `<ellipse cx="${CX}" cy="${to - 40 - i * 18}" rx="3" ry="4" fill="#0d0f10" opacity=".75"/>`).join('') : '';
  const buckle = end === 'top' ? `<rect x="${x - 4}" y="${y + 6}" width="${width + 8}" height="22" rx="5" fill="none" stroke="#c9ced0" stroke-width="4"/>` : '';
  const stitch = kind.includes('leather') || kind.includes('canvas')
    ? `<rect x="${x + 5}" y="${y + 4}" width="${width - 10}" height="${h - 8}" rx="6" fill="none" stroke="#E6DCC3" stroke-opacity=".35" stroke-dasharray="4 4"/>` : '';
  return `<rect x="${x}" y="${y}" width="${width}" height="${h}" rx="10" fill="url(#st${uid})"/>${stitch}${holes}${buckle}`
    + `<defs><linearGradient id="st${uid}" x1="0" x2="1"><stop offset="0" stop-color="${b}"/><stop offset=".5" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
}

function roundCase(spec, r, m) {
  const lugs = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) =>
    `<path d="M ${CX + sx * (r * 0.62)} ${CY + sy * (r * 0.78)} l ${sx * 4} ${sy * 30} l ${sx * 14} 0 l ${sx * 2} ${sy * -36} z" fill="url(#m${uid})"/>`).join('');
  return part('lug', lugs) + part('case',
    `<circle cx="${CX}" cy="${CY}" r="${r + 8}" fill="url(#m${uid})"/><circle cx="${CX}" cy="${CY}" r="${r + 2}" fill="none" stroke="#000" stroke-opacity=".25"/>`)
    + part('crown', `<rect x="${CX + r + 6}" y="${CY - 9}" width="12" height="18" rx="3" fill="url(#m${uid})"/>`);
}

function dialFor(spec, r) {
  const t = spec.type;
  if (t === 'field') return part('dial', `<circle cx="${CX}" cy="${CY}" r="${r}" fill="#151a1c"/>${indices(r - 16, '#E6DCC3', 'arabic')}<text x="${CX}" y="${CY + 26}" text-anchor="middle" font-family="Futura, sans-serif" font-size="8" letter-spacing="2" fill="#E6DCC3" opacity=".8">HOLLISTER</text>`) + hands(r, '#E6DCC3', '#C17A4A');
  if (t === 'dress') return part('dial', `<circle cx="${CX}" cy="${CY}" r="${r}" fill="#efe6cf"/><circle cx="${CX}" cy="${CY}" r="${r - 4}" fill="none" stroke="#B58E47" stroke-width=".8"/>${indices(r - 10, '#8a6a24')}<text x="${CX}" y="${CY - 22}" text-anchor="middle" font-family="'Iowan Old Style', Georgia, serif" font-size="9" letter-spacing="1.5" fill="#5B1F28">VÉREL</text>`) + hands(r, '#2b2418', '#5B1F28');
  return part('dial', `<circle cx="${CX}" cy="${CY}" r="${r}" fill="url(#d${uid})"/><defs><radialGradient id="d${uid}"><stop offset="0" stop-color="#f6f4ee"/><stop offset="1" stop-color="#cfd3d1"/></radialGradient></defs>${indices(r - 10, '#1F3B3A')}<text x="${CX}" y="${CY - 26}" text-anchor="middle" font-family="'Iowan Old Style', Georgia, serif" font-size="10" letter-spacing="2" fill="#1F3B3A">VÉREL</text><text x="${CX}" y="${CY + 36}" text-anchor="middle" font-family="'Iowan Old Style', Georgia, serif" font-size="6" letter-spacing="1" fill="#1F3B3A" opacity=".7">GENÈVE · 1878</text>`) + hands(r, '#1F3B3A');
}

const img = (name, x, y, w, h, extra = '') =>
  `<image href="${PHOTO_BASE}${name}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" ${extra}/>`;

function bracelet(opts) {
  // Top run: 5 links. Bottom run: 6 links, the last 3 removable (marked with tiny arrows), then the clasp.
  // Uses the photographed link, end piece, clasp and pin where they exist; drawn shapes otherwise.
  const lw = 66, lh = 26, removed = opts.linksRemoved ?? opts.spec?.linksRemoved ?? 0, pinsOut = new Set(opts.pinsOut || []);
  const photo = has('Link_Steel');
  const linkBody = (y, first, flip) => photo
    ? img(first && has('Link_Steel_EndPiece') ? 'Link_Steel_EndPiece' : 'Link_Steel', CX - lw / 2, y, lw, lh - 1,
      flip ? `transform="rotate(180 ${CX} ${y + (lh - 1) / 2})"` : '')
    : `<rect x="${CX - lw / 2}" y="${y}" width="${lw}" height="${lh - 2}" rx="5" fill="url(#m${uid})"/><rect x="${CX - 12}" y="${y}" width="24" height="${lh - 2}" fill="#fff" opacity=".16"/>`;
  let out = '';
  for (let i = 0; i < 5; i++) {
    const y = CY - 88 - (i + 1) * lh;
    out += part('link', linkBody(y, i === 0, true), ` data-run="top" data-i="${i}"`);
  }
  const bottom = 6 - removed;
  for (let i = 0; i < bottom; i++) {
    const y = CY + 86 + i * lh, removable = i >= bottom - (3 - removed) && i < bottom;
    out += part('link', linkBody(y, i === 0, false)
      + (removable ? `<path d="M ${CX - lw / 2 - 12} ${y + 13} l 9 -6 l 0 12 z" fill="#E8C773"/>` : ''), ` data-run="bottom" data-i="${i}" data-removable="${removable}"`);
    if (removable) {
      const pinY = photo ? y + (lh - 1) / 2 : y + 1, out_ = pinsOut.has(i);
      const pinArt = photo && has('Bracelet_Pin')
        ? (out_ ? img('Bracelet_Pin', CX - lw / 2 + 26, pinY - 2, lw, 4) : '') + `<circle cx="${CX + lw / 2 + (out_ ? 26 : 3)}" cy="${pinY}" r="3.5" fill="#d8dde0" stroke="#5d5b57" opacity="${out_ ? 0 : 0.9}"/>`
        : `<circle cx="${CX + lw / 2 + (out_ ? 26 : 3)}" cy="${pinY}" r="4.5" fill="#d8dde0" stroke="#5d5b57"/>`;
      out += part('pin', hit(CX + lw / 2 - 10, pinY - 10, 20, 20) + pinArt, ` data-i="${i}"`);
    }
  }
  const cy = CY + 86 + bottom * lh;
  out += part('clasp', photo && has('Clasp_Closed')
    ? hit(CX - lw / 2, cy, lw, 44) + img('Clasp_Closed', CX - lw / 2 - 3, cy, lw + 6, 44)
    : hit(CX - lw / 2, cy, lw, 34) + `<rect x="${CX - lw / 2 - 2}" y="${cy}" width="${lw + 4}" height="34" rx="7" fill="url(#m${uid})" stroke="#5d5b57" stroke-opacity=".5"/><rect x="${CX - 18}" y="${cy + 12}" width="36" height="10" rx="5" fill="#000" opacity=".18"/>`);
  return out;
}

function smartFront(spec, opts) {
  const round = spec.type === 'smart_round';
  const ends = opts.bandEnds || {};
  const kind = opts.strapKind || spec.strap;
  const on = end => opts.strap !== 'removed' && ends[end] !== 'removed';
  let out = '';
  if (on('top')) out += part('band', strapPiece('top', kind, 66, 0, CY - 70), ' data-end="top"');
  if (on('bottom')) out += part('band', strapPiece('bottom', kind, 66, CY + 70, H), ' data-end="bottom"');
  if (round && has('Head_SmartRound_Front')) {
    out += part('case', photoCircle('Head_SmartRound_Front', CX, CY, 96));
    out += part('screen', `<circle cx="${CX}" cy="${CY}" r="84" fill="transparent"/>${screenFace(round)}`);
  } else if (!round && has('Head_SmartRect_Front')) {
    const p = PHOTOS.Head_SmartRect_Front;
    out += part('case', photoBox('Head_SmartRect_Front', { x: p.sx, y: p.sy, w: p.sw, h: p.sh }, CX - 72, CY - 90, 144, 180));
    out += part('screen', `<rect x="${CX - 72}" y="${CY - 90}" width="144" height="180" rx="36" fill="transparent"/>${screenFace(round)}`);
  } else if (round) {
    out += part('case', `<circle cx="${CX}" cy="${CY}" r="96" fill="url(#m${uid})"/><rect x="${CX + 92}" y="${CY - 14}" width="10" height="28" rx="4" fill="url(#m${uid})"/>`);
    out += part('screen', `<circle cx="${CX}" cy="${CY}" r="84" fill="#05080a"/>${screenFace(round)}`);
  } else {
    out += part('case', `<rect x="${CX - 82}" y="${CY - 100}" width="164" height="200" rx="44" fill="url(#m${uid})"/><rect x="${CX + 80}" y="${CY - 40}" width="9" height="34" rx="4" fill="url(#m${uid})"/><circle cx="${CX + 86}" cy="${CY + 22}" r="7" fill="url(#m${uid})"/>`);
    out += part('screen', `<rect x="${CX - 72}" y="${CY - 90}" width="144" height="180" rx="36" fill="#05080a"/>${screenFace(round)}`);
  }
  for (const [end, y] of [['top', CY - 92], ['bottom', CY + 92]]) {
    if (!on(end)) continue;
    out += part('release_button', hit(CX - 22, y - 7, 44, 14) + `<rect x="${CX - 20}" y="${y - 5}" width="40" height="10" rx="5" fill="#B58E47" opacity=".85"/>`, ` data-end="${end}"`);
  }
  return out;
}

function screenFace(round) {
  // A calm watch face: time, a ring, a heart. Seconds hand reused so the "test" step can sweep it.
  return `<circle cx="${CX}" cy="${CY}" r="64" fill="none" stroke="#2E5D54" stroke-width="7" stroke-dasharray="300 402" transform="rotate(-90 ${CX} ${CY})" opacity=".9"/>`
    + `<text x="${CX}" y="${CY + 12}" text-anchor="middle" font-family="'Avenir Next', 'Helvetica Neue', sans-serif" font-size="38" font-weight="500" fill="#E6DCC3">10:09</text>`
    + `<path d="M ${CX} ${CY + 46} c -9 -8 -14 -12 -14 -18 a 7 7 0 0 1 14 -2 a 7 7 0 0 1 14 2 c 0 6 -5 10 -14 18 z" fill="#C3949A" transform="translate(0 -2) scale(1)" opacity=".9"/>`
    + part('seconds_hand', `<g class="sec" style="transform-origin:${CX}px ${CY}px"><circle cx="${CX}" cy="${CY - 64}" r="4" fill="#E8C773"/></g>`);
}

function roundFront(spec, opts) {
  const r = spec.type === 'dress' ? 62 : 74;
  let out = '';
  if (spec.type === 'steel') out += bracelet({ ...opts, spec });
  else {
    const ends = opts.strapEnds || {}, kind = opts.strapKind || spec.strap, sw = spec.type === 'dress' ? 46 : 56;
    const on = end => opts.strap !== 'removed' && ends[end] !== 'removed';
    if (on('top')) out += part('strap', strapPiece('top', kind, sw, 0, CY - r * 0.78 - 26), ' data-end="top"');
    if (on('bottom')) out += part('strap', strapPiece('bottom', kind, sw, CY + r * 0.78 + 26, H), ' data-end="bottom"');
  }
  const photoDress = spec.type === 'dress' && has('Head_Dress_Front');
  const photoSteel = spec.type === 'steel' && has('Head_Steel_Front');
  out += photoDress ? part('case', photoCircle('Head_Dress_Front', CX, CY, r + 2))
    : photoSteel ? part('case', photoCircle('Head_Steel_Front', CX, CY, r + 8)) : roundCase(spec, r);
  if (spec.type !== 'steel') {
    const sb = opts.springBars || {};
    for (const [end, y] of [['top', CY - r * 0.78 - 20], ['bottom', CY + r * 0.78 + 20]]) {
      if (sb[end] === 'removed') continue;
      out += part('spring_bar', hit(CX - 30, y - 4, 60, 8) + `<rect x="${CX - r * 0.62 - 2}" y="${y - 2.5}" width="${r * 1.24 + 4}" height="5" rx="2.5" fill="#d0d5d7" stroke="#6f797c" stroke-width=".8"/>`, ` data-end="${end}"`);
    }
  }
  if (photoDress) {
    out += photoHand('Hands_Dress_Hour', CX, CY, r * 0.5, -55) + photoHand('Hands_Dress_Minute', CX, CY, r * 0.78, 54)
      + part('seconds_hand', `<g class="sec" style="transform-origin:${CX}px ${CY}px">${photoHand('Hands_Dress_Seconds', CX, CY, r * 0.82, 0)}</g>`);
  } else if (photoSteel) out += hands(r, '#2b3134');
  else out += dialFor(spec, r);
  out += `<circle cx="${CX - r * 0.35}" cy="${CY - r * 0.4}" r="${r * 0.5}" fill="#fff" opacity=".07"/>`; // crystal glint
  if (spec.condition === 'patinated') out += `<circle cx="${CX}" cy="${CY}" r="${r}" fill="#B58E47" opacity=".08"/>`;
  return out;
}

function dressBack(spec, opts) {
  const r = 62;
  let out = roundCase(spec, r).replace('data-part="crown"', 'data-part="crown" transform="scale(-1 1) translate(-300 0)"');
  if (opts.caseback === 'removed') {
    if (has('Back_Dress_Open')) out += part('movement', photoCircle('Back_Dress_Open', CX, CY, r + 8));
    else out += part('movement', `<circle cx="${CX}" cy="${CY}" r="${r}" fill="#cfd3d1"/><circle cx="${CX}" cy="${CY}" r="${r - 6}" fill="none" stroke="#9aa19f" stroke-dasharray="2 3"/>`
      + `<circle cx="${CX + 26}" cy="${CY + 30}" r="5" fill="#A4483A"/><circle cx="${CX - 30}" cy="${CY + 26}" r="3" fill="#b9c0c3" stroke="#6f797c"/><circle cx="${CX - 34}" cy="${CY - 22}" r="3" fill="#b9c0c3" stroke="#6f797c"/>`
      + `<text x="${CX - 12}" y="${CY + 44}" font-family="Georgia, serif" font-size="6" fill="#5d5b57">VÉREL Q-12 · NO JEWELS</text>`);
    if (opts.battery !== 'removed' && has('Battery_Cell')) out += part('battery', hit(CX - 22, CY - 34, 44, 44) + photoCircle('Battery_Cell', CX, CY - 12, 20));
    else if (opts.battery !== 'removed') out += part('battery', hit(CX - 22, CY - 34, 44, 44) + `<circle cx="${CX}" cy="${CY - 12}" r="20" fill="url(#bat${uid})" stroke="#6f797c"/><text x="${CX}" y="${CY - 9}" text-anchor="middle" font-family="'Avenir Next', sans-serif" font-size="8" fill="#3d4347">${opts.batteryLabel || 'SR626'}</text><defs><radialGradient id="bat${uid}"><stop offset="0" stop-color="#f3f5f6"/><stop offset="1" stop-color="#a9b2b5"/></radialGradient></defs>`);
    if (opts.gasket !== 'removed') out += part('gasket', `<circle cx="${CX}" cy="${CY}" r="${r + 3}" fill="none" stroke="${opts.gasketDry ? '#3a3330' : '#1c1a19'}" stroke-width="4" opacity=".9"/>`);
  } else {
    out += part('caseback', has('Back_Dress_Closed')
      ? photoCircle('Back_Dress_Closed', CX, CY, r + 4)
      : `<circle cx="${CX}" cy="${CY}" r="${r + 4}" fill="url(#m${uid})"/><circle cx="${CX}" cy="${CY}" r="${r - 14}" fill="none" stroke="#000" stroke-opacity=".15"/><text x="${CX}" y="${CY + 4}" text-anchor="middle" font-family="'Iowan Old Style', Georgia, serif" font-size="9" letter-spacing="1.2" fill="#5B1F28" opacity=".7">MAISON VÉREL</text>`);
    out += part('notch', hit(CX + r - 18, CY - r + 2, 30, 30) + `<path d="M ${CX + r * 0.7} ${CY - r * 0.72} l 7 -3 l 2 6 z" fill="#3d3324"/>`);
  }
  return out;
}

/** A loose band or strap half, for dragging onto the case. */
export function bandPieceSVG(kind, end, width = 66, length = 190) {
  uid++;
  const body = end === 'top' ? strapPiece('top', kind, width, 0, length) : strapPiece('bottom', kind, width, 0, length);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${CX - width / 2 - 6} 0 ${width + 12} ${length}" width="${width + 12}" height="${length}">${body}</svg>`;
}

export function casebackSVG(spec) {
  uid++;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160"><defs>${metal('m' + uid, spec.case)}</defs>`
    + part('caseback', spec.type === 'dress' && has('Caseback_Dress_Loose') ? photoCircle('Caseback_Dress_Loose', 80, 80, 66)
      : `<circle cx="80" cy="80" r="66" fill="url(#m${uid})"/><circle cx="80" cy="80" r="52" fill="none" stroke="#000" stroke-opacity=".15"/><circle cx="80" cy="80" r="62" fill="none" stroke="#1c1a19" stroke-width="3" opacity=".25"/>`)
    + `</svg>`;
}

/**
 * spec: a job's watch object. opts: { view: 'front'|'back', strap: 'installed'|'removed',
 * linksRemoved, pinsOut: [i], springBars: {top, bottom}, caseback: 'closed'|'removed',
 * battery: 'installed'|'removed', gasket: 'installed'|'removed', gasketDry, batteryLabel }
 */
export function watchSVG(spec, opts = {}) {
  uid++;
  const view = opts.view || 'front';
  let body;
  if (spec.type === 'smart_rect' || spec.type === 'smart_round') body = view === 'back'
    ? part('case', spec.type === 'smart_rect' && has('Head_SmartRect_Back')
      ? photoBox('Head_SmartRect_Back', { x: PHOTOS.Head_SmartRect_Back.bx, y: PHOTOS.Head_SmartRect_Back.by, w: PHOTOS.Head_SmartRect_Back.bw, h: PHOTOS.Head_SmartRect_Back.bh }, CX - 82, CY - 100, 164, 200)
      : `<rect x="${CX - 82}" y="${CY - 100}" width="164" height="200" rx="44" fill="url(#m${uid})"/><circle cx="${CX}" cy="${CY}" r="40" fill="#0b0e10" opacity=".85"/>`) : smartFront(spec, opts);
  else if (view === 'back' && spec.type === 'dress') body = dressBack(spec, opts);
  else if (view === 'back') body = roundCase(spec, spec.type === 'field' ? 74 : 68) + part('caseback', `<circle cx="${CX}" cy="${CY}" r="66" fill="url(#m${uid})"/><text x="${CX}" y="${CY + 4}" text-anchor="middle" font-family="Georgia, serif" font-size="9" fill="#3d4347">${spec.engraving ? esc(spec.engraving) : ''}</text>`);
  else body = roundFront(spec, opts);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="watch watch-${spec.type}"><defs>${metal('m' + uid, spec.case)}<filter id="sh${uid}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#000" flood-opacity=".45"/></filter></defs><g filter="url(#sh${uid})">${body}</g></svg>`;
}

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
