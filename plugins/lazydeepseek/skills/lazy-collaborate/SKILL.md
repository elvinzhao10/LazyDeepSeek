---
name: lazy-collaborate
description: "Coordinate a swarm on work that splits into independent deliverables. Use for explicit team or swarm requests and cross-dependent parallel work that benefits from worker handoffs."
---

# Collaborate on parallel work

Choose direct work, parallel tools, a small split, or a native team/workflow
based on ready outcomes, dependency depth, shared writes, and overhead. Honor
the requested workflow. Give workers the outcome, owned scope, dependencies,
relevant references, and the smallest check that proves their result. Let
them choose methods and repair within scope. Isolate overlapping writes.

1. **Size and refill the team.** Start independent outcomes together and
   expand when distinct work is ready. Group short related checks with an
   owner who has the context. Prioritize prerequisites. On hosts that release
   results only at batch end, keep fast prerequisites out of slow unrelated
   batches. Refill freed slots, split newly independent work, or reduce
   delegation when integration costs dominate.
2. **Delegate within one budget.** Share active-worker, total-spawn, time,
   and depth limits. A branch can work locally or delegate distinct child
   outcomes where the host permits it. The branch owns its join. On flat
   hosts, propose child work for the lead to dispatch. Use host controls
   for scheduling and avoid shell-launching agents to simulate nesting.
3. **Send handoffs to the affected owner.** Use native peer messages when
   exposed to the sender and lead relays otherwise. Peer messaging and
   nesting are separate capabilities. Address the actual consumer once.
   Use its result or artifact as receipt; retry only a missing or rejected
   handoff after native settlement. Share decision-changing updates in this form:

   ```text
   REF: brief.md@v3, scope section
   STATE: region A confirmed, region B unresolved
   NEXT: update the summary for region A
   ```

   Include decision-changing constraints. The lead can join accepted values
   directly when synthesis is trivial. Delegate substantial dependent work;
   pass accepted inputs with literal source IDs and locations; reread only missing or disputed facts.
   Confirm the previous writer stopped before transferring ownership.
4. **Accept current results.** Check artifact identity, input revisions,
   scope, and the focused check and result before releasing dependents.
   Record changing owners, results, and unresolved issues in the existing
   plan or board. On revision, mark only affected consumers and joins stale.
   Resume their owners with the changed inputs and retain independent
   accepted results. A late result for an old revision stays stale.
   For a linked dashboard plan, give one authorized writer the changed
   facts and evidence references. Refresh the user-visible canvas when a
   decision, dependency or verified result changes. Use the native visualization
   tool for a single titled widget when exposed; its saved receipt is sufficient.
5. **Check what matters.** Match the check to the output: behavior for code,
   units and tolerances for engineering, source support for research, brief
   and rendering for writing, totals and unmatched IDs for reconciliation,
   or state and handoff for operations. For calculations or builds, include a boundary case derived from the brief, independent of the implementation. Record provenance. Add
   wider checks when required by the project, a disputed fact, a failure,
   material risk, or a release milestone. Give each routine result one
   useful acceptance check without assigning an automatic reviewer.
6. **Close or resume cleanly.** Stop dispatch at acceptance or the shared
   limit and report outstanding work. Wait on native events; a timeout,
   acknowledgment, or appearing file does not establish completion.
   After restart verify retained results and native worker state before
   retrying side effects. Close task-owned workers, sessions, and apps.

## Native route

Managed 0.2.1-rc.5: delegate independent work to native children, relay handoffs through the lead and preserve returned agent identities. Wait on native child notifications or `wait_agent` when exposed; inspect `list_agents` only when state/occupancy is uncertain. `job_output` accepts job IDs, never child-agent IDs. Reuse existing children for changed scope and use a new dependent worker only for substantial ready work.

In 0.2.2-rc.5 and newer, use same-tree peer messaging or native team board only when exposed to the active role. Send a usable prerequisite directly to its named consumer as soon as ready; relay through the lead when peer tools are masked. Use native agent path names, avoid duplicate launches, and delegate deeper within shared tree depth and role limits. On tested 0.3.0 SDK builds `list_agents` reports tree-wide capacity; refill after settlement, track total spawns separately. `ACTIVATION_LIMIT_REACHED` means wait for cleanup/release or work locally, not repeated spawning.

On 0.3.0-rc.1, a resident peer can receive a message at capacity. Interrupted peers with parked input can retain slots. Resume the same peer when wanted; a settled peer may need an available slot. Keep rejected handoffs pending and retry only after capacity releases. With exposed `interrupt_agent`, a stop request is asynchronous and descendants it created may continue; inspect the owned tree and stop remaining unwanted descendants, then wait for real settlement before reassigning writes. If that tool is masked, use the host's stop controls and leave work explicitly unresolved until settled. Never substitute `job_kill` for child-agent cancellation.

If native Timeline is exposed, the lead assigns stable task IDs and batches changed leaves through `timeline_tasks`. Workers return ID, result or blocker, and artifact reference. Coordinators relay deltas to the lead. Use `timeline_pull` when resuming; keep timed reports off for routine work. Otherwise retain the selected host's task board and project record. No mandatory duplicate ledger.

[Native control tool catalog](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/tool-catalog.md)
