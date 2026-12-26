# SessionStart hooks that add context

## Why

`cyber-agentkit` installs one instruction text either as a section of an instruction file or as a SessionStart hook
([cyber-agentkit#901](https://github.com/cyber-uni/cyber-agentkit/issues/901)). The hook half existed as
`cyberplace hook register`, described as covering Claude Code, Cursor, and Codex. That coverage was a claim to check.

## What was read

- Claude Code: the hooks and memory pages of the vendor documentation.
- Codex: the hooks and `AGENTS.md` pages, and the hook loader in `openai/codex`.
- Copilot CLI: the hooks reference and the custom instructions page.
- Cursor: the hooks pages that `cursor.com/docs` redirects to, and vendor staff replies on the forum.

The claims are in [evidence.md](./evidence.md), the answer in [conclusion.md](./conclusion.md).

## Open

- None of the output shapes was run against a live harness.
- The working directory Copilot CLI gives a hook with no `cwd` is not documented. The installed command finds the
  repository root from it.
- Whether Copilot CLI honors the nested output shape a `.claude/settings.json` hook prints is not documented. The
  Claude Code hook stays silent there, so it does not matter to the installer.
