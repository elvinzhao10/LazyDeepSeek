# Opt-in peer collaboration for DeepSeek Harness

This opt-in overlay enables native `send_message`, `list_agents`, and
`wait_agent` for explicitly selected LazyDeepSeek role presets. It retains
their existing tools and personas. Other roles keep their existing masks;
interruption stays disabled. Messaging does not grant delegation, file edits,
or a broader shell surface.

Use the build-matched candidate in an isolated profile with **0.2.2-rc.5**,
**0.3.0-alpha.1**, **0.3.0-rc.1**, **0.3.0-rc.2**, or **0.3.0-rc.4**. The managed 0.2.1-rc.5 route uses lead-relayed
handoffs. The overlay is opt-in on the tested versions. The native
probe establishes the tool route in an isolated runtime. Desktop session
readiness still requires an in-app check.

From the candidate package root, generate an overlay using its staged SDK:

```bash
node plugins/lazydeepseek/scripts/preview-peer-overlay.mjs \
  /absolute/isolated-sdk-root \
  lazydeepseek-implementer lazydeepseek-reviewer > /absolute/peer-preview.patch.json
```

The generator checks the declared versions and requires distinct, known role IDs.
For a coordinator that needs only its child completion notices, generate
the overlay with `--wait-only lazydeepseek-orchestrator` after the SDK
path. This adds only `wait_agent` to the selected coordinator's tools.
Keep the coordinator's turn active while its named children finish, then
read the delivered result before handing it to the parent. When the host
depth is one, dispatch the leaf roles from the root.
Pass the generated file as a final
`--patch /absolute/peer-preview.patch.json` argument when launching that
isolated preview profile. It patches the preview host's existing
`tool-subagent-control` row and selected preset configurations; it does not
register a duplicate control tool. Omit this argument to disable the overlay.
Regenerate it after changing role configuration because DSH replaces the
selected preset's whole configuration.

Workers use native `list_agents` names and `send_message` to communicate
within the same live subagent tree. Acceptance supplies a message id; a reply
is a separate message. `wait_agent` waits for the caller's inbox and does not
return its content. A message never completes a task, transfers file ownership,
or authorizes changes beyond the recipient's assignment.

The local check exercises actual native AgentLoop, subagent service, control
tools, and role restrictions with a deterministic local model adapter:

```bash
node plugins/lazydeepseek/scripts/preview-peer-check.mjs \
  /absolute/isolated-sdk-root /absolute/peer-result.json
```

It checks sibling discovery and delivery, the recipient's inbox transition,
inbox waiting, rejection across separate trees, and masked spawn/interruption.
Selected implementation/review roles retain their different filesystem
capabilities; an unselected explorer gets no peer tools. It does not exercise
hosted inference, cold resume, desktop activation, or agent reasoning quality.
The runtime uses no provider credentials, blocks fetch, and disposes its
temporary native context.

Native semantics are documented for the tested versions.
[0.2.2-rc.5 subagent controls](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/dsh-v0.2.2-rc.5/packages/subagent/tool-subagent-control/README.md) ·
[0.3.0-alpha.1 subagent controls](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/dsh-v0.3.0-alpha.1/packages/subagent/tool-subagent-control/README.md) ·
[0.3.0-rc.1 subagent controls](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/dsh-v0.3.0-rc.1/packages/subagent/tool-subagent-control/README.md)

The tested 0.3.0 SDKs use a capacity pool for the entire live subagent
tree. The root itself takes no slot. When admission returns
`ACTIVATION_LIMIT_REACHED`, keep the pending work with its owner until
a slot becomes available or handle that work in the current branch.
The native service rejects over-capacity dispatch immediately. Cleanup
releases the slot for reuse. Track cumulative worker count separately.

In 0.3.0-rc.1, `list_agents` reports both occupied slots and each member's
turn status. If the host exposes interruption, a stopped turn can leave
its queued input parked and its slot occupied. Use the resident worker's
known name to resume still-needed work. The send receipt records inbox
acceptance. Wait for the reply or result, then refill from ready
dependencies after settlement releases capacity. The listing includes
retained sessions, so consult it when a recipient or occupancy is uncertain.
