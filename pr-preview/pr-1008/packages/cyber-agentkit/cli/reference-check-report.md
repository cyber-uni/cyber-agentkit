# cyber-agentkit reference check-report

> Check that a delegatee's report opens with the contract's exact version line, then a `Model:` line, then `Status: done` or `Status: blocked`. A report that fails is `passed: false` with the first wrong line, not an error.

Check that a delegatee's report opens with the contract's exact version line, then a `Model:` line, then `Status: done` or `Status: blocked`. A report that fails is `passed: false` with the first wrong line, not an error.

## Synopsis

```text
cyber-agentkit reference check-report <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | yes | The contract, such as `delegation.contract`. |
| `file` | string | yes | The report file; `-` reads standard input. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root: its `.agents/references/` is the repo tier, and its `package.json` names the dependency plugins. Defaults to the nearest folder at or above the current directory holding `.git`, else the current directory. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1008/packages/cyber-agentkit/cli/).