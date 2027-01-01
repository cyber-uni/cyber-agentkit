# cyber-agentkit instruction seal

> Seal a section whose state is `approved`, `decided`, or `accepted`, or a statement (a list item or paragraph with a bold ID) in any state: the `seal` is the fingerprint of the text covered now, which `check` compares. A statement's seal covers its state too. Without `--yes`, prints the covered text and what would be written, and writes nothing. With `--yes`, writes the file in place. On a settled state, writing or renewing a seal says the owner confirmed that text, so an agent passes `--yes` only on their answer; on any other state it records the text as last written and confirms nothing. `--from` sets `from` in the same write.

Seal a section whose state is `approved`, `decided`, or `accepted`, or a statement (a list item or paragraph with a bold ID) in any state: the `seal` is the fingerprint of the text covered now, which `check` compares. A statement's seal covers its state too. Without `--yes`, prints the covered text and what would be written, and writes nothing. With `--yes`, writes the file in place. On a settled state, writing or renewing a seal says the owner confirmed that text, so an agent passes `--yes` only on their answer; on any other state it records the text as last written and confirms nothing. `--from` sets `from` in the same write.

## Synopsis

```text
cyber-agentkit instruction seal <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `id` | string | yes | The address of the section or the statement. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--yes` | boolean | no | Write the seal. Without it, the file is unchanged. |
| `--from` | string | no | Who confirmed the text and when, or for an unsettled statement where it came from, to set as `from` in the same write. |
| `--cover` | string | no | The tool keys a statement's seal covers beside its state, qualifiers, and words, such as `sdd.grade`, separated by commas: the whole list. Without it, the seal keeps the names it has; an empty value drops them. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1036/packages/cyber-agentkit/cli/).