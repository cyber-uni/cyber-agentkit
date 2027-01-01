# cyber-agentkit instruction init

> Opt an instruction file in to the language. Prints the proposal and writes nothing unless `--yes` is given. A file with front matter is proposed `metadata.ail: "0.1"`; a file without front matter is proposed `<!-- ail 0.1 -->` and gains no front matter. No section is given an id: its heading anchor names it. When the file does not yet opt in, each section is proposed `depends` from the relative links it already has. Wording inside a section is left as written. A second run changes nothing.

Opt an instruction file in to the language. Prints the proposal and writes nothing unless `--yes` is given. A file with front matter is proposed `metadata.ail: "0.1"`; a file without front matter is proposed `<!-- ail 0.1 -->` and gains no front matter. No section is given an id: its heading anchor names it. When the file does not yet opt in, each section is proposed `depends` from the relative links it already has. Wording inside a section is left as written. A second run changes nothing.

## Synopsis

```text
cyber-agentkit instruction init <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--yes` | boolean | no | Write the proposal. Without it, the file is unchanged. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1033/packages/cyber-agentkit/cli/).