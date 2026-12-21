# Split a declared section

Split a declared section of an opted-in instruction file at a heading inside it, give the second part a new id, and
rewrite every same-file `depends` edge that named the original section to the part `--edge` chooses. Writes the file in
place. The original id stays on the first part. The second heading is promoted to the original level.

1. Take the file, the address of the section to split, the split heading (`--at`), and the new id (`--next-id`). When any
   is missing, ask for it.
2. When a same-file `depends` edge names the original section, take one `--edge <dependent>=<part>` for each, where
   `<dependent>` is the id of the section or entry that holds the edge and `<part>` is the original id or the new id.
   When the author has not chosen a part for an edge, ask which part that edge should name, and write nothing yet.
3. Write only when the author asked to split that section. Then run `split <file> <address> --at <heading> --next-id <id>`,
   adding each `--edge`.
4. Report that the section was split, and name the original id, the split heading, and the new id.
5. When the command fails, write nothing more, and tell the failures apart: the file does not opt in; an address names
   nothing or more than one section; the split point is not a heading inside the section; the new id is invalid or would
   duplicate a sibling; or a `depends` edge that named the original has no `--edge`. Name the file and the address.
