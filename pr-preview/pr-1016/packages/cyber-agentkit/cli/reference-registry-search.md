# cyber-agentkit reference registry search

> Find registry entries, of every kind, by name, description, tag, plugin, or blueprint, best match first. Read-only.

Find registry entries, of every kind, by name, description, tag, plugin, or blueprint, best match first. Read-only.

## Synopsis

```text
cyber-agentkit reference registry search <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `query` | string | yes | What the entry is about, or part of its name. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--kind` | string | no | Only this kind of entry: `interface` or `capability`. |
| `--offline` | boolean | no | Do not use the network: answer from the cached copy of the last good read, marked `stale`. |
| `--live` | boolean | no | Read the repository itself, not the published index, so the answer is as current as `main`. |
| `--full` | boolean | no | Show every match, not only the best 10. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1016/packages/cyber-agentkit/cli/).