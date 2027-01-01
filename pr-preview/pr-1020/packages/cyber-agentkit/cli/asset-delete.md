# cyber-agentkit asset delete

> Delete an asset from a skill's source folder, and any folder it leaves empty.

Delete an asset from a skill's source folder, and any folder it leaves empty.

## Synopsis

```text
cyber-agentkit asset delete <arguments> <options>
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `path` | string | yes | Asset path inside `assets/`, such as `data/rules.json`. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--skill` | string | yes | A skill's source folder in this repository: its `assets/` folder is acted on. |
| `--root` | string | no | The directory the repository is found from. Defaults to the current directory. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1020/packages/cyber-agentkit/cli/).