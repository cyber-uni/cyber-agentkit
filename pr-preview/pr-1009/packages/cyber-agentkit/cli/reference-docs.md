# cyber-agentkit reference docs

> Print the few documentation sections that match a question, each with its heading path and site URL, plus the installed references they name. It prints text from the pages bundled in this package, so it works offline and matches the installed version; it runs no model and writes nothing.

Print the few documentation sections that match a question, each with its heading path and site URL, plus the installed references they name. It prints text from the pages bundled in this package, so it works offline and matches the installed version; it runs no model and writes nothing.

## Synopsis

```text
cyber-agentkit reference docs <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `query` | string | yes | What you want to know, in a few words. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root: its `.agents/references/` is the repo tier, and its `package.json` names the dependency plugins. Defaults to the nearest folder at or above the current directory holding `.git`, else the current directory. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1009/packages/cyber-agentkit/cli/).