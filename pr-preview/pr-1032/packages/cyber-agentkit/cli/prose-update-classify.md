# cyber-agentkit prose-update classify

> Compare found prose with an offered wording and the retired wordings: the outcome for each part and the merged text, with no judgment involved.

Compare found prose with an offered wording and the retired wordings: the outcome for each part and the merged text, with no judgment involved.

## Synopsis

```text
cyber-agentkit prose-update classify [options]
```

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--offered` | string | no | The wording offered now, as text. |
| `--offered-from` | string | no | The wording offered now, read from this file. |
| `--found` | string | no | The text found in the file being updated, as text. |
| `--found-from` | string | no | The text found in the file being updated, read from this file. |
| `--history` | string | no | A history text of retired wordings, newest first, as text. |
| `--history-from` | string | no | A history text of retired wordings, newest first, read from this file. |
| `--retired` | string[] | no | A retired wording, as text. Repeat for several, newest first. Used when no history text is given. |
| `--retired-from` | string[] | no | A file holding a retired wording. Repeat for several, newest first. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1032/packages/cyber-agentkit/cli/).