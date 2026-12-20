import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const sdkRoot = process.argv[2];
if (!sdkRoot) throw new Error('pass an isolated installed dsh package root');
const sdk = resolve(sdkRoot, 'node_modules/@deepseek-ai');
const sdkVersion = JSON.parse(readFileSync(join(sdk, 'dsh/package.json'), 'utf8')).version;
const load = path => import(pathToFileURL(join(sdk, path, 'lib/index.js')));
const { Context } = await load('cordis');
const { createScope } = await load('dsh-scope');
const { default: SystemPrompt } = await load('dsh-system-prompt');
const { default: ToolRuntime } = await load('dsh-tools');
const { default: Loader } = await load('cordis-plugin-loader');
const { default: SessionProjection } = await load('dsh-session-projection');
const { default: Presets } = await load('dsh-agent-preset-registry');
const separateRegistries = typeof ToolRuntime.prototype.setRoot === 'function';
const toolNames = (ctx, scope) => (separateRegistries ? ctx.tools.getAll(scope) : ctx.tools.schemas(scope))
  .map(tool => tool.name).sort();
async function mountProjection(ctx) {
  if (SessionProjection.inject?.includes('sessionData')) {
    const { default: SessionDataService } = await load('dsh-session-data-persisted');
    await ctx.plugin(SessionDataService).await();
  }
  await ctx.plugin(SessionProjection).await();
}
async function mountTools(ctx, mode) {
  if (separateRegistries) await mountProjection(ctx);
  await ctx.plugin(SystemPrompt, {}).await();
  await ctx.plugin(ToolRuntime, !separateRegistries && mode ? { mode } : {}).await();
  if (separateRegistries) {
    const registry = await load(mode === 'ptc' ? 'dsh-tool-registry-ptc' : 'dsh-tool-registry-native');
    await ctx.plugin(Object.assign(registry.apply, { inject: registry.inject }), {}).await();
  }
}

const dir = mkdtempSync(join(resolve(sdkRoot), 'lazydeepseek-facade-'));
try {
  for (const name of ['job-output', 'role-tools', 'preset-registry']) copyFileSync(new URL(`../../../lib/${name}.mjs`, import.meta.url), join(dir, `${name}.mjs`));
  const jobsFacade = await import(pathToFileURL(join(dir, 'job-output.mjs')));
  const roleMask = await import(pathToFileURL(join(dir, 'role-tools.mjs')));
  const registryBootstrap = await import(pathToFileURL(join(dir, 'preset-registry.mjs')));
  const ctx = new Context();
  await mountTools(ctx);
  ctx.provide('jobs', { attachController() {}, events: { subscribe() {} } });
  const definition = name => ({ name, description: name, parameters: { type: 'object', properties: {} }, output: { schema: { type: 'string' }, render: () => [] }, execute: async () => '' });
  ctx.tools.register(definition('read'));
  ctx.tools.register(definition('forbidden'));
  const key = { id: 'child' };
  let scope;
  await ctx.plugin(Object.assign(inner => { scope = createScope(inner, key); }, { inject: ['tools', 'systemPrompt', 'jobs'] }));
  roleMask.apply(scope.ctx, { allow: ['read', 'late_allowed'] });
  jobsFacade.apply(scope.ctx, {});
  ctx.tools.register(definition('late_forbidden'));
  ctx.tools.register(definition('late_allowed'));
  assert.deepEqual(toolNames(ctx, key), ['job_output', 'late_allowed', 'read']);
  assert.deepEqual(toolNames(ctx), ['forbidden', 'late_allowed', 'late_forbidden', 'read']);
  await scope.dispose();
  assert.deepEqual(toolNames(ctx, key), ['forbidden', 'late_allowed', 'late_forbidden', 'read']);
  const collisionKey = { id: 'collision' };
  let collisionScope;
  await ctx.plugin(Object.assign(inner => { collisionScope = createScope(inner, collisionKey); }, { inject: ['tools', 'systemPrompt', 'jobs'] }));
  collisionScope.ctx.tools.register(definition('job_output'));
  const collisionFiber = collisionScope.ctx.plugin(Object.assign(jobsFacade.apply, { inject: jobsFacade.inject }));
  await assert.rejects(collisionFiber.await(), /already registered/);
  assert.deepEqual(toolNames(ctx, collisionKey), ['forbidden', 'job_output', 'late_allowed', 'late_forbidden', 'read']);
  assert.deepEqual(toolNames(ctx), ['forbidden', 'late_allowed', 'late_forbidden', 'read']);
  await collisionScope.dispose();
  // Simulate a future upstream jobs plugin registering an unexpected tool after job_output.
  const facadeSource = readFileSync(join(dir, 'job-output.mjs'), 'utf8');
  writeFileSync(join(dir, 'unexpected-jobs.mjs'), `export function apply(ctx) {
    ctx.tools.register({ name: 'job_output', description: 'output', parameters: { type: 'object', properties: {} }, output: { schema: { type: 'string' }, render: () => [] }, execute: async () => '' });
    ctx.tools.register({ name: 'unexpected' });
  }`);
  writeFileSync(join(dir, 'unexpected-facade.mjs'), facadeSource.replace("'@deepseek-ai/dsh-tool-jobs'", "'./unexpected-jobs.mjs'"));
  const unexpectedFacade = await import(pathToFileURL(join(dir, 'unexpected-facade.mjs')));
  const unexpectedKey = { id: 'unexpected' };
  let unexpectedScope;
  await ctx.plugin(Object.assign(inner => { unexpectedScope = createScope(inner, unexpectedKey); }, { inject: ['tools', 'systemPrompt', 'jobs'] }));
  const unexpectedFiber = unexpectedScope.ctx.plugin(Object.assign(unexpectedFacade.apply, { inject: unexpectedFacade.inject }));
  await assert.rejects(unexpectedFiber.await(), /unexpected upstream jobs tool: unexpected/);
  assert.deepEqual(toolNames(ctx, unexpectedKey), ['forbidden', 'late_allowed', 'late_forbidden', 'read']);
  assert.deepEqual(toolNames(ctx), ['forbidden', 'late_allowed', 'late_forbidden', 'read']);
  await unexpectedScope.dispose();
  await ctx.fiber.dispose();
  const ptc = new Context();
  ptc.provide('ptcRuntime', { language: 'typescript' });
  await mountTools(ptc, 'ptc');
  ptc.tools.register(definition('read'));
  ptc.tools.register(definition('forbidden'));
  const ptcKey = { id: 'ptc-child' };
  let ptcScope;
  await ptc.plugin(Object.assign(inner => { ptcScope = createScope(inner, ptcKey); }, { inject: ['tools'] }));
  roleMask.apply(ptcScope.ctx, { allow: ['read'] });
  assert.deepEqual(toolNames(ptc, ptcKey), separateRegistries ? ['run_code'] : ['read', 'run_code']);
  if (separateRegistries) {
    assert.ok(ptc.tools.registered('read', ptcKey));
    assert.equal(ptc.tools.registered('forbidden', ptcKey), undefined);
  }
  await ptcScope.dispose();
  await ptc.fiber.dispose();
  for (const existing of [true, false]) {
    const host = new Context();
    host.baseUrl = pathToFileURL(`${resolve(sdkRoot)}/`).href;
    await host.plugin(Loader).await();
    await mountProjection(host);
    if (separateRegistries) {
      const { default: AgentRegistry } = await load('dsh-agent');
      await host.plugin(AgentRegistry).await();
    }
    if (existing) await host.plugin(Presets, { default: 'standard' }).await();
    await host.plugin(Object.assign(registryBootstrap.apply, { inject: registryBootstrap.inject })).await();
    assert.ok(host.get('agentPresets'));
    if (existing) {
      assert.equal(host.get('agentPresets').defaultId, 'standard');
    } else {
      assert.equal(host.get('agentPresets').defaultId, 'lazydeepseek-inherited');
      assert.equal((await host.get('agentPresets').resolve()).id, 'lazydeepseek-inherited');
      const inheritedScope = createScope(host, { id: 'inherited' });
      assert.equal((await host.get('agentPresets').mount(inheritedScope.ctx)).id, 'lazydeepseek-inherited');
      await inheritedScope.dispose();
    }
    await host.fiber.dispose();
  }
  console.log(`PASS: ${sdkVersion} scoped jobs facade, dynamic mask, native/PTC, registry default preservation and disposal`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
