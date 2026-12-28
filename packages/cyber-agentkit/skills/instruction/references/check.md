# Check an instruction file

Report the structural problems of instruction files, such as an `AGENTS.md`, a `CLAUDE.md`, or a `SKILL.md`. It reads
files and changes none.

1. Take the files and folders the author names. When they name none, ask which.
2. Run `check <path>...` once, with every path. A folder is read for its `.md` files, but not its hidden folders,
   `node_modules`, or files git ignores: name a hidden folder, such as `.agents`, itself. Add `--strict` when the author
   wants warnings to fail it too, such as in CI.
3. Report the output as it prints:
   - Each `error` line fails the check: a bold ID or a plugin's claim repeated under the same parent, a claim that is not
     valid, two comments on one block that disagree, a state with no id, a missing state, a `derived` or `borrowed` state
     with no `from`, text changed under a `seal`, or an edge or a mention (an address in square brackets in the text, such as `[#setup]`) of a file or
     section that does not exist, or whose address matches several sections (the message lists each full id path).
     A short key (a name the file gives a target with `ail.imports.<key>` or `ail.implements.<key>`) fails it too when it
     is declared twice, is not a valid name, or stands for anything but one whole target, or for a file or asset that is not
     there. A URL and a reference are not looked for.
   - Each `warning` line is a problem that does not fail the check, unless it ran with `--strict`: then each one
     but `deprecated-version` fails it, and counts as failing. That one names a file that says `1.0`: it is read as
     `0.1`, and the fix is to write `0.1` once each tool that reads the file knows it.
   - Each `info` line reports what the tool did, such as a managed region it left out of the section before it. It is
     not a problem to fix, and it fails nothing.
   - For one file, the last line gives `passed` or `failed` with the counts of problems. The warnings count includes the
     `info` lines.
   - For several paths or a folder, each file has a line with its status, and the last line counts files by status, not
     problems, such as `failed (3 files: 1 failed, 1 not-opted-in, 1 passed)`. Name each file that failed.
   - A failed check ends with a non-zero exit.
   - A file that does not opt in to the instruction language is not checked, and passes. Say so; it is not a finding,
     unless it has a `missed-opt-in` warning: it has `ail` comments, so its opt-in is missing or misspelled. Give the fix
     the message names.
   - A path that does not exist or cannot be read fails the check. Say why, apart from any problem of a file.
4. Offer to fix a problem only when the author asks. Fixing one edits the file, which is the author's decision.
