# cyber-agentkit instruction merge

> Merge two declared sections of the same parent in an opted-in agent instruction file: keep the first id, place the second section under the first, drop the second id, and rewrite every depends edge and mention that named the dropped section, or a declaration under it, so it names what remains, in that file and, with `--also`, in each named other file. Writes each rewritten file in place. A file that does not opt in is not rewritten. A named other file that does not opt in is left as written. Fails when the file does not opt in, an address names nothing or more than one section, the two sections do not share a parent, an address names the same section twice, or the merge would duplicate an id or write a heading level outside 1 to 6. When the merge is refused, no named file is written. A write that fails is restored, so no named file is left changed. An item of the key `from`, or of a key named with `--cites`, that names a declaration follows as a mention does. A seal that was valid and whose words the command rewrites is written again, and named; a broken one stays broken.

Merge two declared sections of the same parent in an opted-in agent instruction file: keep the first id, place the second section under the first, drop the second id, and rewrite every depends edge and mention that named the dropped section, or a declaration under it, so it names what remains, in that file and, with `--also`, in each named other file. Writes each rewritten file in place. A file that does not opt in is not rewritten. A named other file that does not opt in is left as written. Fails when the file does not opt in, an address names nothing or more than one section, the two sections do not share a parent, an address names the same section twice, or the merge would duplicate an id or write a heading level outside 1 to 6. When the merge is refused, no named file is written. A write that fails is restored, so no named file is left changed. An item of the key `from`, or of a key named with `--cites`, that names a declaration follows as a mention does. A seal that was valid and whose words the command rewrites is written again, and named; a broken one stays broken.

## Synopsis

```text
cyber-agentkit instruction merge <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `keep` | string | yes | The address of the section to keep: an id, an id path such as `commit-discipline/references`, or a trailing part of one. |
| `from` | string | yes | The address of the section to merge into the kept section, named the same way. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--also` | string[] | no | Another file whose depends edges and mentions that named the dropped section, or a declaration under it, should follow the merge. Repeat it for more files. A file that does not opt in is left as written. |
| `--cites` | string[] | no | A key beside `from` whose items name ids, such as `sdd.from`: they are read in the file and in each file named with `--also`, and follow the command as mentions do. They are never dependencies. Repeat it for more keys. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1013/packages/cyber-agentkit/cli/).