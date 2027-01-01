# cyber-agentkit prose-update

> Bring prose a tool wrote earlier to its offered wording without losing the owner’s edits: classify found prose, and extend the history of retired wordings.

Bring prose a tool wrote earlier to its offered wording without losing the owner’s edits: classify found prose, and extend the history of retired wordings.

## Synopsis

```text
cyber-agentkit prose-update <command>
```

## Subcommands

| Command | What it does |
| --- | --- |
| [`classify`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1027/packages/cyber-agentkit/cli/prose-update-classify/) | Compare found prose with an offered wording and the retired wordings: the outcome for each part and the merged text, with no judgment involved. |
| [`retire`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1027/packages/cyber-agentkit/cli/prose-update-retire/) | Print the history text with the outgoing wording added as its newest entry. Writes no file: the caller saves the answer. |