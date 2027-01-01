# cyber-agentkit skill case try

> Run one outcome case's setup script alone, as `skill test` runs it: in a git repository holding the case's files, in the same script sandbox and empty home, with no model call. Prints the folder's `git status --porcelain` and what the setup printed, and keeps the run's folder and home under the skill's results path (`try/<case>/folder` and `try/<case>/home`, replaced by the next try), so nothing needs deleting. Exits 1 when the setup script fails.

Run one outcome case's setup script alone, as `skill test` runs it: in a git repository holding the case's files, in the same script sandbox and empty home, with no model call. Prints the folder's `git status --porcelain` and what the setup printed, and keeps the run's folder and home under the skill's results path (`try/<case>/folder` and `try/<case>/home`, replaced by the next try), so nothing needs deleting. Exits 1 when the setup script fails.

## Synopsis

```text
cyber-agentkit skill case try <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | yes | The skill folder, holding its SKILL.md. |
| `case` | string | yes | The outcome case whose setup to try. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--sandbox` | string | no | The sandbox template each run takes: the name of a `skill-design.test.sandbox.<template>` reference, such as `folder-only`, which runs shell commands, setup scripts, and `script` checks without a sandbox for a machine that cannot run one, or `default` (`claude-code`). Without it, the runs take what `skill-design.test.sandbox` holds in the managed, repo, or user tier, else the plugin's, which extends `claude-code`. |
| `--harness` | string | no | The harness whose isolation the run takes, which sets where its home and config live: claude-code, codex, copilot-cli, gemini-cli, qwen-code. Defaults to claude-code. |
| `--root` | string | no | The repository root, where the results path is and which decides whether the skill is inside the repository. Defaults to the one holding the current directory. |
| `--trust-scripts` | boolean | no | Run the setup script of a skill whose folder is outside the repository. Read it first: it runs on this machine, contained to the run's folder with no network. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1033/packages/cyber-agentkit/cli/).