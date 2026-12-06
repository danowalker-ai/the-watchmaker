// Repair modules by id. Each: { id, steps: [{ id, prompt, mount(stage, ctx) => Promise }] }.
import { R01 } from './r01-band.js';
import { R02 } from './r02-protector.js';
import { R03 } from './r03-bracelet.js';
import { R04 } from './r04-strap.js';
import { R05 } from './r05-battery.js';

export const REPAIRS = { r01: R01, r02: R02, r03: R03, r04: R04, r05: R05 };
