# Get started

> Overview of cyber-agentkit, an agent-harness-agnostic toolkit shipped as a library, a command line, and an agent plugin.

`cyber-agentkit` is an agent-harness-agnostic toolkit shipped as a library, a command line, and an agent plugin.

| Surface | What it is | Where |
| --- | --- | --- |
| Agent plugin | The `cyber-agentkit` plugin, which ships the `asset`, `dependency`, `dogfood`, `enhance`, `init-cyber-agentkit`, `ail`, `prose-update`, `reference`, `skill`, and `skillify` skills. | [Skills](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1032/packages/cyber-agentkit/skills/) |
| Command line | The `cyber-agentkit` command, which runs the `reference`, `asset`, `prose-update`, `skill`, `instruction`, `harness`, and `dependency` commands. | [CLI](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1032/packages/cyber-agentkit/cli/) |
| Library | Functions that detect the running harness, query what it holds, check a plugin's dependencies, load guides that users and repositories can customize, run a package's command from any harness's install, and lease git worktrees. | [Library API](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1032/packages/cyber-agentkit/library/) |

The plugin declares four harnesses in its `plugin.json`: Claude Code, Cursor, Codex, and GitHub
Copilot CLI. The library detects fourteen; see [harness detection](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1032/concepts/harness-detection/)
for the list and the evidence behind each.

## Where to go next

1. [Install](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1032/packages/cyber-agentkit/install/) the package or the plugin.
2. Read the [skills](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1032/packages/cyber-agentkit/skills/) to see what you can ask for.
3. Look up a [command](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1032/packages/cyber-agentkit/cli/) when you run one yourself.