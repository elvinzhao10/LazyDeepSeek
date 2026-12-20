# LazyDeepSeek 1.4.1 native integration

Release 1.4.1: 2026-11-01. The maintainer authorized final audit and publication; published tags and release assets are the distribution authority.

DeepSeek Harness rc.5 loads the native bundle, Agent Presets, MCP/hook bridges and scoped Ralph. Native preset labels and a bilingual Plugins settings page reuse host components and the shared subagent settings document. The orchestrator exposes host-owned jobs and Goals; leaf role restrictions remain intact. Fully quit/reopen Desktop after installation.

## Native versus portable behavior

The app owns plugin discovery, native tools, user settings, model/provider selection, permissions and live sessions. This package contributes the appropriate manifests/project assets and bridges. The shared local dashboard, verification and run ledger remain package capabilities; a working browser fallback is not native embedding. Do not start a parallel loop/scheduler or copy host settings into package state. Simple requests stay direct.

## Current host versions

The managed bundle targets 0.2.1-rc.5. On December 12 the public macOS
Desktop download and npm preview both advanced to 0.3.0-rc.1. Use the
matching exact-pin LazyDeepSeek candidate for this preview. Its SDK passed
isolated role composition and peer delivery. The signed Desktop build
restored a project and interactive HTML widget in its native Browser.
The Session panel can open a child agent in
the right sidebar, and the on-demand MCP connector configuration is shared
with the preceding alpha.1 SDK.

On December 14, the npm preview advanced to 0.3.0-rc.2. The public macOS
Apple Silicon download still served rc.1 at the time of the check. Choose
the exact-pin candidate for the installed host. The rc.2 release addresses
startup with legacy agent configuration and advertises Computer Use in
the built-in plugin settings. Enable that feature only for work that needs it.
[0.3.0-rc.2 release](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.2)

An older profile can carry a nonempty `agents` value in the `agent-loop`
configuration. The signed rc.1 Desktop CLI rejects that value at startup.
If you still run rc.1, remove the obsolete field from a copy of the profile
patch or select a clean profile. The rc.2 SDK starts with the old value
present and leaves the profile file intact. Use native Agent Presets and
explicit dispatch for agents the older profile was meant to create.
[Vendor compatibility change](https://github.com/deepseek-ai/deepseek-harness/commit/fa95a067ea9f485d84d287ad4ca09f4b22da0fe5)
[Official desktop download](https://www.deepseek.com/download/) ·
[0.3.0-rc.1 release](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.1)

On managed Desktop 0.2.1-rc.5, open **Plugins → Installed plugins →
lazydeepseek** to inspect the mounted rows. A signed-in check showed
13 native presets, 13 delegation tools and six MCP bridges running,
including the status dashboard. The built-in **LazyDeepSeek** settings
page shows the host's current recursion and active-worker limits. The
observed profile used depth 1 and eight active workers. Size independent
work to the current limit and relay handoffs through the lead when the
profile or role cannot delegate deeper. Running component rows verify
discovery. Confirm dispatch separately from a session using the intended
preset and workspace.

The 0.3.0-rc.1 macOS installer CLI starts the project dashboard with the
bundled Node runtime. The native LazyDeepSeek launcher selects that runtime
when present, so the MCP service can open under a shell with no system
`node` on PATH. The isolated installer CLI check covered open,
authentication, status, and stop.

For a 0.3.0-rc.1 CLI preview, pass the bundled
`plugins/lazydeepseek/templates/alpha4-mcp-on-demand.patch.yml` with
`dsh --profile <profile> --patch <absolute-overlay-path>`. It loads
context graph, code intelligence, and docs tools per agent as needed.
Short catalog descriptions keep the initial tool list compact.
The dashboard, run ledger, and verification tools are available from
startup. A worker can request its own needed tools and pass the resulting
artifacts or findings to peers. Use the full server rows supplied in the
overlay when adapting the launch paths. Use eager discovery for sessions
that routinely need these tools or call them directly from PTC scripts.
Native role policy also checks MCP calls registered directly in a role's
scope.
[Native on-demand loading](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.1/packages/mcp/mcp-client/README.md#on-demand-tool-loading)

A separate exact-pin 0.2.3-alpha.4
candidate passed package checks, role composition and headless native boot
with Node 24.22.3. The December 11 SDK release is 0.3.0-alpha.1. Its
verification mounts SessionData before SessionProjection and uses the
Agent registry instead of the removed declarative AgentLoop list.
[0.3 release](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-alpha.1) A disposable alpha.4 profile with current plugin files also
opened, authenticated, and stopped the project dashboard through the
host's mounted MCP registry. Use Node 24.22.3+ in the 24.x series or 26.13.1+ for
alpha.4. Its Desktop browser still needs a live check. The implementer supports the native patch tool when the
host exposes it. The orchestrator uses the single-file Write and Edit tools.
[Upstream releases](https://github.com/deepseek-ai/deepseek-harness/releases)

## Follow active work in DeepSeek Timeline

DeepSeek Harness 0.3.0-rc.1 includes the experimental **Plugins → More →
Timeline**. In a main session with Timeline tools available, use the progress
strip to open its task tree. Select a task to see its status, blocker, notes,
and history. Delegated workers can report changes to the lead, who updates
the shared tree. The registered LazyDeepSeek plan and its decision history
remain available in the project dashboard across sessions.

For task tracking without periodic model summaries, turn off **Generate
timed reports**. With **Replace Todo tools** selected, use the tree for
session task updates. Record blockers and verified handoffs as they
change. Use Timeline's native export for a session checkpoint when you
need to continue from another session.

For a disposable public 0.3.0-rc.1 CLI profile that has no Timeline
instance, pass the bundled
`plugins/lazydeepseek/templates/rc1-timeline-task-tree.patch.yml` as
`--patch <absolute-overlay-path>`. It enables the built-in Timeline
task tree with timed reports and automatic sidebar opening disabled.
If Timeline is already enabled in Desktop, adjust its existing settings.
The lead assigns task IDs and records handoffs. Workers relay those IDs
and accepted artifact references to their parent. Use `timeline_pull`
to resume unfinished work and keep decisions in the project dashboard.
[DeepSeek Timeline guide](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.1/packages/experimental/timeline/README.md)

## Open the dashboard in the browser

Call the status-dashboard MCP tool `dashboard_service` with `action: open`
and the project ID. Omit `run_id` to open an initialized project overview,
or pass an existing run ID for its run views.

In DeepSeek Harness Desktop, click the returned URL in chat when the link
preference is set to **In-App Sidebar**. You can also open **Browser** from
the right sidebar and paste the URL. The Desktop Browser uses a native webview
and accepts loopback addresses on the local machine. On macOS with rc.5, the packaged dashboard service
rendered a bound test project and run inside Browser. The native Refresh
control reconnected to the same run without asking for the access key again.
Both the managed 0.2.1-rc.5 build and the public 0.2.2-rc.5 build
restored a selected plan in the project dashboard. The 0.2.2-rc.5
check used its version-matched package in the signed-in Desktop Browser.
The alpha.4 candidate has native MCP evidence and still needs a Desktop
Browser check.

From DeepSeek Web or CLI, open the URL in a system browser on the machine
running the dashboard. The DeepSeek Web Browser uses an iframe, and the
dashboard's content policy blocks framing. The `open` response gives both
paths without changing client settings.
[rc.5 Sidebar Browser](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.1-rc.5/packages/client/ui-sidebar-browser/README.md) ·
[rc.1 Sidebar Browser](https://github.com/deepseek-ai/DeepSeek-Harness/blob/dsh-v0.3.0-rc.1/packages/client/ui-sidebar-browser/README.md)

Use the complete loopback URL returned by the service. Read the protected
access key locally and paste it into the dashboard's Connect form. Keep the
key out of URL parameters, conversation transcripts, and screenshots. If the
host browser cannot reach that loopback address, use the system browser on
the machine running the service.

## Acceptance and release gates

- Package: version classification, load/contract checks, relevant adapter regressions and extracted-archive validation.
- Host: record exact client/build/route, verify one command/Skill, roles/hooks as applicable and six project-bound MCP connections. These model-driven tests remain deferred; absent evidence stays pending.
- Release: green CI at the exact PR head, matching 1.4.1 runtime/manifests, self-contained archives and recorded digests. After maintainer authorization, merge the verified head, tag the merged revision, run the gated release workflow and verify the published asset. Keep auto-merge disabled and do not bypass failed gates.

See [platform audit](platform-status-2026-10-30.md) for first-party documentation, build distinctions and known limits; [host capability matrix](../10-host-capability-matrix.md) for route-specific contracts; and [release notes](../../RELEASE_NOTES.md) for the complete combined scope. Historical dated records retain their original version and observations.
