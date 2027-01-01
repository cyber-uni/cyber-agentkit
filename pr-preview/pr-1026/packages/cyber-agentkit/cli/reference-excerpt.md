# cyber-agentkit reference excerpt

> Print what a brief quotes from a contract: its version line, `Version: <id>-contract <version>`, built from its `contract:` block, then a blank line, then the party's section word for word. When the contract opts in to the instruction language, the party may be that section's declared id, which still finds it after the heading is reworded.

Print what a brief quotes from a contract: its version line, `Version: <id>-contract <version>`, built from its `contract:` block, then a blank line, then the party's section word for word. When the contract opts in to the instruction language, the party may be that section's declared id, which still finds it after the heading is reworded.

## Synopsis

```text
cyber-agentkit reference excerpt <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | yes | The contract, such as `delegation.contract`. |
| `party` | string | yes | The party whose section to print, such as `Delegatee`, or the declared id of that section when the contract opts in. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root: its `.agents/references/` is the repo tier, and its `package.json` names the dependency plugins. Defaults to the nearest folder at or above the current directory holding `.git`, else the current directory. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/).