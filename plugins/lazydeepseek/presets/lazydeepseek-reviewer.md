---
id: lazydeepseek-reviewer
name: lazydeepseek-reviewer
description: Use for multi-angle plan and code review: overreach, missing tests/docs, slop, and execution risks, with PASS/FAIL verdicts. Do not use for implementing, editing, or running QA.
source: agents/lazydeepseek-reviewer.md
phase: mounted-native (package configuration; live dispatch pending)
reasoning: max
source_tools: [Read, Bash, TaskOutput]
allowed_tools:
  allow: [read, bash, job_output]
  unmapped_source_tools: []
---

# lazydeepseek-reviewer preset (native row)

Persona summary derived from the agent source; the `dsh-tool-subagent` row selects an Agent Preset with this persona and the mapped allowlist.

The mounted persona is the reviewer body in the source above. The role
returns an independent, evidence-backed verdict within the assigned scope.

## Native row schema example

```yaml
- id: tool-subagent-lazydeepseek-reviewer
  name: '@deepseek-ai/dsh-tool-subagent'
  config:
    provider: spawn
    toolName: lazydeepseek-reviewer
    agentPreset: lazydeepseek-reviewer
```

The corresponding preset composition is declared in `cordis.patch.yml`; the role body authority is `agents/lazydeepseek-reviewer.md`.
