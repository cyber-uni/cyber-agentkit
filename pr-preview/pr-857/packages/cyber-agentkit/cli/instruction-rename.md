# cyber-agentkit instruction rename

> Rename what a section or an entry is named by in an opted-in agent instruction file, and rewrite every depends edge and mention that named it, in that file and, with `--also`, in each named other file, leaving every other character as written. For a section named by its heading anchor, give the new heading text, which the heading takes, or a bold ID such as `S1`, which is put in front of the text. For a bold ID, give the new bold ID. Writes each rewritten file in place. A file that does not opt in is not rewritten. A named other file that does not opt in is left as written. Fails when the file does not opt in, the address names nothing or more than one declaration, the new id is not valid for that declaration, or the new id would duplicate another id. When the rename is refused, no named file is written. A write that fails is restored, so no named file is left changed.

Rename what a section or an entry is named by in an opted-in agent instruction file, and rewrite every depends edge and mention that named it, in that file and, with `--also`, in each named other file, leaving every other character as written. For a section named by its heading anchor, give the new heading text, which the heading takes, or a bold ID such as `S1`, which is put in front of the text. For a bold ID, give the new bold ID. Writes each rewritten file in place. A file that does not opt in is not rewritten. A named other file that does not opt in is left as written. Fails when the file does not opt in, the address names nothing or more than one declaration, the new id is not valid for that declaration, or the new id would duplicate another id. When the rename is refused, no named file is written. A write that fails is restored, so no named file is left changed.

## Synopsis

```text
cyber-agentkit instruction rename <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `id` | string | yes | The address of a section or an entry: an id, an id path such as `commit-discipline/references`, or a trailing part of one. |
| `nextId` | string | yes | The new heading text, or the new bold ID. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--also` | string[] | no | Another file whose depends edges and mentions that name the declaration should follow the rename. Repeat it for more files. A file that does not opt in is left as written. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).