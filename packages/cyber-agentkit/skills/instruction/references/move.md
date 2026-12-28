# Move a declared section

Move a declared section and the subsections under it under another parent of the same opted-in instruction file, or to
the file root when `--to` is omitted. Rewrites every `depends` edge and mention (an address in square
brackets in the text, such as `[#setup]`) that named a moved declaration to the new full id
path, in that file and, when the author names other files, in those files. Writes each rewritten file in place. A named
other file that does not opt in is left as written.

1. Take the file and the address of the section to move. Take the destination address when the author names one; omit
   `--to` to move the section to the file root. When the author names other files whose `depends` edges should follow,
   take those too.
2. Write only when the author asked to move that section. Then run `move <file> <address>`, adding `--to <address>` when
   a destination was named. When other files were named, add `--also <file>` for each.
3. Report that the section moved, and name the destination, or the file root. Say that `depends` edges that named a
   moved declaration now name it at its new id path, in that file and in each named other file that was rewritten.
   An override, a named file laid over this one, such as a repository's `.agents/references/<name>.md` over a plugin's
   reference, follows too: say so for each one rewritten. An `override-unclear` warning means the command could not tell
   whether a named file is one, so it did not follow: name the file, and say the author must check it by hand. To avoid
   that, also name with `--also`, before you run the command, each file the override's `extends` lists.
4. When the command fails, write nothing more, and tell the failures apart: the file does not opt in; an address names
   nothing or more than one section; the destination is the section itself or a subsection under it; the move would
   duplicate an id under the new parent; or an edge or a mention would name something else after the move. Name the
   file and the addresses.
   `broken-override` means the named override could not follow, and no file changed: name it, and say what the message
   says to edit there first.
