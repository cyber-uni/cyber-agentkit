# cyber-agentkit instruction trace

> Find the section or entry an address names in an opted-in agent instruction file, and list every depends edge that names that declaration: the same-file edges, and, with `--also`, the edges of each named other file whose path and address name it. A file that does not opt in has no trace. Changes no file.

Find the section or entry an address names in an opted-in agent instruction file, and list every depends edge that names that declaration: the same-file edges, and, with `--also`, the edges of each named other file whose path and address name it. A file that does not opt in has no trace. Changes no file.

## Synopsis

```text
cyber-agentkit instruction trace <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `id` | string | yes | The address of a section or an entry: an id, an id path such as `commit-discipline/references`, or a trailing part of one. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--also` | string[] | no | Another file to search for depends edges that name the declaration. Repeat it for more files. A file that does not opt in adds no dependent. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).