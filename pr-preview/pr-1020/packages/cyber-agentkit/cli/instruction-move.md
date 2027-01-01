# cyber-agentkit instruction move

> Move a declared section and the subsections under it under another parent of the same opted-in agent instruction file, or to the file root when `--to` is omitted. Rewrites every depends edge and mention that named a moved declaration to the new full id path, in that file and, with `--also`, in each named other file. Writes each rewritten file in place. A file that does not opt in is not rewritten. A named other file that does not opt in is left as written. Fails when the file does not opt in, an address names nothing or more than one section, the destination is the section itself or a subsection under it, or the move would duplicate an id under the new parent. When the move is refused, no named file is written. A write that fails is restored, so no named file is left changed. An item of the key `from`, or of a key named with `--cites`, that names a declaration follows as a mention does. A seal that was valid and whose words the command rewrites is written again, and named; a broken one stays broken.

Move a declared section and the subsections under it under another parent of the same opted-in agent instruction file, or to the file root when `--to` is omitted. Rewrites every depends edge and mention that named a moved declaration to the new full id path, in that file and, with `--also`, in each named other file. Writes each rewritten file in place. A file that does not opt in is not rewritten. A named other file that does not opt in is left as written. Fails when the file does not opt in, an address names nothing or more than one section, the destination is the section itself or a subsection under it, or the move would duplicate an id under the new parent. When the move is refused, no named file is written. A write that fails is restored, so no named file is left changed. An item of the key `from`, or of a key named with `--cites`, that names a declaration follows as a mention does. A seal that was valid and whose words the command rewrites is written again, and named; a broken one stays broken.

## Synopsis

```text
cyber-agentkit instruction move <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `id` | string | yes | The address of the section to move: an id, an id path such as `commit-discipline/references`, or a trailing part of one. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--to` | string | no | The address of the destination section. Omit to move the section to the file root. |
| `--also` | string[] | no | Another file whose depends edges and mentions that name a moved declaration should follow the move. Repeat it for more files. A file that does not opt in is left as written. |
| `--cites` | string[] | no | A key beside `from` whose items name ids, such as `sdd.from`: they are read in the file and in each file named with `--also`, and follow the command as mentions do. They are never dependencies. Repeat it for more keys. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1020/packages/cyber-agentkit/cli/).