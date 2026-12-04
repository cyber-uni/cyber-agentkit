---
'cyber-agentkit': patch
---

Stop shipping each skill's `evals/` folder in the npm package. Its fixtures include test files the publish gate rejects, and nothing reads them from an installed package.
