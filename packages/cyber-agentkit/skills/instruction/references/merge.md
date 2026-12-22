# Merge two declared sections

Merge two declared sections of the same parent in an opted-in instruction file: keep the first id, place the second
section under the first, drop the second id, and rewrite every `depends` edge and mention (an address in square
brackets in the text, such as `[#setup]`) that named it, or a declaration under it, so it names what remains, in that
file and, when the author names other files, in those files. Writes each rewritten file in place. A named other file
that does not opt in is left as written. The second heading stays, as a subsection of the first.

1. Take the file, the address of the section to keep, and the address of the section to merge into it. When any is
   missing, ask for it. When the author names other files whose edges and mentions should follow, take those too.
2. Write only when the author asked to merge those sections. Then run `merge <file> <keep> <from>`, adding
   `--also <file>` for each other file named.
3. Report that the second section was merged into the first, and name both addresses and each other file that
   was rewritten.
4. When the command fails, write nothing more, and tell the failures apart: the file does not opt in; an address names
   nothing or more than one section; the two sections do not share a parent; an address names the same section twice;
   the merge would duplicate an id or write a heading level outside 1 to 6; or an edge or a mention would name
   something else after the merge. Name the file and the addresses.
