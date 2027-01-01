# Gateway Skill

> What gateway skills are — a skill that is the way in to an agent definition, and invokes that agent.

A **gateway skill** is the way in to an [agent definition](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/agent-configuration/skills/persona/). The user, or the agent in the session, reaches the skill, and the skill invokes the agent to do the work.

A skill that sends a request to one of its own commands is a [router skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/agent-configuration/skills/router-skill/).

## Why put a skill in front of an agent

The two artifacts give different things:

- **The skill** gives a name the user can type, and a description that a request can match.
- **The agent definition** gives a separate context, a system prompt, and limits that a skill cannot express, such as a tool allowlist or `maxTurns`. See [What still requires an agent definition](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/agent-configuration/skills/overview/#what-still-requires-an-agent-definition).

A gateway skill joins them. The session keeps only what the agent returns, not the files it read on the way.

## Responsibilities

- **Brief the agent** — the agent starts without the conversation, so the skill passes on the task, what the user named, and what to return.
- **Invoke the agent** — by name.
- **Hand back the result** — report what the agent returned.

Keep the agent's rules in the agent definition. A gateway skill that repeats them leaves two copies to keep in step.

## Example

A project wants `/security-audit` to run in an agent that can read files and nothing else. The agent definition holds the role and the limits:

```markdown
---
name: security-auditor
description: Audits a change for security defects. Invoked by the security-audit skill.
tools: [Read, Grep, Glob]
model: sonnet
---

You are a security auditor. Report each defect with its file, its line,
and the input that triggers it. Change nothing.
```

The gateway skill is the way in:

```markdown
---
name: security-audit
description: Audit a change for security defects. Use it for "is this safe", or "audit this branch".
---

# Security audit

1. Invoke the `security-auditor` agent. Name the files or the branch to audit.
2. Report the defects it returns, and change nothing until the user says which to fix.
```

Save the first as `.claude/agents/security-auditor.md` and the second as `.agents/skills/security-audit/SKILL.md`, or wherever your harness reads skills. Not every harness loads agent definitions from a plugin: see [Plugin components](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/agent-configuration/skills/commands/#plugin-components).

### In Claude Code: fork the skill

Claude Code can do the invocation from frontmatter. With [`context: fork`](https://code.claude.com/docs/en/skills#run-skills-in-a-subagent) and `agent`, the skill runs in that agent, and the skill body becomes the agent's task:

```markdown
---
name: security-audit
description: Audit a change for security defects. Use it for "is this safe", or "audit this branch".
context: fork
agent: security-auditor
---

Audit $ARGUMENTS for security defects.
```

A forked skill does not see the conversation, so the body and the arguments must say all the agent needs.

## Related

- [Router Skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/agent-configuration/skills/router-skill/) — the way in to several commands
- [Persona](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/agent-configuration/skills/persona/) — what an agent definition holds
- [Skills](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/agent-configuration/skills/overview/) — Selection, Visibility, and Effect axes
- [Claude Code — subagents](https://code.claude.com/docs/en/sub-agents) — agent-definition frontmatter