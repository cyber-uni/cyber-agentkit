# Enhance

Offers the owner of an `AGENTS.md` the newer wording of each section a plugin ships there, one section at a time, with
the owner's own sentences kept, and writes only what they approve. The owner who adopted a plugin's section, or who
lacks one, asks for it and gets each offer to approve or decline; a section the owner wrote themselves is left alone.
It is the cyber-agentkit counterpart of `buddy-agent-harness:enhance`, for any plugin's sections, found by id. It does
not judge or rewrite the owner's own sections, and it does not opt a file in to the instruction language.

It runs `cyber-agentkit instruction enhance`, which judges each plugin section against its history and plans the
offer; the agent holds the dialogue and applies the plugin's coverage test before a missing section is offered.

```text
/enhance AGENTS.md --root ../my-plugin
```

It ships in the `cyber-agentkit` plugin:

```text
/plugin marketplace add cyber-uni/marketplace
/plugin install cyber-agentkit@cyber-uni
```

## Research

Skipped: `buddy-agent-harness:enhance` is the prior art this generalises, and the design is decided in
`.agents/spec/instruction-enhance`.
