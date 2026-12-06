// Runs a repair module as ordered sub-steps, saving after each so the app can close at any moment.
// If the player walks back to the shop (ctx.alive() turns false), the abandoned run stops quietly.
export async function runRepair(module, job, ctx) {
  const { state, save, onStep, alive = () => true } = ctx;
  const n = module.steps.length;
  for (let i = Math.max(0, state.repairStep | 0); i < n; i++) {
    if (!alive()) return;
    const step = module.steps[i];
    onStep?.(step, i, n);
    await step.mount(ctx.stage, { ...ctx, job });
    if (!alive()) return;
    state.repairStep = i + 1;
    save();
  }
}
