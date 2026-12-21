# Rename a declared id

Rename a declared id in an opted-in instruction file and rewrite every same-file `depends` edge that named it, leaving
every other character as written. Writes the file in place.

1. Take the file, the address, and the new id the author names. When any is missing, ask for it.
2. Write only when the author asked to rename that id. Then run `rename <file> <address> <next-id>`.
3. Report that the id was rewritten, and name the old id and the new one. Say that same-file `depends` edges that named
   the old id now name the new one.
4. When the command fails, write nothing more, and tell the failures apart: the file does not opt in; the address names
   nothing or more than one declaration; the new id is not valid for that declaration; or the new id would duplicate
   another id. Name the file, the address, and the new id.
