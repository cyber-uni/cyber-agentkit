# cyber-agentkit reference registry list

> List every registry entry, of every kind, optionally filtered by kind, tag, status, or plugin. Read-only.

List every registry entry, of every kind, optionally filtered by kind, tag, status, or plugin. Read-only.

## Synopsis

```text
cyber-agentkit reference registry list [options]
```

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--kind` | string | no | Only this kind of entry: `interface` or `capability`. |
| `--offline` | boolean | no | Do not use the network: answer from the cached copy of the last good read, marked `stale`. |
| `--live` | boolean | no | Read the repository itself, not the published index, so the answer is as current as `main`. |
| `--tag` | string | no | Only entries with this tag. |
| `--status` | string | no | Only entries with this status, such as `draft` or `stable`. |
| `--plugin` | string | no | Only entries that list this plugin. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1023/packages/cyber-agentkit/cli/).