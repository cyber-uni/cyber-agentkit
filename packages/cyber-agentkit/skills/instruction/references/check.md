# Check an instruction file

Report the structural problems of one instruction file, such as an `AGENTS.md`, a `CLAUDE.md`, or a `SKILL.md`. It
reads the file and changes none.

1. Take the file the author names. When they name none, ask which file.
2. Run `check <file>`. Add `--strict` when the author wants warnings to fail it too, such as in CI.
3. Report the output as it prints:
   - Each `error` line fails the check: a section id declared twice under the same parent, an id that is not a valid
     name, or an edge or a mention (an address in square brackets in the text, such as `[#setup]`) of a file or
     section that does not exist, or whose address matches several sections (the message lists each full id path).
   - Each `warning` line is a problem that does not fail the check, unless it ran with `--strict`: then each one
     fails it, and counts as failing.
   - Each `info` line reports what the tool did, such as a managed region it left out of the section before it. It is
     not a problem to fix, and it fails nothing.
   - The last line gives `passed` or `failed` with the counts. The warnings count includes the `info` lines. A failed
     check ends with a non-zero exit.
   - A file that does not opt in to the instruction language prints that nothing was checked, and passes. Say so; it
     is not a finding.
   - When the file cannot be read, say why, apart from any problem of the file.
4. Offer to fix a problem only when the author asks. Fixing one edits the file, which is the author's decision.
