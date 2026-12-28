# Split a declared section

Split a declared section of an opted-in instruction file at a heading inside it, and
rewrite every `depends` edge and mention (an address in square brackets in the text, such as `[#setup]`) that named
the original section to the part `--edge` chooses, in that file and, when the author names other files, in those
files. Writes each rewritten file in place. A named other file that does not opt in is left as written. The original
id stays on the first part. The second heading is promoted to the original level. The new id (`--next-id`) is that
heading's anchor, or a bold ID such as `S1`, which is written on the heading.

1. Take the file, the address of the section to split, the split heading (`--at`), and the new id (`--next-id`). When
   any is missing, ask for it. When the author names other files whose edges and mentions should follow, take those
   too.
2. Give each edge and mention that names the original section a part: one `--edge <dependent>=<part>` for each, where
   `<part>` is the original id or the new id, and `<dependent>` is the id of the section or entry that holds it, or
   its line, as `line:12`. For one in another file, write `--edge <file>#<dependent>=<part>`. When the author has not
   chosen a part for one, ask which part it should name, and write nothing yet.
3. Write only when the author asked to split that section. Then run
   `split <file> <address> --at <heading> --next-id <id>`, adding each `--edge`, and `--also <file>` for each other file
   named.
4. Report that the section was split, and name the original id, the split heading, the new id, and each
   other file that was rewritten.
   An override, a named file laid over this one, such as a repository's `.agents/references/<name>.md` over a plugin's
   reference, follows too: say so for each one rewritten. An `override-unclear` warning means the command could not tell
   whether a named file is one, so it did not follow: name the file, and say the author must check it by hand. To avoid
   that, also name with `--also`, before you run the command, each file the override's `extends` lists.
5. When the command fails, write nothing more, and tell the failures apart: the file does not opt in; an address names
   nothing or more than one section; the split point is not a heading inside the section; the new id is invalid or
   would duplicate a sibling; an edge or a mention that named the original has no `--edge`, listed with its file and
   line; or an edge or a mention would name something else after the split. Name the file and the address.
   `broken-override` means the named override could not follow, and no file changed: name it, and say what the message
   says to edit there first.
