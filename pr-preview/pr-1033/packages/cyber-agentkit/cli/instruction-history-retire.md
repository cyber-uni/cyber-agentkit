# cyber-agentkit instruction history retire

> Retire a plugin section's current wording into its history: reads the section's body (its wording, without the front matter) where the plugin's manifest declares its sections, adds it as the newest entry of the section's history file, and writes that file. The section's own file is left for you to edit. A wording equal to the newest entry adds nothing.

Retire a plugin section's current wording into its history: reads the section's body (its wording, without the front matter) where the plugin's manifest declares its sections, adds it as the newest entry of the section's history file, and writes that file. The section's own file is left for you to edit. A wording equal to the newest entry adds nothing.

## Synopsis

```text
cyber-agentkit instruction history retire <arguments> <options>
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | yes | The section's id path, such as `delegation` or `commits/refs`. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--reason` | string | yes | Why the wording is retired, as the entry says it. |
| `--date` | string | no | The entry's date. Defaults to today. |
| `--root` | string | no | The plugin root, the folder that holds its manifest. Defaults to the working folder. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1033/packages/cyber-agentkit/cli/).