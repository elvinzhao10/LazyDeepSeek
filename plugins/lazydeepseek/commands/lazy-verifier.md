---
description: "Verify the requested outcome independently using current evidence and the checks required by its workflow."
argument-hint: "[task-id]"
skills: lazy-verifier
---

Use the `lazy-verifier` skill for this request.

$ARGUMENTS

# /lazy-verifier

```
/lazy-verifier [task-id] [--adversarial=all|class1,class2]
```

For a bounded claim, use the smallest independent check that can change the
verdict. For a formal task, follow its DoneClaim evidence and report contract.
An explicit adversarial selection applies to the requested checks, and formal
gates retain their required coverage. Return the verdict, exact observable and
evidence references. State any proof the current environment cannot provide.
