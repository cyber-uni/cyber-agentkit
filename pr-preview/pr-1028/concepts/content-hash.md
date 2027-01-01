# Content hash

> The recipe for one hash of a file or folder that is the same on any checkout of a commit, whatever line endings git wrote.

A tool that records "this content was checked" stores a hash of the content, and reads the record as stale when the
hash no longer matches. Git can write the same commit with LF line endings on one machine and CRLF on another (Git
for Windows does by default), so a hash of the bytes on disk goes stale although nobody touched the file. The
[`cyber-agentkit/content-hash`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/packages/cyber-agentkit/library/#content-hash) subpath supplies one
hash that does not, and this page is its recipe, for an implementation in another language.

A value has a **kind**, `file` or `folder`, and a **hash**, a full SHA-256 as 64 lowercase hex digits. Record both,
so a reader recomputes the same kind. A caller that wants a shorter value takes a prefix.

## File

1. Read the file's bytes. Do not decode them.
2. If there is a NUL byte in the first 8000 bytes, the file is binary, by the test git uses: keep the bytes as they
   are.
3. Otherwise replace each CR LF pair with LF, in one pass from the start. A CR with no LF after it stays, so
   `CR CR LF` becomes `CR LF`. A byte order mark stays.
4. Take the SHA-256 of the result.

For a text file with LF line endings, this is the plain SHA-256 of the file, as `sha256sum` prints it.

## Folder

1. List every file and symbolic link under the folder, at any depth, including those git ignores, such as
   `node_modules`. Leave out each entry named `.git`, a folder or a file, with all it holds: it is git's own, and
   differs from one checkout to another.
2. Give each its path from the folder, with `/` between names, as the bytes of the name: UTF-8 on a system that
   stores names as text. No Unicode normalization.
3. Give each file its file hash, as above. Give each symbolic link the SHA-256 of its target text, with `/` between
   names. Do not follow the link.
4. Sort by the whole path, comparing bytes. This differs from a sort by directory, and from JavaScript's default
   string sort.
5. For each, in order, write the path, a NUL byte, the 64 hex digits, and a LF.
6. Take the SHA-256 of all of it.

## What a folder hash covers

| In the folder | Effect |
| --- | --- |
| A file renamed, added, removed, or edited | Another hash |
| A file git ignores | Counted, so build output inside the folder changes the hash |
| An empty folder, or one holding only empty folders | Not counted, since git does not store it. A folder with nothing to count hashes as the SHA-256 of nothing |
| A symbolic link | Counted by its target text, which is what git stores, and what a checkout without symbolic links writes in a plain file. A change to what it points to is not seen |
| A file or folder that cannot be read | No hash: the call throws |
| A pipe, a socket, or a device | No hash: the call throws |
| A submodule | Its files on disk, so a checkout without it hashes differently |
| File permissions and the executable bit | Not counted |

The folder you name may itself be a symbolic link, and is followed. So is a file you name, which then hashes as its
target. On a checkout without symbolic links that file holds the target's path instead, so name the target where the
value must hold there too. A missing path throws.

A checkout can still differ in ways this recipe does not undo: a filter in `.gitattributes` other than the line
ending conversion (Git LFS, `ident`, a working tree encoding), or a file system that cannot store a name as
committed.

## Test cases

[`content-hash-cases.json`](https://github.com/cyber-uni/cyber-agentkit/blob/main/packages/cyber-agentkit/content-hash-cases.json),
also in the installed package, holds inputs and their expected hashes. Each case under `files` gives the file's
bytes in base64. Each case under `folders` gives its entries: a `path`, with either the file's bytes as `base64` or
a symbolic link's target as `link`.