export const name = 'lazydeepseek-role-tools';
export const inject = ['tools'];

export function apply(ctx, config) {
  if (!Array.isArray(config.allow) || !config.allow.every(name => typeof name === 'string')) {
    throw new Error('role tool allowlist must be an array of names');
  }
  const allowed = new Set(config.allow);
  const tools = ctx.tools;
  // On-demand tools register in the caller's scope, outside inherited masks.
  tools.guard(({ name }) => name.startsWith('mcp__') && !allowed.has(name)
    ? 'This MCP tool is outside the current role’s tool policy.'
    : undefined);
  let previous;
  let lift;
  const update = () => {
    // Read the unscoped registrations so recalculation still sees tools
    // masked by the previous restriction. A PTC root exposes only run_code.
    const inherited = typeof tools.schemas === 'function'
      ? tools.schemas().map(tool => tool.name)
      : [...tools.names().restrictable];
    const deny = inherited.filter(name => name !== 'run_code' && !allowed.has(name)).sort();
    const key = JSON.stringify(deny);
    if (key === previous) return;
    previous = key;
    const next = tools.restrict({ deny });
    lift?.();
    lift = next;
  };
  update();
  ctx.on('tools/change', update);
}
