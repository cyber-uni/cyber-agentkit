# cyber-agentkit instruction tree

> Read an opted-in agent instruction file into a syntax tree of its Markdown nodes, each with its source range, plus the AIL annotations, Identifiers, sections, entries, edges, and mentions that overlay them. The default answer is the node counts. `--full` includes the tree. A file that does not opt in has no tree. Changes no file.

Read an opted-in agent instruction file into a syntax tree of its Markdown nodes, each with its source range, plus the AIL annotations, Identifiers, sections, entries, edges, and mentions that overlay them. The default answer is the node counts. `--full` includes the tree. A file that does not opt in has no tree. Changes no file.

## Synopsis

```text
cyber-agentkit instruction tree <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--full` | boolean | no | Include the syntax tree, not only the node counts. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/packages/cyber-agentkit/cli/).