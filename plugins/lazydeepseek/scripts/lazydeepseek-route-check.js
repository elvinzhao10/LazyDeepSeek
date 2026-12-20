#!/usr/bin/env node
'use strict';

// LazyDeepSeek dsh route check: validates the installed package boundary for
// the DeepSeek Harness distribution routes (ratified Q1, GitHub-only):
//   dsh-plugin-git-sha   (default; git spec pinned to a commit sha)
//   dsh-plugin-tarball   (alternate; GitHub release tarball asset)
//   dsh-plugin-local-dir (development; `dsh plugin --profile <p> add ./dir`)
//   manual-skills-mcp-fallback (recovery-only)
// The npm registry is NOT used for this package. Checks: root package.json
// identity/version/dsh key, prebuilt lib/ entry, cordis.patch.yml row
// inventory (shim, bridge, six MCP servers), no build scripts required by an
// install (no prepare/preinstall/postinstall), and payload presence.

const fs = require('node:fs');
const path = require('node:path');
const { validateDshRoutes } = require('./lifecycle/route-contract');

try {
  const pluginRoot = path.resolve(__dirname, '..');
  for (const directory of ['skills', 'commands', 'agents', 'hooks', 'mcp', 'scripts', 'contracts', 'tooling']) {
    if (!fs.existsSync(path.join(pluginRoot, directory))) {
      throw Object.assign(new Error(`payload directory missing: plugins/lazydeepseek/${directory}`), { code: 'ROUTE_PAYLOAD' });
    }
  }
  const { version, plugin, routes, mcp_rows, dsh_peer_pin } = validateDshRoutes(path.resolve(pluginRoot, '../..'));
  process.stdout.write(`${JSON.stringify({ status: 'pass', version, plugin, routes, mcp_rows, dsh_peer_pin })}\n`);
} catch (error) {
  process.stderr.write(`${JSON.stringify({ error: error.code ?? 'ROUTE_CHECK_ERROR', message: error.message })}\n`);
  process.exitCode = 1;
}
