# Conclusion — SessionStart hooks that add context

## Last updated

2027-01-01. The three harnesses offered a hook were run live (Claude Code 2.1.358, codex-cli 0.177.4, Copilot CLI
1.0.129). Cursor rests on its documentation and forum posts only.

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

## Seen live

| Check | Claude Code | Codex | Copilot CLI |
| --- | --- | --- | --- |
| Project hook reaches the session | yes (E-CC-L1) | yes (E-CODEX-L1) | yes (E-COPILOT-L1) |
| User hook reaches the session | yes (E-CC-L1) | not run: it needs a write to the real `$CODEX_HOME` | yes (E-COPILOT-L1) |
| Held once beside the instruction file | yes (E-CC-L2) | yes (E-CODEX-L3) | yes (E-COPILOT-L3) |
| After resume | there (E-CC-L3) | there, one more copy each time (E-CODEX-L4) | there, hook runs again (E-COPILOT-L4) |
| After clear | there (E-CC-L3) | there (E-CODEX-L4) | there (E-COPILOT-L4) |
| After compaction | there (E-CC-L3) | there (E-CODEX-L4) | only through the summary (E-COPILOT-L4) |
| Needed first | folder trust, interactive only (E-CC-L4) | trusted project and trusted hook (E-CODEX-L2) | folder trust (E-COPILOT-L2) |

## Other facts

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
