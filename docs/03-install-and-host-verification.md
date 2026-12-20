# Package delivery

## 2.0.1 installation and upgrade checklist

[Host versions and observed compatibility](reference/host-status-2.0.0.md).

1. Select the supported route for your installed DeepSeek Harness client. Use official host documentation for account configuration.
2. Select the checksummed versioned archive or immutable published source revision. Keep the previous package and its receipt for recovery.
3. Follow the durable lifecycle and native plugin or connector instructions below for the selected host. Keep existing user configuration and project records.
4. Start a fresh native session. Confirm the expected plugin or MCP connector is available. Open a disposable plan in the host browser using the returned local dashboard URL and access key.
5. Confirm project identity and one real workflow. Package readiness, live connector discovery, hosted execution and native browser rendering are separate observations.

### Install the versioned archive

The [v2.0.1 release page](https://github.com/elvinzhao10/LazyDeepSeek/releases/tag/v2.0.1) provides immutable assets once published. Download `SHA256SUMS` and the matching native plugin tarball listed below. The primary `lazydeepseek-v2.0.1.tar.gz` is the source archive. Verify the archive entry in `SHA256SUMS` before extracting or installing. The commands below use the local host installation path; keep the extracted directory or package prefix while referenced. Use a disposable workspace/profile for initial acceptance. The durable GitHub-pinned lifecycle is described separately below.

Select the archive whose DeepSeek Harness peer matches your installed runtime:

| Harness runtime | Plugin tarball |
| --- | --- |
| Managed 0.2.1-rc.5 | `lazydeepseek-2.0.1-dsh-0.2.1-rc.5.tgz` |
| Historical 0.3.0-rc.1 (v2.0.0 release) | `lazydeepseek-2.0.0-dsh-0.3.0-rc.1.tgz` |
| Historical 0.3.0-rc.2 (v2.0.0 release) | `lazydeepseek-2.0.0-dsh-0.3.0-rc.2.tgz` |
| Historical 0.3.0-rc.4 (v2.0.0 release) | `lazydeepseek-2.0.0-dsh-0.3.0-rc.4.tgz` |

The preview archives remain available from the [v2.0.0 release](https://github.com/elvinzhao10/LazyDeepSeek/releases/tag/v2.0.0), with that release’s checksums. For rc.4 use Node.js 24.22.3 or a compatible newer version per the SDK requirement. Use a disposable profile and verify the package list:

```sh
dsh plugin --profile acceptance add "/absolute/path/to/matching-lazydeepseek-2.0.1.tgz" --ignore-scripts
dsh plugin --profile acceptance list --depth 0
```

Managed 0.2.1-rc.5 and SDK 0.3.0-rc.4 both accepted their matching local archives and listed LazyDeepSeek 2.0.0. A clean profile may fetch pinned dependencies from the package registry and report missing peer dependencies until it has the corresponding native composition. Verify the installation and composed host separately. Preserve host-specific peer pins.

After installation, inspect the exact plugin or connector in the selected host, open a local dashboard on a sample workspace, and reload it. Use the corresponding host uninstall/remove operation to leave the disposable profile clean, and retain the previous archive for rollback.




**Platform audit 2026-10-27:** the earlier integration mapped its 13 roles to Agent Presets. The 2.0 host-status table records subsequent compatibility variants; isolated SDK checks do not establish a live host session. See the current platform status before host actions. `--dump-config` may initialize a missing profile and is not a read-only probe in that case.

This page explains the deployment boundary in code terms. A plugin package contains files a host may load; it does not contain the host's profile registry, session state, or connector process table.

## Native route and host readiness

LazyDeepSeek is prepared as a native DeepSeek Harness plugin: `plugins/lazydeepseek/`
is the payload directory. The repository root is the npm-style package boundary: its `package.json` (`dsh` key plus the
exact `0.2.1-rc.5` peer pin) and `cordis.patch.yml` rows, with the payload under
`plugins/lazydeepseek/`. The public repository is the source for pinned-SHA
installation; fresh host readiness still requires observation. The supported route IDs
are `dsh-plugin-git-sha` (the full-plugin route) and `manual-skills-mcp-fallback` (recovery only, mutually exclusive
with a full-plugin route in the same project). v2 records native mode as
`invoke-documented`, `observe-only`, `descriptor-only`, or `unavailable`;
public label as `documented-tested`, `documented-untested`,
`observed-build-specific`, or `unavailable`; and evidence scope as `package`,
`probe`, or `current-session`. Package readiness does not prove a live host.

Automatic workflow selection uses task risk and complexity to select the
smallest sufficient existing workflow. Before a fresh host observation, this is
only a selection record; it does not prove a workflow loaded or dispatched.

## Durable lifecycle

After the official tag is published, select `https://github.com/elvinzhao10/LazyDeepSeek/tree/v2.0.1` as the verified source revision for onboarding or update. Preserve the previous version and its receipts. Use the matching native host route. The local archive procedure above does not create a durable source lifecycle receipt.

Prerequisites are **Node.js LTS 24 (recommended) or 22 (supported alternative)**
and **Git**. SDK 0.3.0-rc.4 specifically requires Node.js `^24.22.3 || >=26.13.1`; the managed lifecycle also accepts Node.js LTS 20 for compatibility (the
lifecycle CLI
and the plugin's MCP launchers are local processes). Bootstrap `onboard`
only from `https://github.com/elvinzhao10/LazyDeepSeek.git`. After promotion use
`node "<install-root>/LazyDeepSeek/launcher.js"` for `update`, `status`, and
plan-first `offboard`. The exact tree is
`LazyDeepSeek/{active.json,launcher.js,releases/,receipts/,rollback/,staging/,locks/}`;
the bootstrap checkout may be deleted.

Default install roots are `~/Library/Application Support/LazySeries` on macOS,
`${XDG_DATA_HOME:-~/.local/share}/lazyseries` on Linux, and
`%LOCALAPPDATA%\LazySeries` on Windows. A moved same-version ref requires
`--confirm-revision <full-sha>`. A stale Node runtime requires scoped
offboard/re-onboard, not receipt edits. Platform paths are package behavior,
not host proof: **HOST READINESS: PENDING** until current observation.

## DeepSeek Harness git-spec install (primary route)

**Recommended first step:** run the native onboarding script from the
repository root:

```bash
bash scripts/install.sh
```

It verifies Node.js LTS 20+ and Git, checks the dsh package boundary (root
`package.json` `dsh` key + `cordis.patch.yml` + committed prebuilt `lib/`,
version agreement), runs `scripts/lazydeepseek-load-check.sh` and
`scripts/lazydeepseek-plugin-doctor.sh` (host=package), prints the exact
install command below with the GitHub repository URL (copied to the clipboard
on macOS), and — with `--project <absolute-project-root>` — additionally runs
the durable lifecycle onboard. It performs no network calls in its package
checks, never edits host configuration, and ends with
`PACKAGE READINESS: full` plus `HOST READINESS: PENDING`. Inside DeepSeek
Harness, the `/lazy-onboard`, `/lazy-update`, and `/lazy-offboard` command
entries guide the same flows on interactive surfaces.

The manual walkthrough remains canonical:

Install LazyDeepSeek into a dsh profile through the `dsh plugin` verb set:

1. Confirm the pinned host: `dsh --version` reports exact `0.2.1-rc.5`, and
   `dsh --profile <name> --dump-config` composes cleanly.
2. After approval, run the git-spec install for the repository pinned to a
   full commit sha (the printed form is
   `dsh plugin --profile <name> add <repository-url>#<commit-sha>`). The
   GitHub release tarball asset is the pinned alternate; a local checkout
   installs with `./lazydeepseek` as the spec. The npm registry is not used
   for this package, and no build scripts run (prebuilt `lib/` is committed,
   so the pnpm allowBuilds gate never applies).
3. Prerequisites for the local launchers: **Node.js LTS 24 (recommended) or
   22 (supported alternative)** — the lifecycle also accepts Node.js LTS 20
   for compatibility — plus **Git** and **Python 3.10+** on `PATH`. Enabling
   the plugin grants it code-execution trust.

During development you can validate the package without installing:

```bash
bash plugins/lazydeepseek/scripts/lazydeepseek-load-check.sh
```

That is a package validation, not an install and not host proof.

**Update flow:** select the published release commit or verified archive and
reinstall that pinned spec into the same profile. Maintainers update versions
and regenerate the route contract before publishing; users do not edit them. Source edits are not hot reload; a catalog
refresh is not a plugin update. Generated hooks, launchers, and skills live in immutable receipt-owned
`$DSH_HOME/lazydeepseek/runtimes/<identity>/` directories. Identity includes
package location, runtime content, and profile, so a same-version change gets a
separate directory; the hooks bridge parses its config once per session, so restart the
session after a hooks regeneration.

**Removal flow:** `dsh plugin --profile <name> remove lazydeepseek`, then
confirm the selected bundle rows and processes are absent in a fresh session.
Preserve project `.lazydeepseek/` evidence by default; generated-runtime removal
is a separate exact receipt-owned operation. See [Safe removal](08-safe-removal.md) for the receipt-scoped
protocol.

## Host onboarding

Open or link the durable release selected by `status` in DeepSeek Harness, give the agent
`https://github.com/elvinzhao10/LazyDeepSeek`, and type `onboard`. The agent runs
safe package checks and reports package readiness separately from host
readiness. Before a plugin, Skills, connector, or credential
change it asks for approval, then gives one exact action and waits. After the
response it inspects the host; any reload/new-session step is separate.
Observation happens in a **fresh session**: one real skill/command plus every
expected MCP connection. If host inspection is unavailable, a user-pasted
verbatim status or screenshot is observed evidence; otherwise **HOST
READINESS: PENDING**.

Route status is explicit: the git-spec install route (`dsh-plugin-git-sha`)
is the **default full-plugin route**. The `manual-skills-mcp-fallback` is
recovery only. Package checks never upgrade any route to host proof.

## Copyable versus observed state

`plugins/lazydeepseek/` can be copied and checked in isolation. `scripts/lazydeepseek-load-check.sh` inspects the selected package root, manifests, inventories, declarations, executable scripts, and tooling contract. `scripts/lazydeepseek-plugin-doctor.sh` adds health diagnostics. Neither script asks a host to install a plugin or open an MCP connection.

The host is a second runtime. DeepSeek Harness chooses how plugins are discovered, when
hooks receive events, and when MCP launchers are spawned. The package models
that with declarations and tests; it deliberately does not scan or mutate
host-owned paths to infer success.

## Two evidence channels

```mermaid
flowchart LR
    Copy["copied package"] --> Check["load-check / doctor"] --> Ready["package readiness"]
    Host["DeepSeek Harness"] --> Session["new/reloaded session"] --> Live["observed integration"]
    Ready -. does not imply .-> Live
```

The first channel supports claims about package contents. The second supports claims about host loading. Keeping the channels separate is what lets uninstall be safe: package removal cannot guess where a host stored plugin or connector data.

## Delivery surfaces

The **full plugin route** uses the DeepSeek Harness git-spec install flow above. The root
`cordis.patch.yml` composes 19 canonical skills plus ten command-only skill
projections, twenty service command registrations, thirteen full-persona
`dsh-tool-subagent` role tools, seven supported bridge events, and six MCP rows.
PermissionRequest and PostToolUseFailure are degraded synthesized observations.
Interactive command visibility and role dispatch require fresh-session proof;
`.mcp.json` is the package/manual template, not the native registration source.

The recovery-only **`manual-skills-mcp-fallback`** imports
`plugins/lazydeepseek/skills/` only and adds six manual local MCP connectors; it
excludes commands, agents, and hooks. Full plugin/manual coexistence is
unsupported: stop the session, remove only old LazyDeepSeek entries through the
host UI, choose one route, start a new session, and verify it.

### Read-only preflight

Never inspect or mutate private DeepSeek Harness registries or configuration by hand.
This package preflight remains read-only:

```bash
bash plugins/lazydeepseek/scripts/lazydeepseek-dsh-preparation-check.sh \
  --project-dir "<absolute-project-root>"
```

It prints `HOST_PREPARATION=not-applied`, `HOST_MUTATION=none`, and
`HOST_READINESS=pending`; `--apply` refuses.

Automated package verification is defined by the product CI workflows (Ubuntu
and macOS jobs). Supplied host observations are historical macOS reports; they
do not establish a current native host session. A host that has not been
observed in a fresh session remains **HOST READINESS: PENDING** regardless of
package evidence.
The fallback's exact non-mutating six-entry JSON — with absolute
release-local `server.sh` arguments, `cwd`, `CWD`, and `CLAUDE_PROJECT_DIR`
set to the consumer project — is in
[Host routes](reference/host-routes.md#manual-connector-specification).

The detailed host adapters are in [Host capability matrix](10-host-capability-matrix.md)
and [Host routes](reference/host-routes.md).
