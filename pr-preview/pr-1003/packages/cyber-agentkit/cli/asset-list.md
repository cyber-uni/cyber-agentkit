# cyber-agentkit asset list

> List every file in a skill's assets/ folder with its size.

List every file in a skill's assets/ folder with its size.

## Synopsis

```text
cyber-agentkit asset list <options>
```

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--skill` | string | yes | A skill's source folder in this repository: its `assets/` folder is acted on. |
| `--root` | string | no | The directory the repository is found from. Defaults to the current directory. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1003/packages/cyber-agentkit/cli/).