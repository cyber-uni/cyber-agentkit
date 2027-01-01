---
"cyber-agentkit": patch
---

Run the stub of a forked skill on a subagent. `skill test` dropped `context: fork` from a stub, so it ran inline and its caller saw the reply as something it had written itself, where the real skill returns a tool result. The stub now keeps `context`, and `agent` unless the stub runs its reply script. It also drops `disallowed-tools`, which could stop that script.
