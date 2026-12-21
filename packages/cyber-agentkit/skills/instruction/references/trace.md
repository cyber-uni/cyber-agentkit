# Trace a declared id

Find the section or entry an address names in an opted-in instruction file, and list every same-file `depends` edge that
names that declaration. An address is an id, an id path, or a trailing part of one. It reads the file and changes none.

1. Take the file and the address the author names. When the author names the section by its heading only, say that
   `trace` needs an address, and ask for it.
2. Run `trace <file> <address>`.
3. Report the declaration: its kind, its full id path, and its source range. Then list each same-file `depends` edge that
   names it, with the target, the line, and the section that holds the edge. When none names it, say so.
4. When the command fails, tell the failures apart: the file does not opt in, so it has no trace; no section or entry
   matches the address; or the address is ambiguous, listing each full id path it prints. Name the file and the address,
   and print no declaration for a failure.
