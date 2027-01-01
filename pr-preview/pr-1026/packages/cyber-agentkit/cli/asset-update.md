# cyber-agentkit asset update

> Replace an existing asset from --content or --from.

Replace an existing asset from --content or --from.

## Synopsis

```text
cyber-agentkit asset update <arguments> [options]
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

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/).