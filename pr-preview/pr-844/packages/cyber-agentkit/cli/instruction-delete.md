# cyber-agentkit instruction delete

> Delete a declared id in an opted-in agent instruction file so that address no longer names a section or an entry, leaving every other character as written. Writes the file in place. A file that does not opt in is not rewritten. With `--also`, fails when a depends edge or a mention of a named other file still names the declaration. Fails when the file does not opt in, the address names nothing or more than one declaration, or a depends edge of that file or of a named other file still names the declaration. A failed delete writes no file.

Delete a declared id in an opted-in agent instruction file so that address no longer names a section or an entry, leaving every other character as written. Writes the file in place. A file that does not opt in is not rewritten. With `--also`, fails when a depends edge or a mention of a named other file still names the declaration. Fails when the file does not opt in, the address names nothing or more than one declaration, or a depends edge of that file or of a named other file still names the declaration. A failed delete writes no file.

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

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).