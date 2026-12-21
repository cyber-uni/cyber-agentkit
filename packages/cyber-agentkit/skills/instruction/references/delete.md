# Delete a declared id

Delete a declared id in an opted-in instruction file so that address no longer names a section or an entry, leaving every
other character as written. Writes the file in place. The heading or the entry's wording stays.

1. Take the file and the address the author names. When either is missing, ask for it.
2. Write only when the author asked to delete that id. Then run `delete <file> <address>`.
3. Report that the id was deleted, and name the address. Say that the heading or the entry's wording is still there.
4. When the command fails, write nothing more, and tell the failures apart: the file does not opt in; the address names
   nothing or more than one declaration; or a same-file `depends` edge still names the declaration. When an edge still
   names it, list those edges and say the id stays until they are rewritten or removed. Name the file and the address.
