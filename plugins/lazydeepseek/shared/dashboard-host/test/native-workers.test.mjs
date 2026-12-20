import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, symlink, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { plugin, processCall } from './fixture.mjs';
import { deepseekAuthority } from '../service-adapter.mjs';

const source = '.lazydeepseek/native-subagent-events.jsonl';
const child = { session_id: 'session-1', agent_id: 'child-1', agent_type: 'general-purpose' };
const event = { ...child, event: 'SubagentStart', completion_authority: false, occurred_at: '2026-12-18T16:54:22.029Z' };

async function project(t) {
  const projectRoot = await realpath(await mkdtemp(join(tmpdir(), 'lazydeepseek-native-workers-')));
  t.after(() => rm(projectRoot, { recursive: true }));
  await mkdir(join(projectRoot, '.lazydeepseek'));
  const read = () => deepseekAuthority.readProjectTelemetry({ projectRoot }, 'test:workers',
    { project_id: 'project:workers', revision: 1 });
  return { projectRoot, path: join(projectRoot, source), read };
}

test('native child hook records the latest project event without granting liveness, completion or a run binding', async t => {
  const { projectRoot, path, read } = await project(t);
  for (const name of ['SubagentStart', 'SubagentStop']) {
    const hook = await processCall([process.execPath, join(plugin, 'scripts/native-subagent-event.js')],
      JSON.stringify({ cwd: projectRoot, hook_event_name: name, ...child }));
    assert.equal(hook.code, 0, hook.stderr);
    const last = JSON.parse((await readFile(path, 'utf8')).trim().split('\n').at(-1));
    const telemetry = await read();
    assert.equal(telemetry.run_id, null);
    assert.deepEqual(telemetry.agent_attempts, []);
    assert.deepEqual(telemetry.native_workers, { state: 'observed', scope: 'project', source, total: 1,
      workers: [{ agent_id: child.agent_id, agent_type: child.agent_type, last_event: name, observed_at: last.occurred_at }] });
  }
});

test('missing, malformed, oversized and linked logs leave project telemetry available', async t => {
  const { projectRoot, path, read } = await project(t);
  async function check() {
    const telemetry = await read();
    assert.equal(telemetry.project_id, 'project:workers');
    assert.deepEqual(telemetry.native_workers, { state: 'unavailable', scope: 'project', source, workers: [], total: 0 });
  }
  await check();
  const invalid = [{ completion_authority: true }, { agent_id: 'contains space' }, { event: 'Stop' },
    { agent_type: 'sk-' + 'a'.repeat(32) }, { occurred_at: 'not a date' }, { session_id: null }];
  await writeFile(path, 'null\n{\n' + invalid.map(fields => JSON.stringify({ ...event, ...fields })).join('\n'));
  await check();
  await writeFile(path, JSON.stringify(event) + '\n' + ' '.repeat(1024 * 1024));
  await check();
  await unlink(path);
  const target = join(projectRoot, 'other.jsonl');
  await writeFile(target, JSON.stringify(event));
  await symlink(target, path);
  await check();
});

test('recent workers are session-specific, newest first, bounded and tolerant of broken lines', async t => {
  const { path, read } = await project(t);
  const rows = Array.from({ length: 201 }, (_, i) => ({ ...event, session_id: 'session-' + i,
    occurred_at: new Date(Date.parse(event.occurred_at) + i).toISOString() }));
  rows.push({ ...event, session_id: 'session-200', event: 'SubagentStop' });
  await writeFile(path, rows.map(row => JSON.stringify(row)).join('\n') + '\n{"unfinished":');
  const { workers, total } = (await read()).native_workers;
  assert.equal(total, 201);
  assert.equal(workers.length, 200);
  assert.equal(workers[0].observed_at, rows[200].occurred_at);
  assert.equal(workers[0].last_event, 'SubagentStart');
  assert.equal(workers.at(-1).observed_at, rows[1].occurred_at);
});
