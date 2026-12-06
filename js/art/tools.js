// Bench tools: generated photos where they exist, otherwise drawn in code. Each is a 120×120 SVG
// with data-tool on the root group.
import { PHOTOS, PHOTO_BASE } from './photo.js';
const PHOTO_TOOL = { case_press: 'Tool_CasePress', case_knife: 'Tool_CaseKnife', spring_bar_tool: 'Tool_SpringBarFork', pin_pusher: 'Tool_PinPusher', tweezers: 'Tool_Tweezers', blower: 'Tool_Blower', cloth: 'Tool_Cloth', loupe: 'Tool_Loupe' };
export const TOOL_NAMES = ['spring_bar_tool', 'pin_pusher', 'case_knife', 'case_press', 'tweezers', 'blower', 'cloth', 'loupe'];

const brass = `<linearGradient id="tb" x1="0" x2="1"><stop offset="0" stop-color="#8a6a24"/><stop offset=".5" stop-color="#E8C773"/><stop offset="1" stop-color="#8a6a24"/></linearGradient>`;
const steel = `<linearGradient id="ts" x1="0" x2="1"><stop offset="0" stop-color="#6f797c"/><stop offset=".5" stop-color="#eef1f2"/><stop offset="1" stop-color="#6f797c"/></linearGradient>`;
const wood = `<linearGradient id="tw" x1="0" x2="1"><stop offset="0" stop-color="#3b2216"/><stop offset=".5" stop-color="#7a4a2c"/><stop offset="1" stop-color="#3b2216"/></linearGradient>`;

const BODY = {
  spring_bar_tool: `<g transform="rotate(-40 60 60)"><rect x="52" y="14" width="16" height="70" rx="7" fill="url(#tb)"/><rect x="52" y="30" width="16" height="3" fill="#5d5b57" opacity=".5"/><rect x="52" y="40" width="16" height="3" fill="#5d5b57" opacity=".5"/><rect x="57" y="84" width="6" height="16" fill="url(#ts)"/><path d="M 55 100 h 4 v 8 h -4 z M 61 100 h 4 v 8 h -4 z" fill="url(#ts)"/><rect x="57" y="4" width="6" height="10" fill="url(#ts)"/><circle cx="60" cy="4" r="2.5" fill="url(#ts)"/></g>`,
  pin_pusher: `<g transform="rotate(-40 60 60)"><rect x="50" y="10" width="20" height="62" rx="5" fill="url(#tw)"/><rect x="50" y="68" width="20" height="8" fill="url(#tb)"/><rect x="57.5" y="76" width="5" height="22" fill="url(#ts)"/><rect x="59" y="98" width="2" height="12" fill="#cfd3d1"/></g>`,
  case_knife: `<g transform="rotate(-40 60 60)"><rect x="49" y="6" width="22" height="58" rx="8" fill="url(#tw)"/><path d="M 52 64 h 16 l -2 40 q -6 8 -12 0 z" fill="url(#ts)"/><path d="M 54 98 q 6 8 12 0" fill="none" stroke="#5d5b57" stroke-width="1"/></g>`,
  case_press: `<rect x="22" y="88" width="76" height="14" rx="4" fill="url(#tw)"/><rect x="30" y="20" width="12" height="70" fill="url(#ts)"/><rect x="30" y="20" width="62" height="14" rx="3" fill="url(#ts)"/><rect x="72" y="34" width="12" height="26" fill="url(#tb)"/><circle cx="78" cy="64" r="10" fill="url(#tb)"/><rect x="84" y="12" width="28" height="8" rx="4" fill="url(#tw)"/>`,
  tweezers: `<g transform="rotate(-35 60 60)"><path d="M 54 6 L 58 110 L 60 110 L 57 6 Z" fill="url(#ts)"/><path d="M 66 6 L 62 110 L 60 110 L 63 6 Z" fill="url(#ts)"/><rect x="53" y="4" width="14" height="10" rx="3" fill="url(#ts)"/></g>`,
  blower: `<ellipse cx="60" cy="72" rx="30" ry="36" fill="#5B1F28"/><ellipse cx="50" cy="60" rx="9" ry="14" fill="#fff" opacity=".12"/><rect x="54" y="18" width="12" height="20" rx="4" fill="#3a1218"/><rect x="57" y="4" width="6" height="16" rx="3" fill="url(#ts)"/>`,
  cloth: `<path d="M 16 40 q 22 -12 44 0 t 44 0 l -6 52 q -20 10 -40 0 t -40 0 z" fill="#A7D2C4"/><path d="M 22 58 q 20 -8 40 0 t 38 0" fill="none" stroke="#2E5D54" stroke-opacity=".25"/><path d="M 20 74 q 20 -8 40 0 t 38 0" fill="none" stroke="#2E5D54" stroke-opacity=".25"/>`,
  loupe: `<circle cx="60" cy="56" r="34" fill="#151a1c"/><circle cx="60" cy="56" r="30" fill="url(#tb)"/><circle cx="60" cy="56" r="22" fill="#5BA4C6" opacity=".55"/><circle cx="52" cy="48" r="7" fill="#fff" opacity=".35"/><rect x="40" y="88" width="40" height="18" rx="6" fill="#151a1c"/>`,
};

export function toolSVG(name) {
  const ph = PHOTOS[PHOTO_TOOL[name]];
  if (ph) {
    const k = 110 / Math.max(ph.w, ph.h), w = ph.w * k, h = ph.h * k;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" class="tool"><g data-tool="${name}"><image href="${PHOTO_BASE}${PHOTO_TOOL[name]}.webp" x="${(120 - w) / 2}" y="${(120 - h) / 2}" width="${w}" height="${h}"/></g></svg>`;
  }
  const body = BODY[name];
  if (!body) return '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" class="tool"><defs>${brass}${steel}${wood}<filter id="tsh"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity=".5"/></filter></defs><g data-tool="${name}" filter="url(#tsh)">${body}</g></svg>`;
}
