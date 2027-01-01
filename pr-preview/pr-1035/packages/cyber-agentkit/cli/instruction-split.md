# cyber-agentkit instruction split

> Split a declared section of an opted-in agent instruction file at a heading inside it, give the second part a new id, and rewrite every depends edge and mention that named the original section to the part `--edge` chooses, in that file and, with `--also`, in each named other file. A depends edge that named a declaration in the second part follows that declaration's new id path, with no `--edge`. Writes each rewritten file in place. A file that does not opt in is not rewritten. A named other file that does not opt in is left as written. Fails when the file does not opt in, an address names nothing or more than one section, the split point is not a heading inside the section, the new id is invalid or would duplicate a sibling, or a depends edge that named the original has no `--edge`. When the split is refused, no named file is written. A write that fails is restored, so no named file is left changed. An item of the key `from`, or of a key named with `--cites`, follows as a mention does, and one that names the original section needs `--edge` too. A seal that was valid and whose words the command rewrites is written again, and named; a broken one stays broken.

Split a declared section of an opted-in agent instruction file at a heading inside it, give the second part a new id, and rewrite every depends edge and mention that named the original section to the part `--edge` chooses, in that file and, with `--also`, in each named other file. A depends edge that named a declaration in the second part follows that declaration's new id path, with no `--edge`. Writes each rewritten file in place. A file that does not opt in is not rewritten. A named other file that does not opt in is left as written. Fails when the file does not opt in, an address names nothing or more than one section, the split point is not a heading inside the section, the new id is invalid or would duplicate a sibling, or a depends edge that named the original has no `--edge`. When the split is refused, no named file is written. A write that fails is restored, so no named file is left changed. An item of the key `from`, or of a key named with `--cites`, follows as a mention does, and one that names the original section needs `--edge` too. A seal that was valid and whose words the command rewrites is written again, and named; a broken one stays broken.

## Synopsis

```text
cyber-agentkit instruction split <arguments> <options>
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `id` | string | yes | The address of the section to split: an id, an id path such as `commit-discipline/references`, or a trailing part of one. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--at` | string | yes | The split point: the heading text when that heading has no id and the text is unique in the section, or the heading address when it already has an id. |
| `--next-id` | string | yes | The id of the second section. |
| `--edge` | string[] | no | A depends edge or a mention to remap, as `<dependent>=<part>` in the split file, or `<file>#<dependent>=<part>` in a file named with `--also`. `<dependent>` is the id of the section or entry that holds the edge, or its line, as `line:12`, and `<part>` is the original id or the new id. Repeat for each edge that named the original section. A `<file>` that is not named with `--also` is an error. |
| `--also` | string[] | no | Another file whose depends edges and mentions that named the original section should follow the split. Repeat it for more files. A file that does not opt in is left as written. |
| `--cites` | string[] | no | A key beside `from` whose items name ids, such as `sdd.from`: they are read in the file and in each file named with `--also`, and follow the command as mentions do. They are never dependencies. Repeat it for more keys. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1035/packages/cyber-agentkit/cli/).