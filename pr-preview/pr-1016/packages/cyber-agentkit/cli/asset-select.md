# cyber-agentkit asset select

> Choose which plugin, or the skill itself, answers an asset name that several hold, by writing `<name>.select` in the project or user assets folder.

Choose which plugin, or the skill itself, answers an asset name that several hold, by writing `<name>.select` in the project or user assets folder.

## Synopsis

```text
cyber-agentkit asset select <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | yes | Asset name, bare or a full file name. |
| `option` | string | no | A plugin name, or `default` for the skill's own file. Not used with --clear. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The directory the repository is found from. Defaults to the current directory. |
| `--default` | string | no | The calling skill's folder: its asset of that name in `assets/` is the `default` option. |
| `--scope` | string | no | Where to write: project (default), `.agents/assets/`, or user, `~/.agents/assets/`. |
| `--clear` | boolean | no | Remove the selection. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1016/packages/cyber-agentkit/cli/).