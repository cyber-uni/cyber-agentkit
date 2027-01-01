---
'cyber-agentkit': minor
---

`headlessInvocation` and `headlessCommand` now cover OpenCode, Kilo Code, Cline, Crush, OpenHands, and the
Auggie CLI, which they reported as `unknown`. So `installedHarnesses` also reports the ones on `PATH`.
`modelFlag` is now optional: OpenHands takes no model on the command line, and `headlessCommand` throws when
given one.
