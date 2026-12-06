// Photographic parts (generated art), with measurements so they line up with the game geometry.
// Any part without a photo falls back to the drawn version in watch.js / tools.js.
export const PHOTO_BASE = "assets/img/art/";
export const PHOTOS = {
 "Head_Dress_Front": {
  "w": 520,
  "h": 593,
  "cx": 244.2,
  "cy": 293.4,
  "r": 215.6
 },
 "Back_Dress_Open": {
  "w": 800,
  "h": 760,
  "cx": 369.0,
  "cy": 377.4,
  "r": 359.5
 },
 "Head_SmartRound_Front": {
  "w": 689,
  "h": 647,
  "cx": 324.6,
  "cy": 322.2,
  "r": 322.3
 },
 "Back_Dress_Closed": {
  "w": 465,
  "h": 465,
  "cx": 232.5,
  "cy": 232.5,
  "r": 232.5
 },
 "Caseback_Dress_Loose": {
  "w": 329,
  "h": 329,
  "cx": 164.5,
  "cy": 164.5,
  "r": 164.5
 },
 "Battery_Cell": {
  "w": 183,
  "h": 183,
  "cx": 91.5,
  "cy": 91.5,
  "r": 91.5
 },
 "Head_SmartRect_Front": {
  "w": 1036,
  "h": 1246,
  "sx": 29,
  "sy": 12,
  "sw": 912,
  "sh": 1085
 },
 "Head_SmartRect_Back": {
  "w": 526,
  "h": 685,
  "bx": 12,
  "by": 66,
  "bw": 512,
  "bh": 558
 },
 "Hands_Dress_Hour": {
  "w": 42,
  "h": 357,
  "px": 19.5,
  "py": 300,
  "tip": 0
 },
 "Hands_Dress_Minute": {
  "w": 23,
  "h": 431,
  "px": 10.5,
  "py": 374,
  "tip": 0
 },
 "Hands_Dress_Seconds": {
  "w": 57,
  "h": 417,
  "px": 28.0,
  "py": 313,
  "tip": 0
 },
 "Tool_CasePress": {
  "w": 724,
  "h": 759
 },
 "Head_Steel_Front": {
  "w": 686,
  "h": 818,
  "cx": 340.0,
  "cy": 385,
  "r": 340.0
 },
 "Tool_CaseKnife": {
  "w": 792,
  "h": 745
 },
 "Strap_HoneyLeather_Top": {
  "w": 116,
  "h": 386,
  "bw": 111.0
 },
 "Strap_HoneyLeather_Bottom": {
  "w": 89,
  "h": 528,
  "bw": 88.0
 },
 "Strap_OxbloodLeather_Top": {
  "w": 115,
  "h": 384,
  "bw": 114.0
 },
 "Strap_OxbloodLeather_Bottom": {
  "w": 94,
  "h": 531,
  "bw": 93.0
 },
 "Strap_NavyLeather_Top": {
  "w": 118,
  "h": 386,
  "bw": 114.0
 },
 "Strap_NavyLeather_Bottom": {
  "w": 100,
  "h": 543,
  "bw": 99.0
 },
 "Strap_BlackLeather_Top": {
  "w": 107,
  "h": 372,
  "bw": 103.0
 },
 "Strap_BlackLeather_Bottom": {
  "w": 95,
  "h": 533,
  "bw": 93.0
 },
 "Strap_WornCanvas_Top": {
  "w": 104,
  "h": 318,
  "bw": 96.0
 },
 "Strap_WornCanvas_Bottom": {
  "w": 96,
  "h": 392,
  "bw": 93.0
 },
 "Link_Steel": {
  "w": 601,
  "h": 267
 },
 "Link_Steel_EndPiece": {
  "w": 678,
  "h": 240
 },
 "Clasp_Closed": {
  "w": 577,
  "h": 381
 },
 "Bracelet_Pin": {
  "w": 701,
  "h": 31
 }
};

/** <image> element for a photo, scaled so (cx, cy, r) in the photo lands on (x, y, R) in the drawing. */
export function photoCircle(name, x, y, R, extra = '') {
  const p = PHOTOS[name]; if (!p) return '';
  const k = R / p.r;
  return `<image href="${PHOTO_BASE}${name}.webp" x="${(x - p.cx * k).toFixed(2)}" y="${(y - p.cy * k).toFixed(2)}" width="${(p.w * k).toFixed(2)}" height="${(p.h * k).toFixed(2)}" ${extra}/>`;
}

/** A hand photo pointing to 12, pivot on (x, y), tip-to-pivot length L, turned by deg. */
export function photoHand(name, x, y, L, deg) {
  const p = PHOTOS[name]; if (!p) return '';
  const k = L / (p.py - p.tip);
  return `<image href="${PHOTO_BASE}${name}.webp" x="${(x - p.px * k).toFixed(2)}" y="${(y - p.py * k).toFixed(2)}" width="${(p.w * k).toFixed(2)}" height="${(p.h * k).toFixed(2)}" transform="rotate(${deg} ${x} ${y})"/>`;
}

/** Rectangular photo placed so its box (bx, by, bw, bh) fills the drawing box (x, y, W, H). */
export function photoBox(name, box, x, y, W, H) {
  const p = PHOTOS[name]; if (!p) return '';
  const kx = W / box.w, ky = H / box.h;
  return `<image href="${PHOTO_BASE}${name}.webp" x="${(x - box.x * kx).toFixed(2)}" y="${(y - box.y * ky).toFixed(2)}" width="${(p.w * kx).toFixed(2)}" height="${(p.h * ky).toFixed(2)}" preserveAspectRatio="none"/>`;
}

export const has = name => !!PHOTOS[name];
