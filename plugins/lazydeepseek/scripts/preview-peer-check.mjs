import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { peerOverlay, peerTools, readPeerVersion, readPreviewPatch } from './preview-peer-overlay.mjs';

const [sdkRoot, evidenceFile] = process.argv.slice(2);
if (!sdkRoot || !evidenceFile) throw new Error('usage: node preview-peer-check.mjs <isolated-sdk-root> <result.json>');
const sdk = resolve(sdkRoot, 'node_modules/@deepseek-ai');
const load = name => import(pathToFileURL(join(sdk, name, 'lib/index.js')));
const { Context } = await load('cordis');
const { LlmAdapter } = await load('dsh-llm');
const { SessionId } = await load('dsh-session');
const { scopeOf } = await load('dsh-scope');
const { applyChildComposition } = await load('dsh-subagent');
const ctx = new Context();
ctx.on('agent/error', event => console.error(event.error));
const dir = mkdtempSync(join(tmpdir(), 'lazydeepseek-peer-'));
const requests = [];
const arrivals = new Map();
const signal = AbortSignal.timeout(20000);
globalThis.fetch = () => { throw new Error('network forbidden in local peer probe'); };

class LocalAdapter extends LlmAdapter {
  async *stream(options) {
    requests.push({ sessionId: options.sessionId, tools: options.tools.map(tool => tool.name).sort() });
    const arrived = arrivals.get(options.sessionId);
    if (arrived) arrived();
    await new Promise(resolve => {
      if (options.signal.aborted) resolve();
      else options.signal.addEventListener('abort', resolve, { once: true });
    });
    yield { type: 'finish', reason: { kind: 'stop' } };
  }
}

async function mount(name, config = {}) {
  const plugin = await load(name);
  await ctx.plugin(plugin.default ?? Object.assign(plugin.apply, { inject: plugin.inject }), config).await();
}

async function call(agent, name, args) {
  const batch = await ctx.tools.execute({ agent, signal,
    calls: [{ type: 'tool-call', id: `probe-${name}`, name, arguments: JSON.stringify(args) }],
  });
  return batch.results[0].result;
}

const result = { version: readPeerVersion(sdkRoot), hostedRequests: 0, scenario: 'native sibling messaging with selected role masks' };
try {
  const patch = await readPreviewPatch(sdkRoot);
  const selected = ['lazydeepseek-implementer', 'lazydeepseek-reviewer'];
  const overlay = peerOverlay(patch, selected);
  assert.throws(() => peerOverlay(patch, ['unknown-role']), /unknown/);
  assert.throws(() => peerOverlay(patch, []), /select/);
  const originals = patch[0].insert.filter(row => row.name === '@deepseek-ai/dsh-agent-preset');
  for (const row of overlay.slice(1)) {
    const original = originals.find(item => item.id === row.id);
    const expected = structuredClone(original.config);
    expected.plugins.find(plugin => plugin.id === 'role-tools').config.allow.push(...peerTools);
    assert.deepEqual(row.config, expected);
  }
  ctx.baseUrl = pathToFileURL(`${resolve(sdkRoot)}/`).href;
  const sessionServices = result.version === '0.2.2-rc.5'
    ? ['dsh-session'] : ['dsh-session-data-persisted', 'dsh-session-store'];
  const registryServices = [result.version === '0.2.2-rc.5' ? 'dsh-tool-executor-native' : 'dsh-tool-registry-native'];
  for (const name of ['cordis-plugin-loader', 'dsh-llm', ...sessionServices,
    'dsh-session-projection', 'dsh-system-prompt', 'dsh-tools', ...registryServices,
    'dsh-fs-local', 'dsh-working-directory', 'dsh-agent', 'dsh-agent-loop']) await mount(name);
  await mount('dsh-session-query-sqlite', { path: ':memory:', openAt: 'never' });
  ctx.provide('jobs', { attachController() {}, events: { subscribe() {} } });
  ctx.provide('shell', {});
  ctx.provide('shellEnv', {});
  await mount('dsh-agent-preset-registry', { default: 'inherited' });
  await mount('dsh-subagent');
  await mount('dsh-subagent-spawn-in-process', { providerName: 'spawn' });
  await mount('dsh-tool-subagent-control', { interrupt: false });
  ctx.llm.registerAdapter(['peer-local'], new LocalAdapter());
  for (const name of ['job-output', 'role-tools']) {
    const source = readFileSync(new URL(`../../../lib/${name}.mjs`, import.meta.url), 'utf8');
    writeFileSync(join(dir, `${name}.mjs`), source.replaceAll("'@deepseek-ai/dsh-tool-jobs'", JSON.stringify(pathToFileURL(join(sdk, 'dsh-tool-jobs/lib/index.js')).href)));
  }
  const definition = name => ({ name, description: name, parameters: { type: 'object', properties: {} },
    output: { schema: { type: 'string' }, render: () => [] }, execute: async () => '' });
  for (const name of ['forbidden', 'subagent', 'job_kill', 'interrupt_agent']) ctx.tools.register(definition(name));
  for (const original of originals) {
    const config = overlay.find(row => row.id === original.id)?.config ?? original.config;
    const plugins = config.plugins.map(plugin => ({ ...plugin,
      name: plugin.name.startsWith('lazydeepseek/lib/') ? pathToFileURL(join(dir, plugin.name.split('/').at(-1))).href : plugin.name,
    }));
    await ctx.agentPresets.register({ id: config.id, plugins });
  }
  const parent = await ctx.agents.create({ sessionId: SessionId('peer-root'),
    agentOptions: { provider: 'peer-local', model: 'deterministic' } });
  const children = [];
  for (const [index, name] of ['sender', 'receiver'].entries()) {
    const id = SessionId(`peer-${name}`);
    const ready = new Promise(resolve => arrivals.set(id, resolve));
    const child = await ctx.subagents.startActivation({ parent: parent.agent, provider: 'spawn',
      childId: id, name, label: name, prompt: [{ type: 'text', text: `hold ${name}` }],
      agentPreset: selected[index], signal, delivery: 'caller',
    });
    await Promise.race([ready, child.result.then(outcome => { throw new Error(`child stopped before adapter entry: ${JSON.stringify(outcome)}`); }),
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }))]);
    children.push(child);
  }
  const sender = ctx.agents.get(children[0].childId);
  const receiver = ctx.agents.get(children[1].childId);
  const names = agent => (result.version === '0.2.2-rc.5'
    ? ctx.tools.schemas(scopeOf(agent.ctx)) : ctx.tools.getAll(agent)).map(tool => tool.name).sort();
  for (const agent of [sender, receiver]) {
    for (const tool of peerTools) assert.ok(names(agent).includes(tool));
    for (const tool of ['forbidden', 'subagent', 'job_kill', 'interrupt_agent']) assert.ok(!names(agent).includes(tool));
  }
  assert.ok(!names(receiver).includes('write') && !names(receiver).includes('edit'));
  const unselected = await ctx.agents.create({ sessionId: SessionId('unselected'),
    agentOptions: { provider: 'peer-local', model: 'deterministic' },
    setup: agentCtx => applyChildComposition(agentCtx, { ctx }, { agentPreset: 'lazydeepseek-explorer' }),
  });
  for (const tool of peerTools) assert.ok(!names(unselected.agent).includes(tool));
  result.selectedTools = { sender: names(sender), receiver: names(receiver) };
  result.unselectedTools = names(unselected.agent);
  result.list = await call(sender, 'list_agents', {});
  assert.equal(result.list.isError, false);
  const listed = result.version === '0.2.2-rc.5' ? result.list.value : result.list.value.agents;
  assert.deepEqual(listed.map(agent => agent.name), ['lead', 'sender', 'receiver']);
  const message = 'peer-evidence-01: reviewer should inspect the bounded change';
  const before = receiver.inbox.nextStep.length;
  result.acceptance = await call(sender, 'send_message', { agent: 'receiver', message });
  assert.equal(result.acceptance.isError, false);
  assert.ok(result.acceptance.value.messageId);
  const received = receiver.inbox.nextStep.find(item => item.id === result.acceptance.value.messageId);
  assert.ok(received);
  assert.ok(JSON.stringify(received).includes(message));
  assert.equal(receiver.inbox.nextStep.length, before + 1);
  result.delivery = { before, after: receiver.inbox.nextStep.length, received };
  result.wait = await call(receiver, 'wait_agent', { timeout_ms: 10000 });
  assert.equal(result.wait.value.timedOut, false);
  const outsider = await ctx.subagents.startActivation({ parent: unselected.agent, provider: 'spawn',
    childId: SessionId('peer-outsider'), name: 'outsider', label: 'different tree',
    prompt: [{ type: 'text', text: 'hold outsider' }], agentPreset: 'lazydeepseek-explorer', signal, delivery: 'caller',
  });
  result.outsideTree = await call(sender, 'send_message', { agent: outsider.childId, message: 'must reject' });
  assert.equal(result.outsideTree.isError, true);
  assert.equal(result.outsideTree.error.info.code, 'UNAUTHORIZED');
  result.maskedSpawn = await call(receiver, 'subagent', {});
  assert.equal(result.maskedSpawn.isError, true);
  result.maskedInterrupt = await call(receiver, 'interrupt_agent', {});
  assert.equal(result.maskedInterrupt.isError, true);
  await outsider.dispose();
  await unselected.dispose();
  for (const child of children) await child.dispose();
  await parent.dispose();
  result.localAdapterRequests = requests;
  result.status = 'pass';
} finally {
  await ctx.fiber.dispose();
  rmSync(dir, { recursive: true, force: true });
}
result.cleanup = 'native context disposed; temporary copied modules removed';
writeFileSync(evidenceFile, `${JSON.stringify(result, null, 2)}\n`);
console.log('PASS: native sibling delivery, inbox wait, unrelated-tree rejection and selected role restrictions');
