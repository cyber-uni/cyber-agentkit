# cyber-agentkit prose-update retire

> Print the history text with the outgoing wording added as its newest entry. Writes no file: the caller saves the answer.

Print the history text with the outgoing wording added as its newest entry. Writes no file: the caller saves the answer.

## Synopsis

```text
cyber-agentkit prose-update retire <options>
```

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--history` | string | no | The history text, as text. |
| `--history-from` | string | no | The history text, read from this file. |
| `--wording` | string | no | The outgoing wording, as text. |
| `--wording-from` | string | no | The outgoing wording, read from this file. |
| `--date` | string | yes | The date of the entry, written as given. |
| `--reason` | string | yes | Why the wording was replaced. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1024/packages/cyber-agentkit/cli/).