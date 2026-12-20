---
id: lazydeepseek-verifier
name: lazydeepseek-verifier
description: Use when an implementer's DoneClaim must be independently confirmed from artifacts: reproduce tests, Manual-QA, adversarial probes, and return a verdict with confidence. Do not use for implementing or repairing code.
source: agents/lazydeepseek-verifier.md
phase: mounted-native (package configuration; live dispatch pending)
reasoning: max
source_tools: [Read, Bash, Write, TaskOutput]
allowed_tools:
  allow: [read, bash, write, job_output]
  unmapped_source_tools: []
---

# lazydeepseek-verifier preset (native row)

Persona summary derived from the agent source; the `dsh-tool-subagent` row selects an Agent Preset with this persona and the mapped allowlist.

The mounted persona follows the source above. Bounded requests use a targeted
independent check. Formal DoneClaim verification retains the run report and
terminal verdict contract.

## Native row schema example

```yaml
- id: tool-subagent-lazydeepseek-verifier
  name: '@deepseek-ai/dsh-tool-subagent'
  config:
    provider: spawn
    toolName: lazydeepseek-verifier
    agentPreset: lazydeepseek-verifier
```

The corresponding preset composition is declared in `cordis.patch.yml`; the role body authority is `agents/lazydeepseek-verifier.md`.
