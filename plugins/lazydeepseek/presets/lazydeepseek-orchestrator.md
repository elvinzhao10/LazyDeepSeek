---
id: lazydeepseek-orchestrator
name: lazydeepseek-orchestrator
description: Use when a plan must be executed end to end: task selection, parallel implementer dispatch, evidence gating, merge decisions, and completion. Do not use for implementing product code directly or for single-file edits.
source: agents/lazydeepseek-orchestrator.md
phase: mounted-native (package configuration; live dispatch pending)
reasoning: high
source_tools: [Read, Bash, Edit, Write, Agent, TaskOutput, TodoWrite]
allowed_tools:
  allow: [read, bash, edit, write, subagent, job_output, todo_write]
  unmapped_source_tools: []
---

# lazydeepseek-orchestrator preset (native row)

Persona summary derived from the agent source; the `dsh-tool-subagent` row selects an Agent Preset with this persona and the mapped allowlist.

The mounted role follows the source above. It coordinates the approved
plan, adaptive dispatch and evidence-backed completion.

## Native row schema example

```yaml
- id: tool-subagent-lazydeepseek-orchestrator
  name: '@deepseek-ai/dsh-tool-subagent'
  config:
    provider: spawn
    toolName: lazydeepseek-orchestrator
    agentPreset: lazydeepseek-orchestrator
```

The corresponding preset composition is declared in `cordis.patch.yml`; the role body authority is `agents/lazydeepseek-orchestrator.md`.
