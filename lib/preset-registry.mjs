import Presets from '@deepseek-ai/dsh-agent-preset-registry';
export const name = 'lazydeepseek-preset-registry';
export const inject = [...new Set(['loader', 'sessionProjections', ...(Presets.inject ?? [])])];
export async function apply(ctx) {
  if (ctx.get('agentPresets')) return;
  if ([...ctx.loader.entries()].some(entry => !entry.disabled && entry.options.name === '@deepseek-ai/dsh-agent-preset-registry')) return;
  const fiber = ctx.plugin(Presets, { default: 'lazydeepseek-inherited' });
  await fiber.await();
  const dispose = await ctx.get('agentPresets').register({ id: 'lazydeepseek-inherited', plugins: [] });
  ctx.effect(() => dispose);
}
