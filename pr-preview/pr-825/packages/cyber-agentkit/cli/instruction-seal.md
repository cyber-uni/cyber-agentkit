# cyber-agentkit instruction seal

> Seal a section whose state is `approved`, `decided`, or `accepted`: the `seal` is the fingerprint of the text the state covers now, which `check` compares. Without `--yes`, prints the text the state covers and what would be written, and writes nothing. With `--yes`, writes the file in place. Writing or renewing a seal says the owner confirmed that text, so an agent passes `--yes` only on their answer. `--from` sets the section's `from` in the same write.

Seal a section whose state is `approved`, `decided`, or `accepted`: the `seal` is the fingerprint of the text the state covers now, which `check` compares. Without `--yes`, prints the text the state covers and what would be written, and writes nothing. With `--yes`, writes the file in place. Writing or renewing a seal says the owner confirmed that text, so an agent passes `--yes` only on their answer. `--from` sets the section's `from` in the same write.

## Synopsis

```text
cyber-agentkit instruction seal <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `id` | string | yes | The address of the section. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--yes` | boolean | no | Write the seal. Without it, the file is unchanged. |
| `--from` | string | no | Who confirmed the text and when, to set as the section's `from` in the same write. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).