# cyber-agentkit instruction trace

> Find the section or entry an address names in an opted-in agent instruction file, and list every depends edge and mention that names that declaration: those in the file, and, with `--also`, those in each named other file whose path and address name it. A mention is a target in square brackets in the text, such as `[#R4]`. It also lists each item of the key `from`, and of each key named with `--cites`, that names the declaration, and every use whose address goes through it, marked `through`. For a reference file, it lists each place where a named file laid over it replaces, removes, or cites the declaration. A file that does not opt in has no trace. Changes no file.

Find the section or entry an address names in an opted-in agent instruction file, and list every depends edge and mention that names that declaration: those in the file, and, with `--also`, those in each named other file whose path and address name it. A mention is a target in square brackets in the text, such as `[#R4]`. It also lists each item of the key `from`, and of each key named with `--cites`, that names the declaration, and every use whose address goes through it, marked `through`. For a reference file, it lists each place where a named file laid over it replaces, removes, or cites the declaration. A file that does not opt in has no trace. Changes no file.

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
| `--also` | string[] | no | Another file to search for depends edges and mentions that name the declaration. Repeat it for more files. A file that does not opt in adds no dependent. |
| `--cites` | string[] | no | A key beside `from` whose items name ids, such as `sdd.from`: they are read in the file and in each file named with `--also`, and follow the command as mentions do. They are never dependencies. Repeat it for more keys. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/packages/cyber-agentkit/cli/).