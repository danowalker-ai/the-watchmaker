// Runs a repair module as ordered sub-steps, saving after each so the app can close at any moment.
export async function runRepair(module, job, ctx) {
  const { state, save, onStep } = ctx;
  const n = module.steps.length;
  for (let i = Math.max(0, state.repairStep | 0); i < n; i++) {
    const step = module.steps[i];
    onStep?.(step, i, n);
    await step.mount(ctx.stage, { ...ctx, job });
    state.repairStep = i + 1;
    save();
  }
}
