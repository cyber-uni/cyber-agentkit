# cyber-agentkit reference registry update

> Change an entry in the public registry: its description, status, plugins, blueprints, or tags, or replace it with a prepared file. Shows each change and opens a pull request or an issue only when confirmed.

Change an entry in the public registry: its description, status, plugins, blueprints, or tags, or replace it with a prepared file. Shows each change and opens a pull request or an issue only when confirmed.

## Synopsis

```text
cyber-agentkit reference registry update <arguments> [options]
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
| `--description` | string | no | The new one-line description. |
| `--status` | string | no | The new status, such as `draft` or `stable`. |
| `--add-plugin` | string[] | no | A plugin to list, `name` or `name=url`. Repeatable, or comma-separated. |
| `--remove-plugin` | string[] | no | A listed plugin to take out. Repeatable, or comma-separated. |
| `--add-blueprint` | string[] | no | For a system: a blueprint to list, by its full name, or `name=url`. Repeatable, or comma-separated. |
| `--remove-blueprint` | string[] | no | For a system: a listed blueprint to take out. Repeatable, or comma-separated. |
| `--add-tag` | string[] | no | A tag to add. Repeatable, or comma-separated. |
| `--remove-tag` | string[] | no | A tag to take out. Repeatable, or comma-separated. |
| `--file` | string | no | A prepared entry that replaces the whole entry. The options above are not applied to it. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1024/packages/cyber-agentkit/cli/).