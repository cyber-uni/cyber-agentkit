# cyber-agentkit instruction init

> Opt an instruction file in to the language and give its sections ids. Prints the proposal and writes nothing unless `--yes` is given. A file with front matter is proposed `metadata.ail: "1.0"`; a file without front matter is proposed `<!-- ail 1.0 -->` and gains no front matter. Each section that lacks an id is proposed one from its heading. When the file does not yet opt in, each section is also proposed `depends` from the relative links it already has. Wording inside a section is left as written. A second run changes nothing.

Opt an instruction file in to the language and give its sections ids. Prints the proposal and writes nothing unless `--yes` is given. A file with front matter is proposed `metadata.ail: "1.0"`; a file without front matter is proposed `<!-- ail 1.0 -->` and gains no front matter. Each section that lacks an id is proposed one from its heading. When the file does not yet opt in, each section is also proposed `depends` from the relative links it already has. Wording inside a section is left as written. A second run changes nothing.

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

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).