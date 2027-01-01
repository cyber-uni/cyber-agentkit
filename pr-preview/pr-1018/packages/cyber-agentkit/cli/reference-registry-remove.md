# cyber-agentkit reference registry remove

> Delete an entry from the public registry, or with `--plugin` or `--blueprint`, take one plugin or blueprint out of it. Shows what goes and opens a pull request or an issue only when confirmed.

Delete an entry from the public registry, or with `--plugin` or `--blueprint`, take one plugin or blueprint out of it. Shows what goes and opens a pull request or an issue only when confirmed.

## Synopsis

```text
cyber-agentkit reference registry remove <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | yes | An interface id, a system, or `<system>.capabilities`. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--kind` | string | no | Which kind of entry the name is, when a name is both an interface and a system. |
| `--as` | string | no | Open this route without asking: `pull-request` (or `pr`) or `issue`. Forces the route over the default. |
| `--yes` | boolean | no | Confirm opening the default route. Without it, or `--as`, the command only shows what it would open. |
| `--plugin` | string[] | no | Take only this plugin out of the entry. Repeatable, or comma-separated. |
| `--blueprint` | string[] | no | Take only this blueprint out of the entry. Repeatable, or comma-separated. |
| `--reason` | string | no | Why it goes, for the reviewer. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1018/packages/cyber-agentkit/cli/).