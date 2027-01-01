# cyber-agentkit reference registry add

> Record a reference interface, or a system's capability reference (`<system>.capabilities`), in the public registry so others can find it: look the name up first, stop on the same name or show near matches, then open a pull request or an issue only when confirmed. Optional; using either never needs it.

Record a reference interface, or a system's capability reference (`<system>.capabilities`), in the public registry so others can find it: look the name up first, stop on the same name or show near matches, then open a pull request or an issue only when confirmed. Optional; using either never needs it.

## Synopsis

```text
cyber-agentkit reference registry add <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | yes | The interface id, the name a skill loads it by, or `<system>.capabilities` to register a system in the capability registry. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--description` | string | no | What the interface does, or what the system is, in one line. |
| `--plugin` | string[] | no | A plugin that defines the interface, or ships the capability reference. Repeatable, or comma-separated. |
| `--blueprint` | string[] | no | For `<system>.capabilities`: a blueprint built on it, by its full name. Repeatable, or comma-separated. |
| `--tag` | string[] | no | A tag. Repeatable, or comma-separated. |
| `--status` | string | no | Its status, such as `draft` or `stable`. |
| `--interface` | string | no | A link to the full interface document. |
| `--file` | string | no | A prepared entry: Markdown with an `id` header (`system` for a capability reference) and any optional field and body. Options given override its fields. |
| `--seen` | string[] | no | A near match you read and chose to go on past. Repeatable, or comma-separated; every near match shown must be named. |
| `--as` | string | no | Open this route without asking: `pull-request` (or `pr`) or `issue`. Forces the route over the default. |
| `--yes` | boolean | no | Confirm opening the default route. Without it, or `--as`, the command only shows what it would open. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1033/packages/cyber-agentkit/cli/).