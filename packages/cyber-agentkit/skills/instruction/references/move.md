# Move a declared section

Move a declared section and the subsections under it under another parent of the same opted-in instruction file, or to
the file root when `--to` is omitted. Rewrites every same-file `depends` edge that named a moved declaration to the new
full id path. Writes the file in place.

1. Take the file and the address of the section to move. Take the destination address when the author names one; omit
   `--to` to move the section to the file root.
2. Write only when the author asked to move that section. Then run `move <file> <address>`, adding `--to <address>` when
   a destination was named.
3. Report that the section moved, and name the destination, or the file root.
4. When the command fails, write nothing more, and tell the failures apart: the file does not opt in; an address names
   nothing or more than one section; the destination is the section itself or a subsection under it; or the move would
   duplicate an id under the new parent. Name the file and the addresses.
