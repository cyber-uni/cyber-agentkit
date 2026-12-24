# cyber-agentkit instruction seal

> Write the `seal` of a section whose state is `approved`, `decided`, or `accepted`: the fingerprint of the text the state covers now, which `check` compares. Writing or renewing it says the owner confirmed that text, so an agent runs it only on their answer. Writes the file in place.

Write the `seal` of a section whose state is `approved`, `decided`, or `accepted`: the fingerprint of the text the state covers now, which `check` compares. Writing or renewing it says the owner confirmed that text, so an agent runs it only on their answer. Writes the file in place.

## Synopsis

```text
cyber-agentkit instruction seal <arguments>
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `id` | string | yes | The address of the section. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).