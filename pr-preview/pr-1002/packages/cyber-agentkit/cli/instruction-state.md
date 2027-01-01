# cyber-agentkit instruction state

> Print the state of a section or a statement of an opted-in agent instruction file, and who or what it came from (the key `from`). A section with no state of its own takes that of the nearest section above it, and the answer says which; a bold ID stands for itself. The qualifiers of a statement are printed with it, each under the slot name its file declares. It only reads: it never sets a state, and changes no file.

Print the state of a section or a statement of an opted-in agent instruction file, and who or what it came from (the key `from`). A section with no state of its own takes that of the nearest section above it, and the answer says which; a bold ID stands for itself. The qualifiers of a statement are printed with it, each under the slot name its file declares. It only reads: it never sets a state, and changes no file.

## Synopsis

```text
cyber-agentkit instruction state <arguments>
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `id` | string | yes | The address of a section or an entry. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1002/packages/cyber-agentkit/cli/).