---
'cyber-agentkit': patch
---

`skill test` now records as a run's `actualModel` the model of its main loop, read from Claude Code's session transcript, instead of the model that counted the most input and output tokens. Before, a case that started a subagent or ran a helper on another model could report that model, so `modelChanged` listed cases whose runs never changed model, such as a Sonnet run recorded as Haiku. A subagent's model is no longer recorded at all. When the transcript cannot be read and the run called more than one model, that run records no model rather than guess ([#700](https://github.com/cyber-uni/cyber-agentkit/issues/700)).
