---
"cyber-agentkit": patch
---

`skill check` no longer stops with `URI malformed` when a link holds a stray percent sign, as in `[x](100%.md)` or `[x](a.md#100%)`. The link is read as it is written, so it is reported like any other broken link, with the file that holds it.
