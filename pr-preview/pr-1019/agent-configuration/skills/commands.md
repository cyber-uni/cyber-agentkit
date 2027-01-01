# Commands

> User-invocable slash-command workflows — how they differ from auto-invoked skills, cross-harness compatibility, and plugin support.

**Commands** are skills invoked explicitly by the user via `/name`, never triggered automatically by the model. Use them for workflows that should only run when you choose — deployments, releases, or any operation where accidental auto-invocation would be disruptive.

An agent uses a regular skill's `description` to load it on its own. A Command suppresses that:

|             | Auto-invoked by model       | User-invoked via `/name` |
| ----------- | --------------------------- | ------------------------ |
| **Skill**   | ✅ when description matches | ✅                       |
| **Command** | ❌                          | ✅                       |

This page is about a skill that only the user invokes. The commands of a [router skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1019/agent-configuration/skills/router-skill/), such as `/skill check`, are a different thing: parts of one skill.

## Making a Command

Add the frontmatter field to a `SKILL.md`:

```yaml
---
name: deploy
description: Deploy the application to production
disable-model-invocation: true
---
```

The model no longer loads it on its own, and `/deploy` still runs it.

A Markdown file in `.claude/commands/` (project) or `~/.claude/commands/` (user) also gives `/name`. In Claude Code, commands have [merged into skills](https://code.claude.com/docs/en/skills): the folder is the older format and still works, and the model **can** invoke such a command unless it sets `disable-model-invocation: true`. So the folder alone does not make a Command.

`allowed-tools` **pre-approves** the tools it lists so the run needs no permission prompts. It does not restrict the run to those tools. To take a tool away, use `disallowed-tools`.

## Harness compatibility

Checked in December 2026.

### Standalone skills

| Harness | Keeping a skill user-only |
| --- | --- |
| **Claude Code** | `disable-model-invocation: true` ([docs](https://code.claude.com/docs/en/skills#control-who-invokes-a-skill)) |
| **Cursor** | `disable-model-invocation: true` ([docs](https://docs.grok.com/build/agents-window/skills)). A [bug that hid plugin skills with the field from the `/` menu](https://forum.cursor.com/t/155748) was confirmed in March 2026; no fix is posted there. |
| **GitHub Copilot CLI** | `disable-model-invocation: true` ([docs](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference)). An [open bug](https://github.com/github/copilot-cli/issues/4438) reports flagged skills as not found. It also reads `.claude/commands/`. |
| **Codex** | `policy.allow_implicit_invocation: false` in the skill's `agents/openai.yaml` ([docs](https://learn.chatgpt.com/docs/build-skills)) |
| **Devin Desktop** (was Windsurf) | `triggers: [user]` ([Devin CLI docs](https://docs.devin.ai/cli/extensibility/skills/overview)) |
| **Gemini CLI** | no such field [documented](https://geminicli.com/docs/cli/creating-skills/) |

### Plugin components

| Component | Claude Code | Cursor | Codex | Copilot CLI |
| --- | --- | --- | --- | --- |
| `skills/` | ✅ | ✅ | ✅ | ✅ |
| `commands/` | ✅ | ✅ | not supported | ✅ |
| `agents/` | ✅ | ✅ | not supported | ✅ |

The sources are each harness's plugin documentation: [Claude Code](https://code.claude.com/docs/en/plugins/manifest-reference), [Cursor](https://docs.grok.com/build/agents-window/reference/plugins), [Codex](https://developers.openai.com/plugins/guides/submit-claude-plugin), and [Copilot CLI](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference). Where a plugin keeps a component differs by harness and manifest format, so check the reference for yours.

**Recommendation:** ship a Command in a plugin's `skills/` folder with `disable-model-invocation: true`. Codex ignores that field, so add `agents/openai.yaml` for it.

## Related

- [Agent Configuration](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1019/agent-configuration/overview/) — the full picture of agent instructions
- [universal-plugin](https://cyberuni.github.io/universal-plugin/) — one plugin for several harnesses
- [Claude Code skills docs](https://code.claude.com/docs/en/skills#control-who-invokes-a-skill) — `disable-model-invocation` reference