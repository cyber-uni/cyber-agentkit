# Conclusion — SessionStart hooks that add context

## Last updated

2026-12-25. Read from vendor documentation, source, and forum posts. No hook was run live.

## Question

On which harnesses can a tool install a SessionStart hook that adds a text to the model's context, where does the hook
go, what does it print, and which instruction files does the harness already load?

## Verdict

**Install a hook for Claude Code, Codex, and Copilot CLI. Not for Cursor.** The three agree on the idea and differ in
the file and the output, so one shape does not serve all.

| Harness | Project / user hook file | Output | Runs after |
| --- | --- | --- | --- |
| Claude Code | `.claude/settings.json` / `$CLAUDE_CONFIG_DIR/settings.json` | `hookSpecificOutput.additionalContext` | folder trust |
| Codex | `.codex/hooks.json` / `$CODEX_HOME/hooks.json` | `hookSpecificOutput.additionalContext` | the user trusts the hook in `/hooks` |
| Copilot CLI | `.github/hooks/*.json` / `$COPILOT_HOME/hooks/*.json` | `additionalContext` | folder trust |

- **Cursor** documents `sessionStart` with `additional_context`, but acknowledges that a timing bug drops that context,
  and no fix is announced for the desktop app (E-CUR-H1). A hook that usually works is worse than an instruction file,
  which Cursor loads.
- **Running another harness's hook.** Copilot CLI and Cursor also run hooks from `.claude/settings.json`
  (E-COPILOT-H4, E-CUR-H2), so a Claude Code hook has to stay silent outside Claude Code, or a project set up for two
  harnesses gets the text twice.
- **Already loaded.** Each harness loads its own set of instruction files (E-CC-H5, E-CODEX-H4, E-COPILOT-H3). A hook
  that repeats a text in one of them loads it twice.
- **cyberplace's `hook register`** writes `.codex-plugin/hooks.json` for Codex, which is a plugin's hook file, not a
  project's, and prints Claude-shaped output to Cursor, whose field is `additional_context` (E-CODEX-H1, E-CUR-H3).

## Not researched

Gemini CLI, Qwen Code, VS Code, and Cline have a session-start hook by a first reading, and Grok Build and OpenCode
have none that adds context. None of these was checked closely enough to install for. They are unsupported until a
topic update verifies them.
