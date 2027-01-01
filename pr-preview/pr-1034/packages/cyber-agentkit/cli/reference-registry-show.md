# cyber-agentkit reference registry show

> Show one registry entry in full. A name ending `.capabilities` is a system; a bare name is an interface or a system. Exits with code `registry-entry-not-found` when none matches, with the near ones. Read-only.

Show one registry entry in full. A name ending `.capabilities` is a system; a bare name is an interface or a system. Exits with code `registry-entry-not-found` when none matches, with the near ones. Read-only.

## Synopsis

```text
cyber-agentkit reference registry show <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | yes | An interface id, a system, or `<system>.capabilities`. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--kind` | string | no | Only this kind of entry: `interface` or `capability`. |
| `--offline` | boolean | no | Do not use the network: answer from the cached copy of the last good read, marked `stale`. |
| `--live` | boolean | no | Read the repository itself, not the published index, so the answer is as current as `main`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/packages/cyber-agentkit/cli/).