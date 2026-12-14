# cyber-agentkit instruction find

> Print the section of an opted-in agent instruction file that declares an id, as the file's own text: the section and the subsections under it. Fails when the file does not opt in or no section declares the id.

Print the section of an opted-in agent instruction file that declares an id, as the file's own text: the section and the subsections under it. Fails when the file does not opt in or no section declares the id.

## Synopsis

```text
cyber-agentkit instruction find <arguments>
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `id` | string | yes | The section id. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).