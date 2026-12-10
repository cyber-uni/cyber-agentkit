---
"cyber-agentkit": minor
---

`skill test` adds built-in skill-call checks over the run's skill-call log: `skill-called` and `skill-not-called` (`{ skill, with, matches, count, min }`, and `first: true` on `skill-called`) and `skill-before` (`{ first, after }`). A name matches with or without the plugin prefix, a stub's name matches its calls, and a failure lists the run's skill calls ([#583](https://github.com/cyber-uni/cyber-agentkit/issues/583)).
