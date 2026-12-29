# Trace a declared id

Find the section or entry an address names in an opted-in instruction file, and list every `depends` edge and mention
(an address in square brackets in the text, such as `[#setup]`) that names that declaration: the same-file edges, and,
when the author names other files, the edges of those files whose path and address name it. An address is an id, an id
path, or a trailing part of one. It reads the files and changes none.

1. Take the file and the address the author names. When the author names the section by its heading only, say that
   `trace` needs an address, and ask for it. When the author names other files to search, take those too.
2. Run `trace <file> <address>`. When other files were named, add `--also <file>` for each.
3. Report the declaration: its kind, its full id path, and its source range. Then list each `depends` edge and each
   mention that names it, told apart, with the file that holds the edge, the target, the line, and the section that
   holds the edge. When none names it, say so. A named file laid over this one, such as a repository's
   `.agents/references/<name>.md` over a plugin's reference, is an override: say where it replaces, removes, or cites the
   declaration, as the output marks. An `override-unclear` note means the command could not tell whether a named file is
   one, so it counted none of that: name the file, and offer to run again with the files its `extends` lists named too.
4. When the command fails, tell the failures apart: the file does not opt in, so it has no trace; no section or entry
   matches the address; or the address is ambiguous, listing each full id path it prints. Name the file and the address,
   and print no declaration for a failure.
