const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { spawnSync } = require('node:child_process');
const root = resolve(__dirname, '../../..');
let buildHooksConfig, generateRuntimeArtifacts, registerCommands, removeRuntimeArtifacts;
test.before(async () => {
  ({ buildHooksConfig, generateRuntimeArtifacts, registerCommands, removeRuntimeArtifacts } = await import('../../../lib/index.mjs'));
});
function fixture(t) {
  const dir = fs.mkdtempSync(join(tmpdir(), 'lazydeepseek-native-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
test('package excludes nested installed dependencies while retaining payload', (t) => {
  const dir = fixture(t);
  fs.copyFileSync(join(root, 'package.json'), join(dir, 'package.json'));
  for (const path of ['plugins/lazydeepseek/tooling/node_modules/example', 'plugins/lazydeepseek/tooling/lsp/python/node_modules/example', 'plugins/lazydeepseek/skills/example', 'lib']) {
    fs.mkdirSync(join(dir, path), { recursive: true });
    fs.writeFileSync(join(dir, path, 'fixture.txt'), 'fixture');
  }
  const result = spawnSync('npm', ['pack', '--dry-run', '--ignore-scripts', '--json'], { cwd: dir, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const paths = JSON.parse(result.stdout)[0].files.map(file => file.path);
  assert.ok(paths.includes('plugins/lazydeepseek/skills/example/fixture.txt'));
  assert.ok(paths.includes('lib/fixture.txt'));
  assert.equal(paths.some(path => path.includes('/node_modules/')), false);
});
test('bridge forwards seven events and leaves synthesized events outside native rows', () => {
  const hooks = buildHooksConfig(root).hooks;
  assert.deepEqual(Object.keys(hooks), ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'Stop', 'SubagentStart', 'SubagentStop']);
  assert.match(hooks.SubagentStop[0].hooks[0].command, /native-subagent-event.js/);
});
test('same-version roots, content changes and profiles receive distinct owned runtime directories', (t) => {
  const home = fixture(t);
  const a = generateRuntimeArtifacts(root, home, 'profile-a');
  assert.equal(generateRuntimeArtifacts(root, home, 'profile-a').regenerated, false);
  const b = generateRuntimeArtifacts(root, home, 'profile-b');
  assert.notEqual(a.ownDir, b.ownDir);
  const copy = join(home, 'package');
  fs.mkdirSync(copy);
  for (const entry of ['package.json', 'cordis.patch.yml', 'lib', 'plugins']) fs.cpSync(join(root, entry), join(copy, entry), { recursive: true });
  const moved = generateRuntimeArtifacts(copy, home, 'profile-a');
  assert.notEqual(a.ownDir, moved.ownDir);
  assert.match(fs.readFileSync(join(moved.ownDir, 'launch/mcp-docs.sh'), 'utf8'), new RegExp(copy));
  fs.appendFileSync(join(copy, 'plugins/lazydeepseek/commands/lazy-status.md'), '\nchanged');
  const changed = generateRuntimeArtifacts(copy, home, 'profile-a');
  assert.notEqual(moved.ownDir, changed.ownDir);
  assert.ok(fs.existsSync(join(a.ownDir, 'hooks.dsh.json')));
});
test('generation and removal preserve modified, unknown and linked artifacts', (t) => {
  const home = fixture(t);
  const a = generateRuntimeArtifacts(root, home, 'profile-a');
  fs.writeFileSync(join(a.ownDir, 'foreign.txt'), 'foreign');
  assert.throws(() => generateRuntimeArtifacts(root, home, 'profile-a'), /ownership or content mismatch/);
  assert.throws(() => removeRuntimeArtifacts(a.ownDir, a.identity, true), /ownership or content mismatch/);
  assert.equal(fs.readFileSync(join(a.ownDir, 'foreign.txt'), 'utf8'), 'foreign');
  const b = generateRuntimeArtifacts(root, home, 'profile-b');
  assert.throws(() => removeRuntimeArtifacts(b.ownDir, b.identity), /selected host bundle/);
  fs.unlinkSync(join(b.ownDir, 'hooks.dsh.json'));
  fs.symlinkSync(join(a.ownDir, 'foreign.txt'), join(b.ownDir, 'hooks.dsh.json'));
  assert.throws(() => removeRuntimeArtifacts(b.ownDir, b.identity, true), /linked runtime/);
});
test('exact runtime removal retains other profile and legacy shared files', (t) => {
  const home = fixture(t);
  const a = generateRuntimeArtifacts(root, home, 'profile-a');
  const b = generateRuntimeArtifacts(root, home, 'profile-b');
  fs.writeFileSync(join(home, 'lazydeepseek', 'foreign.txt'), 'retained');
  removeRuntimeArtifacts(a.ownDir, a.identity, true);
  assert.equal(fs.existsSync(a.ownDir), false);
  assert.ok(fs.existsSync(join(b.ownDir, 'receipt.json')));
  assert.equal(fs.readFileSync(join(home, 'lazydeepseek', 'foreign.txt'), 'utf8'), 'retained');
});
test('all service commands forward exact arguments into identified native user messages', () => {
  const definitions = [];
  const messages = [];
  assert.equal(registerCommands({ get: () => ({ register: (def) => definitions.push(def) }) }, root), 20);
  for (const definition of definitions) {
    const result = definition.handler({ agent: { followup: (msg) => messages.push(msg) }, rawInput: '  quoted "argument"  ' });
    assert.equal(result.kind, 'success');
    assert.match(messages.at(-1).id, /^[a-f0-9-]{36}$/);
    assert.deepEqual(messages.at(-1).source, { kind: 'user' });
    assert.equal(definition.handler({}).kind, 'error');
  }
  const status = definitions.find((def) => def.name === 'lazy-status');
  status.handler({ agent: { followup: (msg) => messages.push(msg) }, rawInput: '  exact text  ' });
  assert.ok(messages.at(-1).content[0].text.includes('  exact text  '));
});
test('source and prebuilt implementation stay equal', () => {
  assert.equal(fs.readFileSync(join(root, 'src/index.ts'), 'utf8').split('\n').slice(1).join('\n'), fs.readFileSync(join(root, 'lib/index.mjs'), 'utf8'));
});

test('native child events are advisory and refuse linked output paths', (t) => {
  const project = fixture(t);
  const state = join(project, '.lazydeepseek');
  fs.mkdirSync(state);
  const script = join(root, 'plugins/lazydeepseek/scripts/native-subagent-event.js');
  const payload = { hook_event_name: 'SubagentStop', cwd: project, session_id: 'session-1', agent_id: 'agent-1', agent_type: 'subagent', prompt: 'private text' };
  const run = () => spawnSync(process.execPath, [script], { input: JSON.stringify(payload), encoding: 'utf8' });
  const result = run();
  assert.equal(result.status, 0);
  assert.equal(result.stdout, '');
  const output = join(state, 'native-subagent-events.jsonl');
  const event = JSON.parse(fs.readFileSync(output, 'utf8'));
  assert.equal(event.completion_authority, false);
  assert.equal(event.prompt, undefined);
  fs.unlinkSync(output);
  const foreign = join(project, 'foreign.txt');
  fs.writeFileSync(foreign, 'caller bytes');
  fs.symlinkSync(foreign, output);
  assert.match(run().stderr, /linked event output refused/);
  assert.equal(fs.readFileSync(foreign, 'utf8'), 'caller bytes');
});

test('bundle mounts all canonical full personas and native tool names', () => {
  const patch = fs.readFileSync(join(root, 'cordis.patch.yml'), 'utf8');
  const roles = [...patch.matchAll(/    - id: tool-subagent-(lazydeepseek-[a-z-]+)\n/g)].map((match) => match[1]);
  assert.equal(roles.length, 13);
  assert.equal(new Set(roles).size, 13);
  for (const role of roles) {
    assert.ok(patch.includes(`id: preset-${role}`));
    assert.ok(patch.includes(`agentPreset: ${role}`));
    assert.ok(patch.includes(`toolName: ${role}`));
  }
  assert.equal((patch.match(/inject: \[lazydeepseekRuntime\]/g) || []).length, 8);
});

test('native MCP launchers honor the selected Python through nested project bridges', (t) => {
  const home = fixture(t);
  const project = join(home, 'project');
  const bin = join(home, 'bin');
  fs.mkdirSync(project);
  fs.mkdirSync(bin);
  const python = process.env.LAZYDEEPSEEK_PYTHON || spawnSync('which', ['python3'], { encoding: 'utf8' }).stdout.trim();
  assert.ok(python);
  const selected = join(home, "selected python's executable");
  const calls = join(home, 'python-calls');
  const quote = value => "'" + value.replaceAll("'", "'\\''") + "'";
  fs.writeFileSync(selected, `#!/bin/bash\nprintf '%s\\n' "$*" >> ${quote(calls)}\nexec ${quote(python)} "$@"\n`, { mode: 0o755 });
  fs.writeFileSync(join(bin, 'python3'), '#!/bin/bash\nexit 71\n', { mode: 0o755 });
  const runtime = generateRuntimeArtifacts(root, home, 'python-selection');
  const request = { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'project', arguments: { action: 'project.context', project_id: 'project:python-selection' } } };

  const result = spawnSync('/bin/bash', [join(runtime.ownDir, 'launch/mcp-status-dashboard.sh')], {
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, CWD: project, LAZYDEEPSEEK_PYTHON: selected,
      LAZYDEEPSEEK_MCP_MODE: 'orchestrated', PYTHONDONTWRITEBYTECODE: '1' },
    input: JSON.stringify(request) + '\n', encoding: 'utf8', timeout: 20000,
  });

  assert.equal(result.status, 0, result.stderr);
  const response = JSON.parse(result.stdout);
  assert.equal(response.id, 1);
  assert.ok(response.result, result.stdout);
  const value = JSON.parse(response.result.content[0].text);
  assert.equal(value.result.initialized, false, JSON.stringify(value));
  assert.match(fs.readFileSync(calls, 'utf8'), /project-dashboard-bridge\.py/);
  assert.deepEqual(fs.readdirSync(project), []);
});
