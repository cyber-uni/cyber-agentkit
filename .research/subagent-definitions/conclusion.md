# Conclusion — Where harnesses read subagent definitions (December 2026)

## Last updated

2026-12-04. Read from vendor documentation only; no harness was run.

## Question

For each harness the library knows (`HarnessId`): does it read subagent (custom agent) definitions from files, and if
so, from which folders in the project and in the user's home, in what file format, with which required fields, and
how is an agent named? The answer lets a tool write an agent definition for the running harness
([cyber-agentkit#451](https://github.com/cyber-uni/cyber-agentkit/issues/451)).

## Verdict

1. **Eleven of the thirteen harnesses are verified.** Claude Code, Cursor, Codex, Copilot CLI, Copilot in VS Code,
   OpenCode, Kilo Code, Gemini CLI, Qwen Code, OpenHands, and the Auggie CLI each document a project and a user
   folder and a file format.
2. **Two are not.** Cline names `.cline/agents/` and `~/.cline/agents/` but documents no format (E-SA-CLINE-1, -2).
   Crush documents no agent-definition folder at all (E-SA-CRUSH-1). Neither is recorded.
3. **Every verified harness but Codex reads Markdown with YAML frontmatter, the body being the prompt.** Codex reads
   TOML, with the prompt in `developer_instructions` (E-SA-CODEX-1, -2).
4. **How an agent is named differs**, so a writer must set what the harness keys on:
   - by the `name` field: Claude Code, Codex, Gemini CLI, Qwen Code, OpenHands;
   - by the file name: Copilot CLI (`name` is only a display name), Kilo Code;
   - by `name`, else the file name (or path): Cursor, Copilot in VS Code, OpenCode, Auggie CLI.
5. **The harness's own folder comes first in each list.** Cursor and VS Code also read `.claude/agents`, and
   OpenHands reads `.agents/agents` before `.openhands/agents`.
6. **Project beats user**, where stated, in Claude Code, Cursor, Kilo Code, Qwen Code, OpenHands, and the Auggie CLI.
   Copilot CLI is the reverse: the personal agent wins (E-SA-COPILOT-3). Codex, Gemini CLI, OpenCode, and VS Code do
   not say.

## Reference

| Harness | Project | User | File | Required fields | Named by | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Claude Code | `.claude/agents` | `~/.claude/agents` | `.md` | `name`, `description` | `name` | E-SA-CC-1–3 |
| Cursor | `.cursor/agents`, `.claude/agents`, `.grok/agents` | `~/.cursor/agents`, `~/.claude/agents`, `~/.grok/agents` | `.md` | none | `name`, else file name | E-SA-CUR-1–3 |
| Codex | `.codex/agents` | `~/.codex/agents` | `.toml` | `name`, `description`, `developer_instructions` | `name` | E-SA-CODEX-1–4 |
| Copilot CLI | `.github/agents` | `~/.copilot/agents` | `.agent.md`, `.md` | `description` | file name | E-SA-COPILOT-1–4 |
| Copilot in VS Code | `.github/agents`, `.claude/agents` | `~/.copilot/agents`, `~/.claude/agents` | `.agent.md`, `.md` | `description` | `name`, else file name | E-SA-VSC-1–3 |
| OpenCode | `.opencode/agents` | `~/.config/opencode/agents` | `.md` | none | `name`, else path | E-SA-OC-1–2 |
| Kilo Code | `.kilo/agents` | `~/.config/kilo/agents` | `.md` | none | file name | E-SA-KILO-1–2 |
| Gemini CLI | `.gemini/agents` | `~/.gemini/agents` | `.md` | `name`, `description` | `name` | E-SA-GEM-1–2 |
| Qwen Code | `.qwen/agents` | `~/.qwen/agents` | `.md` | `name`, `description` | `name` | E-SA-QWEN-1–2 |
| OpenHands | `.agents/agents`, `.openhands/agents` | `~/.agents/agents`, `~/.openhands/agents` | `.md` | `name` | `name` | E-SA-OH-1–2 |
| Auggie CLI | `.augment/agents` | `~/.augment/agents` | `.md` | none | `name`, else file name | E-SA-AUG-1–2 |
| Cline | `.cline/agents` (format undocumented) | `~/.cline/agents` | unverified | unverified | unverified | E-SA-CLINE-1–2 |
| Crush | none documented | none documented | — | — | — | E-SA-CRUSH-1 |

Caveats: the Cursor page is reached through a redirect from `cursor.com` to `docs.grok.com` (E-SA-CUR-1). Cursor's
legacy CLI does not read the user folders. VS Code's Local harness keeps user agents in profile storage.

## Open questions

- Q1. Cline's agent-definition format: re-check `docs.cline.bot` and its source once a page documents it.
- Q2. Whether Codex, Gemini CLI, OpenCode, and VS Code prefer a project or a user agent of the same name.
