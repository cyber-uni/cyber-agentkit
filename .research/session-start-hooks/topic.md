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

## Live test

[cyber-agentkit#940](https://github.com/cyber-uni/cyber-agentkit/issues/940), 2027-01-01, with the hooks
`cyber-agentkit` 3.10.0 wrote. The instruction named a made-up code word, and every session got the same prompt asking
for it, so a quoted word shows the text arrived. The control removed the hook and its copy of the text. Transcripts,
rollouts, and event logs showed how many times the text was added. The project was a throwaway git repository outside
any session scratchpad (E-CC-L5). The results are E-CC-L1 to E-CC-L5, E-CODEX-L1 to E-CODEX-L4, and E-COPILOT-L1 to
E-COPILOT-L4.

## Open

- The Codex user hook was not run.
- `/clear` and `/compact` were not typed in Codex's TUI; its app server was driven instead.
- Copilot CLI's compaction was tried once, by hand. Automatic compaction was not tried.
- The working directory Copilot CLI gives a hook with no `cwd` is not documented. The installed command finds the
  repository root from it.
- Whether Copilot CLI honors the nested output shape a `.claude/settings.json` hook prints is not documented. The
  Claude Code hook stays silent there, so it does not matter to the installer.
