# Merge two declared sections

Merge two declared sections of the same parent in an opted-in instruction file: keep the first id, place the second
section under the first, drop the second id, and rewrite every same-file `depends` edge that named either section so it
names the kept section. Writes the file in place. The second heading stays, as a subsection of the first.

1. Take the file, the address of the section to keep, and the address of the section to merge into it. When any is
   missing, ask for it.
2. Write only when the author asked to merge those sections. Then run `merge <file> <keep> <from>`.
3. Report that the second section was merged into the first, and name both addresses.
4. When the command fails, write nothing more, and tell the failures apart: the file does not opt in; an address names
   nothing or more than one section; the two sections do not share a parent; an address names the same section twice; or
   the merge would duplicate an id or write a heading level outside 1 to 6. Name the file and the addresses.
