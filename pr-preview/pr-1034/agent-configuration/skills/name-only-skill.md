# Name-only Skill

> A skill that another skill loads by name, and that no user request should match — the minimal-description rule that enforces it, and why it is not "internal."

A **name-only skill** is loaded by name. No user request should match it.

It is useful for a capability that should run only when a specific caller asks for it — a rubric a judge loads to grade, or a fragment factored out of a longer procedure. Neither should self-activate because its subject comes up in conversation.

Major harnesses give no full support for this kind. Claude Code has `disable-model-invocation: true`, which stops automatic loading, but a skill with that flag [cannot be preloaded into a subagent](https://code.claude.com/docs/en/sub-agents#preload-skills-into-subagents), because preloading draws from the same set the model may invoke.

The workaround is a fixed `description` that gives the model nothing to match against. It works on every harness, and it keeps the skill preloadable.

Because of the workaround, a name-only skill makes a poor slash command: the menu shows only the marker, so the user cannot tell what the skill does. Name-only skills therefore often set `user-invocable: false` too.

This makes a name-only skill almost the opposite of a [Command](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/agent-configuration/skills/commands/):

| Kind | Selection | Visibility |
| --- | --- | --- |
| [Command](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/agent-configuration/skills/commands/) | explicit (the user types `/<name>`) | user |
| **Name-only skill** | **by-name (a caller names it)** | agent-only |

## The rule

> **A name-only skill's description is kept to the minimum.**

The `description` is the only thing a model matches against. Write exactly `By name only`:

```yaml
---
name: release-rubric
description: "By name only"
user-invocable: false
---
```

A second form, `Partial Skill: ` followed by text, marks a fragment that says why it is never loaded on its own. The `skill` skill checks both forms (TRG-5 and TRG-6).

Never leave the description blank or out. Claude Code then [uses the first line of the body](https://code.claude.com/docs/en/skills#frontmatter-reference), which can match.

Name-only skills can share one description. Their `name` tells them apart, and it is how callers address them. What the skill is, who calls it, and what it returns go in the body or the `README.md`.

`user-invocable: false` alone does not make a skill name-only. See [Selection and Visibility are not the same question](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/agent-configuration/skills/overview/#selection-and-visibility-are-not-the-same-question).

## Not "internal"

"Name-only" describes _how the skill is chosen_, not _who is allowed to choose it_. Any skill or agent can load one, as long as it knows the name. A name-only skill can live in the plugin that uses it most, or in another one; its caller addresses it the same way.

Since a caller names what it depends on, a skill can be swapped by changing the name the caller resolves. When a project should be able to replace what a caller loads without editing the caller, use a [reference](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/reference-system/): references layer across plugin, user, and repository tiers.

## Relation to Governance

A name-only skill whose **effect** is _reference_ rather than _action_ is read as criteria instead of executed as steps — a producer loads it to align, a judge loads it to grade. See [Governances](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/agent-configuration/skills/governances/).

## Related

- [Skills](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/agent-configuration/skills/overview/) — Selection, Visibility, and Effect axes
- [Governances](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/agent-configuration/skills/governances/) — rule sets with a reference effect
- [Commands](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/agent-configuration/skills/commands/) — the user-visible, explicit-selection counterpart