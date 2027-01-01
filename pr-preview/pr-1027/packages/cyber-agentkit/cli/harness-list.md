# cyber-agentkit harness list

> List the declared harnesses: each with the files that declare it, the local, repo, and user declarations combined, and any entry that is not a harness ID.

List the declared harnesses: each with the files that declare it, the local, repo, and user declarations combined, and any entry that is not a harness ID.

## Synopsis

```text
cyber-agentkit harness list [options]
```

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root, whose `.agents/references/` holds the repo declaration. Defaults to the nearest folder at or above the current directory holding `.git`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1027/packages/cyber-agentkit/cli/).