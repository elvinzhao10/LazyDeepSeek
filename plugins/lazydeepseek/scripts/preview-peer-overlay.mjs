import { readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const peerVersions = ['0.3.0-rc.4', '0.3.0-rc.2', '0.3.0-rc.1', '0.3.0-alpha.1', '0.2.2-rc.5'];
export const peerTools = ['send_message', 'list_agents', 'wait_agent'];

export function peerOverlay(patch, roles, { waitOnly = false } = {}) {
  if (!roles.length || new Set(roles).size !== roles.length) {
    throw new Error('select one or more distinct LazyDeepSeek role ids');
  }
  const presets = patch.flatMap(row => row.insert ?? [])
    .filter(row => row.name === '@deepseek-ai/dsh-agent-preset');
  return [
    { id: 'tool-subagent-control', config: { interrupt: false } },
    ...roles.map(role => {
      const preset = presets.find(row => row.config.id === role);
      if (!preset) throw new Error(`unknown LazyDeepSeek role: ${role}`);
      const config = structuredClone(preset.config);
      const mask = config.plugins.find(plugin => plugin.id === 'role-tools');
      if (!Array.isArray(mask?.config?.allow)) throw new Error(`missing role mask: ${role}`);
      const tools = waitOnly ? ['wait_agent'] : peerTools;
      mask.config.allow = [...new Set([...mask.config.allow, ...tools])];
      return { id: preset.id, config };
    }),
  ];
}

export function readPeerVersion(sdkRoot) {
  const manifest = JSON.parse(readFileSync(resolve(sdkRoot, 'node_modules/@deepseek-ai/dsh/package.json'), 'utf8'));
  if (!peerVersions.includes(manifest.version)) throw new Error(`peer preview requires dsh ${peerVersions.join(' or ')}`);
  return manifest.version;
}

export async function readPreviewPatch(sdkRoot) {
  readPeerVersion(sdkRoot);
  const sdk = resolve(sdkRoot);
  const yaml = await import(pathToFileURL(join(sdk, 'node_modules/js-yaml/dist/js-yaml.mjs')));
  const schema = yaml.DEFAULT_SCHEMA.extend([new yaml.Type('tag:yaml.org,2002:js', {
    kind: 'scalar', construct: expression => ({ expression }),
  })]);
  return yaml.load(readFileSync(new URL('../../../cordis.patch.yml', import.meta.url), 'utf8'), { schema });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [sdkRoot, ...roles] = process.argv.slice(2);
  if (!sdkRoot) throw new Error('usage: node preview-peer-overlay.mjs <isolated-sdk-root> [--wait-only] <role-id> [...]');
  const waitOnly = roles[0] === '--wait-only';
  console.log(JSON.stringify(peerOverlay(await readPreviewPatch(sdkRoot), waitOnly ? roles.slice(1) : roles, { waitOnly }), null, 2));
}
