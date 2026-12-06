// Repair modules by id. Each: { id, steps: [{ id, prompt, mount(stage, ctx) => Promise }] }.
import { h, tapOnce, diamond } from '../ui.js';
import { R01 } from './r01-band.js';
import { R02 } from './r02-protector.js';
import { R03 } from './r03-bracelet.js';
import { R04 } from './r04-strap.js';

const stub = id => ({
  id,
  steps: [{ id: 'work', prompt: 'Work on the watch', async mount(stage, ctx) {
    const holder = ctx.bench.watch(ctx.job.watch);
    const d = diamond(ctx.bench.el, { label: 'Done', x: '50%', y: 'calc(100% - 64px - env(safe-area-inset-bottom))', cls: 'low' });
    await tapOnce(d); d.remove(); holder.remove();
  } }],
});

export const REPAIRS = { r01: R01, r02: R02, r03: R03, r04: R04, r05: stub('r05') };
