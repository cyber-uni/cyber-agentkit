# Delete a declared id

Delete a bold ID, or a plugin's claim, in an opted-in instruction file so that address no longer names a section or an
entry, leaving every other character as written. A section named only by its heading anchor has nothing to delete. Writes the file in place. The heading or the entry's wording stays. When the author
names other files, a `depends` edge or a mention (an address in square brackets in the text, such as `[#setup]`) of a
named other file that still names the declaration refuses the delete, and every named file stays as written. A named
other file that does not opt in adds no dependent.

1. Take the file and the address the author names. When either is missing, ask for it. When the author names other files
   whose `depends` edges should be checked, take those too.
2. Write only when the author asked to delete that id. Then run `delete <file> <address>`. When other files were named,
   add `--also <file>` for each.
3. Report that the id was deleted, and name the address. Say that the heading or the entry's wording is still there.
4. When the command fails, write nothing more, and tell the failures apart: the file does not opt in; the address
   names nothing or more than one declaration; the address is a heading anchor (`invalid-id`), which goes only with its
   heading; or a `depends` edge or a mention of that file or of a named other file
   still names the declaration. When one still names it, or goes through it as `#a/b` goes through `a`, list each one
   and say the id stays until they are rewritten or removed. Name the file and the address.
   A named file laid over this one, such as a repository's `.agents/references/<name>.md` over a plugin's reference, is
   an override, and refuses the delete too where it replaces, removes, or cites the declaration: list those places. An
   `override-unclear` warning means the command could not tell whether a named file is one, so it did not count it:
   name the file, and say it may still use the id.
