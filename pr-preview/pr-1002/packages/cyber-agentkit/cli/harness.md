# cyber-agentkit harness

> Declare the harnesses you use, for harnesses detection cannot find: add, remove, and list the IDs the local, repo, and user `harnesses` references hold.

Declare the harnesses you use, for harnesses detection cannot find: add, remove, and list the IDs the local, repo, and user `harnesses` references hold.

## Synopsis

```text
cyber-agentkit harness <command>
```

## Subcommands

| Command | What it does |
| --- | --- |
| [`add`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1002/packages/cyber-agentkit/cli/harness-add/) | Declare harnesses you use, so `presentHarnesses({ all: true })` and `skill doctor --all-harnesses` check them with no detection signal, such as the Cursor IDE or Copilot in VS Code. Writes the repo declaration, or your own with `--scope local` (this repository) or `--scope user` (every repository). An ID that is not a harness ID is refused with the valid ones. |
| [`remove`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1002/packages/cyber-agentkit/cli/harness-remove/) | Remove harnesses from the repo declaration, or your own with `--scope local` or `--scope user`. A harness another tier declares stays declared. |
| [`list`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1002/packages/cyber-agentkit/cli/harness-list/) | List the declared harnesses: each with the files that declare it, the local, repo, and user declarations combined, and any entry that is not a harness ID. |