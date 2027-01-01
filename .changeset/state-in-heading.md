---
'cyber-agentkit': minor
---

`instruction check` warns when a state is written in a heading, as in `### **UC1** (assumed) — Title`, with the new problem `state-in-heading`. A state there was never read, and nothing said so. Write it alone on its own line under the heading. The warning fails the check only with `--strict`.
