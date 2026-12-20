# Host compatibility for 2.0.0

Vendor feeds were checked on 2026-12-19. These are separate from installed builds and previous observed compatibility. Newer vendor builds need their own native-session acceptance.

| Host or surface | Vendor feed | Observed compatibility |
| --- | --- | --- |
| Managed Desktop | [0.2.1-rc.5 installed](https://api.github.com/repos/deepseek-ai/deepseek-harness/releases?per_page=5) | 0.2.1-rc.5 native browser and hosted MCP |
| Public Apple Silicon Desktop | [0.3.0-rc.4 signed-download channel](https://www.deepseek.com/download/) | Installer staged; native UI acceptance on managed build separately |
| Public SDK preview | [0.3.0-rc.4](https://registry.npmjs.org/@deepseek-ai%2fdsh/latest) | rc.4 SDK: 13 role presets composed, native dashboard MCP lifecycle and native sibling messaging passed in isolated Node 24.24.0. Desktop acceptance remains on the managed build. |

Use the [host routes](host-routes.md) and [installation guide](../03-install-and-host-verification.md) for the selected native client. Keep native package pins and compatibility variants aligned with the installed host. Mainland releases are the primary targets where distinct channels exist. International editions with equivalent maintained capabilities are untested. Retired editions are outside active 2.0 support.

The 2.0 visual candidate passed the managed 0.2.1-rc.5 Desktop browser, saved revision activity and Agents board. Exact public 0.3.0-rc.4 bundled Desktop CLI passed native plugin lifecycle; isolated SDK sibling messaging passed. Public rc.4 desktop browser remains unverified. Check the matching [installation path](../03-install-and-host-verification.md) and [release notes](../../RELEASE_NOTES.md) before upgrading your active workspace.

For rc.4 use Node.js 24.22.3 or a newer compatible 24.x release (the native SDK declares `^24.22.3 || >=26.13.1`). The managed compatibility route retains its existing Node prerequisite. [SDK 0.3.0-rc.4 release](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.4).
