# cyber-agentkit instruction source

> Print the state of a section or a statement of an opted-in agent instruction file, and who or what it came from (the key `from`). A section with no state of its own takes that of the nearest section above it, and the answer says which; a bold ID stands for itself. Changes no file. The name of this command is provisional.

Print the state of a section or a statement of an opted-in agent instruction file, and who or what it came from (the key `from`). A section with no state of its own takes that of the nearest section above it, and the answer says which; a bold ID stands for itself. Changes no file. The name of this command is provisional.

## Synopsis

```text
cyber-agentkit instruction source <arguments>
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `id` | string | yes | The address of a section or an entry. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).