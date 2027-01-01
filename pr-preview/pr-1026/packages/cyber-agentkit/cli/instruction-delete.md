# cyber-agentkit instruction delete

> Delete a declared id in an opted-in agent instruction file so that address no longer names a section or an entry, leaving every other character as written. Writes the file in place. A file that does not opt in is not rewritten. With `--also`, fails when a depends edge or a mention of a named other file still names the declaration. Fails when the file does not opt in, the address names nothing or more than one declaration, or a depends edge of that file or of a named other file still names the declaration. A failed delete writes no file. An item of the key `from`, or of a key named with `--cites`, that names the declaration or goes through its id counts as a use too. With `--with-text`, removes the whole entry, or the section with everything under it and the comments that describe something there; it prints that text and writes nothing unless `--yes` is also given. It is refused while a use outside the removed text still names an id in it, and every such use is listed.

Delete a declared id in an opted-in agent instruction file so that address no longer names a section or an entry, leaving every other character as written. Writes the file in place. A file that does not opt in is not rewritten. With `--also`, fails when a depends edge or a mention of a named other file still names the declaration. Fails when the file does not opt in, the address names nothing or more than one declaration, or a depends edge of that file or of a named other file still names the declaration. A failed delete writes no file. An item of the key `from`, or of a key named with `--cites`, that names the declaration or goes through its id counts as a use too. With `--with-text`, removes the whole entry, or the section with everything under it and the comments that describe something there; it prints that text and writes nothing unless `--yes` is also given. It is refused while a use outside the removed text still names an id in it, and every such use is listed.

## Synopsis

```text
cyber-agentkit instruction delete <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `id` | string | yes | The address of a section or an entry: an id, an id path such as `commit-discipline/references`, or a trailing part of one. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--also` | string[] | no | Another file whose depends edges and mentions that name the declaration are checked before the delete. Repeat it for more files. A file that does not opt in adds no dependent. |
| `--cites` | string[] | no | A key beside `from` whose items name ids, such as `sdd.from`: they are read in the file and in each file named with `--also`, and follow the command as mentions do. They are never dependencies. Repeat it for more keys. |
| `--with-text` | boolean | no | Remove the whole entry, or the section with everything under it, not only the id. Without `--yes`, print the text and write nothing. |
| `--yes` | boolean | no | With `--with-text`, write the file without the text. It does nothing without `--with-text`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/).