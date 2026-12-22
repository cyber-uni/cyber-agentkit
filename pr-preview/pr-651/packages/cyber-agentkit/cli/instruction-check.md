# cyber-agentkit instruction check

> Check an agent instruction file, such as an AGENTS.md or a SKILL.md, for structural problems: an id declared twice, an id that is not a name, an edge to nothing fail the check; other problems are warnings, which fail it too with `--strict`. A file that does not opt in is valid. Changes no file.

Check an agent instruction file, such as an AGENTS.md or a SKILL.md, for structural problems: an id declared twice, an id that is not a name, an edge to nothing fail the check; other problems are warnings, which fail it too with `--strict`. A file that does not opt in is valid. Changes no file.

## Synopsis

```text
cyber-agentkit instruction check <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--strict` | boolean | no | Fail on a warning too, such as an unknown key that may be a typo. For CI. A note that asks nothing of the author still passes. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).