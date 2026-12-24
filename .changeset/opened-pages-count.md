---
"cyber-agentkit": patch
---

`skill test` no longer reuses a baseline, a recorded run without the skill, after a change to another skill that the run read by opening its files. Before, another skill of the plugin counted only when the run called it, so the skill could be compared with a result that no longer held. When it cannot be told which skills a run opened, such as when it searched the whole plugin or its tool calls were not recorded, every other skill counts.

A baseline recorded before this version does not say which files its runs opened, so in a plugin with more than one skill it runs again once, and `baseline rerun:` says why.
