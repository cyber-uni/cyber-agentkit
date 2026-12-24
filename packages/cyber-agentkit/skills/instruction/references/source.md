# Say where a state came from

Print the state of a section or a statement of an opted-in instruction file, and who or what it came from (the key
`from`). It reads the file and changes none. The command's name is provisional.

1. Take the file and the address the author names. When either is missing, ask for it.
2. Run `source <file> <address>`.
3. Report the state and its source as printed. A section with no state of its own takes that of the section above it:
   name that section. When it prints no state, or no source recorded, say so, and guess neither.
4. When the command fails, say which: the file does not opt in; no section or entry matches the address; or the address
   is ambiguous, listing each full id path it prints.
