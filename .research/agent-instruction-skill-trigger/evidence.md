# Evidence

All read 2026-12-29. Behaviour measured by the trial is in [conclusion.md](./conclusion.md) and is not repeated here.

## Claude Code

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E-CC-1 | The skill list's budget is 1% of the context window; when it overflows, descriptions of the least used skills are dropped first | https://code.claude.com/docs/en/skills.md | High |
| E-CC-2 | A skill's `paths` holds glob patterns "for the files that activate this skill". The docs do not say activation loads the body | https://code.claude.com/docs/en/skills.md | High |
| E-CC-3 | A `.claude/rules` file with `paths` loads its text when a matching file is read, written, or edited | https://code.claude.com/docs/en/memory.md | High |
| E-CC-4 | A `PreToolUse` hook can refuse with a reason shown to Claude, or add `additionalContext`. No handler type loads a skill | https://code.claude.com/docs/en/hooks.md | High |
| E-CC-5 | A hook matching `Edit\|Write` does not run when a `Bash` command rewrites the file | https://code.claude.com/docs/en/hooks.md | High |
| E-CC-6 | By default `AGENTS.md` is read only when there is no `CLAUDE.md` in the working folder or above it | https://code.claude.com/docs/en/memory.md | High |

## Codex CLI

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E-CDX-1 | "Starting in 0.176.0, the default list includes only names and locations" | https://learn.chatgpt.com/docs/build-skills.md | High, and seen in a run |
| E-CDX-2 | `omit_skill_descriptions = false` under `[features]` puts descriptions back | https://learn.chatgpt.com/docs/build-skills.md | High, and seen in a run |
| E-CDX-3 | Edits are the `apply_patch` tool; `PreToolUse` can refuse or add context | https://learn.chatgpt.com/docs/hooks.md | High |
| E-CDX-4 | A hook that is not managed "must be reviewed and trusted" before it runs | https://learn.chatgpt.com/docs/hooks.md | High |

## Cursor

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E-CUR-1 | `cursor.com/docs/context/skills` leads to a page on `docs.grok.com` | https://cursor.com/docs/context/skills | High |
| E-CUR-2 | A skill with `paths` "is then only surfaced to the agent when it is reading or editing matching files" | https://docs.grok.com/build/agents-window/skills | High |
| E-CUR-3 | A `preToolUse` hook matching `Write` can refuse with a message to the agent | https://docs.grok.com/build/agents-window/hooks.md | Medium |

## GitHub Copilot CLI

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E-COP-1 | The model has a `skill` tool that invokes custom skills | https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference | High |
| E-COP-2 | Scoped instruction rules are delivered when the agent reads or edits a matching file | https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference | High |
| E-COP-3 | A command `preToolUse` hook that crashes or exits non-zero refuses the tool call | https://docs.github.com/en/copilot/reference/hooks-reference | High |

## Facts the refusing hook rests on

Read 2026-12-29.

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E-CC-7 | A hook that fires inside a subagent gets `agent_id` and `agent_type` beside the session's `session_id` | https://code.claude.com/docs/en/hooks.md | High |
| E-CC-8 | A command the user types goes past the `Skill` tool; `UserPromptSubmit` gets the line as typed, which the VS Code extension may put context before | https://code.claude.com/docs/en/hooks.md | High |
| E-CC-9 | `PreCompact` runs before a manual or automatic compaction | https://code.claude.com/docs/en/hooks.md | High |
| E-COP-4 | A PascalCase `PreToolUse` matcher matches a Claude tool name or the runtime name; `edit`, `str_replace_editor`, and `apply_patch` report `Edit`, `create` reports `Write` | https://docs.github.com/en/copilot/reference/hooks-reference | High |
| E-COP-5 | `UserPromptSubmit` gets `prompt` and `PreCompact` exists. The docs do not say whether a typed `/skill` fires `UserPromptSubmit` | https://docs.github.com/en/copilot/reference/hooks-reference | High for the events |
| E-COP-6 | A hook that fires inside a subagent also gets `agent_id` | https://docs.github.com/en/copilot/reference/hooks-reference | High |
