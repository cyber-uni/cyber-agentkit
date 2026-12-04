# Where harnesses read subagent definitions (December 2026)

## Question

For every harness in `HarnessId`: whether it reads subagent (custom agent) definitions from files, the project and
user folders, the file format, the required fields, and how an agent is named. Tracked in
[cyber-agentkit#451](https://github.com/cyber-uni/cyber-agentkit/issues/451); the civitas generator needs it to write
an agent for the running harness.

## Scope

In scope: file-based agent definitions a harness reads by default in the project and the user's home.

Out of scope: agents shipped in plugins or extensions, managed (enterprise) agents (`machine-wide-content` records
Claude Code's managed `.claude/agents`), agents defined inline in a config file (OpenCode's and Kilo's `agents` key,
Claude Code's `--agents` flag), and organization agents on GitHub.

## Method

Three parallel searches of vendor documentation, one per group of harnesses, each told to record only what a vendor
page or vendor source states and to mark the rest unverified. Their findings were then re-checked by fetching each
page as raw text (`curl`) and reading the quoted lines: Claude Code, Cursor, Codex, Copilot CLI, VS Code, OpenCode,
Kilo Code, Gemini CLI, Qwen Code, OpenHands, and the Auggie CLI. Where only a summary of a field table was read, the
evidence row says so.

## Findings

### Markdown with frontmatter is the common format

Ten of the eleven verified harnesses read a Markdown file whose YAML frontmatter configures the agent and whose body
is its prompt. Codex alone reads TOML, one agent per file, with the prompt in `developer_instructions`
(E-SA-CODEX-1, -2). Copilot CLI and VS Code accept `.agent.md` as well as `.md`; VS Code's older `.chatmode.md` files
are to be renamed (E-SA-VSC-2).

### Naming is where harnesses part

Claude Code ignores the file name and the folder path (E-SA-CC-1, -2). Copilot CLI does the opposite: the ID is the
file name, with a subfolder joined by `--`, and `name` is only for display (E-SA-COPILOT-2). Kilo Code also names by
the file name (E-SA-KILO-1). Cursor, VS Code, OpenCode, and the Auggie CLI take `name` when it is set, else the file
name or, in OpenCode, the path under `agents/` (E-SA-CUR-3, E-SA-VSC-3, E-SA-OC-2, E-SA-AUG-2). A writer that sets
`name` to the file's base name satisfies all of them.

### Folders

Each harness reads its own folder; several also read another harness's. Cursor reads `.claude/agents` and
`.grok/agents` after `.cursor/agents` (E-SA-CUR-1, -2). VS Code reads `.claude/agents` in the Claude format
(E-SA-VSC-1). OpenHands reads `.agents/agents` before `.openhands/agents` (E-SA-OH-1). Cursor's legacy CLI reads no
user folder, and VS Code's Local harness keeps user agents in profile storage, so for those a project file is the only
one that loads.

### Cursor's docs moved

`cursor.com/docs/subagents` now redirects to `docs.grok.com/build/agents-window/subagents`. The page describes the
Cursor folders and the legacy `cursor-agent` CLI, so it is taken as Cursor's documentation (E-SA-CUR-1).

### Not verified

Cline's CLI configuration page lists agent folders, but no page documents what goes in them (E-SA-CLINE-1, -2).
Crush has no documented agent folder (E-SA-CRUSH-1).

## Sources

See `evidence.md`.
