# cyber-agentkit instruction format

> Render each opted-in agent instruction file in canonical form, in place: a section's or an entry's annotations as one `ail` comment after it (after one blank line for a heading, as Prettier writes it; on the next line for a paragraph or a list item), `depends`, `plugin`, `seal`, `from`, then the other keys as written; a comment that holds only a tool's keys, such as `sdd.state`, stays a comment of its own; the file's own opt-in comment, such as `<!-- ail 0.1 -->`, before the first heading, with the version it declares; one space inside each annotation; after a heading's comments, the blank line the source already had, or none, and one newline at the end. Wording, front matter, criterion markers, and comments that are not annotations are left as written. Takes files and folders (a folder is walked for `.md` files, hidden folders, `node_modules`, and files git ignores skipped) and skips a file that does not opt in. A file with an error `instruction check` fails on (a duplicate or invalid id, an edge to nothing), a misplaced annotation, or the same key in two annotations of one element is refused: left as it is, with its problems. With `--check`, writes nothing and lists each file not in canonical form. Fails when a file is refused, a path is missing, unreadable, or cannot be written, or, with `--check`, a file is not canonical.

Render each opted-in agent instruction file in canonical form, in place: a section's or an entry's annotations as one `ail` comment after it (after one blank line for a heading, as Prettier writes it; on the next line for a paragraph or a list item), `depends`, `plugin`, `seal`, `from`, then the other keys as written; a comment that holds only a tool's keys, such as `sdd.state`, stays a comment of its own; the file's own opt-in comment, such as `<!-- ail 0.1 -->`, before the first heading, with the version it declares; one space inside each annotation; after a heading's comments, the blank line the source already had, or none, and one newline at the end. Wording, front matter, criterion markers, and comments that are not annotations are left as written. Takes files and folders (a folder is walked for `.md` files, hidden folders, `node_modules`, and files git ignores skipped) and skips a file that does not opt in. A file with an error `instruction check` fails on (a duplicate or invalid id, an edge to nothing), a misplaced annotation, or the same key in two annotations of one element is refused: left as it is, with its problems. With `--check`, writes nothing and lists each file not in canonical form. Fails when a file is refused, a path is missing, unreadable, or cannot be written, or, with `--check`, a file is not canonical.

## Synopsis

```text
cyber-agentkit instruction format <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `paths` | string[] | yes | The instruction files and folders. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--check` | boolean | no | Write nothing; list each opted-in file not in canonical form, and fail when there is one. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-966/packages/cyber-agentkit/cli/).