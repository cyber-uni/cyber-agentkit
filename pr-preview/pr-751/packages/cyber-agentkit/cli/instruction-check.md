# cyber-agentkit instruction check

> Check an agent instruction file, such as an AGENTS.md or a SKILL.md, for structural problems: an id declared twice, an id that is not a name, an edge to nothing fail the check; other problems are warnings. A file that does not opt in is valid. Changes no file.

Check an agent instruction file, such as an AGENTS.md or a SKILL.md, for structural problems: an id declared twice, an id that is not a name, an edge to nothing fail the check; other problems are warnings. A file that does not opt in is valid. Changes no file.

## Synopsis

```text
cyber-agentkit instruction check <arguments>
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).