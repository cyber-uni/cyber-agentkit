# cyber-agentkit instruction find

> Print the section of an opted-in agent instruction file that an address names, as the file's own text: the section and the subsections under it. The address is a section id, or an id path (`parent/child`) or its trailing part. Fails when the file does not opt in, no section matches the address, or it matches sections under different parents, in which case it lists each full id path.

Print the section of an opted-in agent instruction file that an address names, as the file's own text: the section and the subsections under it. The address is a section id, or an id path (`parent/child`) or its trailing part. Fails when the file does not opt in, no section matches the address, or it matches sections under different parents, in which case it lists each full id path.

## Synopsis

```text
cyber-agentkit instruction find <arguments>
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `id` | string | yes | The section address: an id, an id path such as `commit-discipline/references`, or a trailing part of one. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).