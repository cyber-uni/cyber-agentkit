# cyber-agentkit asset create

> Add a new asset: by path in a skill from --content or --from, or, with --copy, by name in the project or user assets folder as a copy of what a plugin, the default, or another tier holds (never the managed tier). Never overwrites a file.

Add a new asset: by path in a skill from --content or --from, or, with --copy, by name in the project or user assets folder as a copy of what a plugin, the default, or another tier holds (never the managed tier). Never overwrites a file.

## Synopsis

```text
cyber-agentkit asset create <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `path` | string | yes | Asset path inside `assets/`, such as `data/rules.json`. With --copy, the asset name, bare or a full file name. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--skill` | string | no | A skill's source folder in this repository: its `assets/` folder is acted on. |
| `--root` | string | no | The directory the repository is found from. Defaults to the current directory. |
| `--content` | string | no | The text to write. |
| `--from` | string | no | A local file whose bytes to write. |
| `--default` | string | no | With --copy, the calling skill's folder: its asset of that name in `assets/` is the `default` source. |
| `--copy` | string | no | Copy the asset of this source: a plugin's name, `default` (the skill's own file), `project`, or `user`. `managed` is refused. |
| `--scope` | string | no | With --copy, where the copy goes: project (default), `.agents/assets/`, or user, `~/.agents/assets/`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1004/packages/cyber-agentkit/cli/).