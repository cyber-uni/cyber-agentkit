---
"cyber-agentkit": patch
---

`skill test` now counts a call to a stubbed skill however the model makes it. A call made by running the stub's reply script from a shell, with no skill call, was left out, so `skill-called` reported "found 0" for a call the stub had answered. A call made with the skill tool is still counted once. This covers stubs that run a reply script: those with `replies`, `patch`, or `files`.

For a case with such a stub, baseline runs recorded before this release are not reused, so its next test runs the baseline again. Every other case keeps its recorded baseline.
