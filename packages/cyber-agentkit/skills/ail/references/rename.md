# Rename a section or an id

Rename what a section or an entry is named by in an opted-in instruction file and rewrite every `depends` edge and mention
(an address in square brackets in the text, such as `[#setup]`) that named it, in that file and,
when the author names other files, in those files, leaving every other character as written. Writes each rewritten file
in place. A named other file that does not opt in is left as written.

A section named by its heading anchor takes new heading text (`<next-id>` is that text, quoted), which rewords the
heading, or a bold ID such as `S1`, which is put in front of the text. A bold ID takes a new bold ID.

1. Take the file, the address, and the new heading text or id the author names. When any is missing, ask for it. Take
   each other file whose `depends` edges should follow: those the author names, and those the search `SKILL.md`'s Rules
   require finds.
2. Write only when the author asked to rename that id. Then run `rename <file> <address> <next-id>`, adding
   `--also <file>` for each other file.
3. Report that the id was rewritten, and name the old id and the new one. Say that `depends` edges that named the old
   id now name the new one, in that file and in each named other file that was rewritten.
   An override, a named file laid over this one, such as a repository's `.agents/references/<name>.md` over a plugin's
   reference, follows too: say so for each one rewritten. An `override-unclear` warning means the command could not tell
   whether a named file is one, so it did not follow: name the file, and say the author must check it by hand. To avoid
   that, also name with `--also`, before you run the command, each file the override's `extends` lists.
4. When the command fails, write nothing more, and tell the failures apart: the file does not opt in; the address
   names nothing or more than one declaration; the new id is not valid for that declaration; the new id would
   duplicate another id under the same parent; or an edge or a mention would name something else after the rename.
   Name the file, the address, and the new id.
   `broken-override` means the named override could not follow, and no file changed: name it, and say what the message
   says to edit there first.
