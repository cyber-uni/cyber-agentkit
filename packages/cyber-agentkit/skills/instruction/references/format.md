# Format instruction files

Put opted-in instruction files in canonical form, in place, or check that they are. It is the step after an agent or a
person edits an opted-in file such as an `AGENTS.md` or a `SKILL.md`, and the check CI runs. It never changes wording. A file
that still has the key `id` also has it taken out: an Identifier becomes a bold ID, `<plugin>:<name>` becomes the key
`plugin`, and the file's own references follow. Other files that named a removed id are not updated.

1. Take the files and folders the author names. When they name none, ask which. After an agent edited an opted-in file,
   the path is that file.
2. Run `format <path>...`, or `format --check <path>...` when the author wants to know without writing. It rewrites
   each opted-in file in place, and `--check` writes nothing.
3. Report each file as the command prints it, telling these apart:
   - formatted, or already canonical;
   - skipped: the file does not opt in to the instruction language. It is not a finding;
   - refused: the file is left unchanged and its problems are listed, because `instruction check` would fail on it (a
     duplicate or invalid id, an edge to nothing; errors about states do not refuse), an annotation sits where the model
     skips it, the same key is in two annotations of one element (`depends`, `from`, `seal`, and `plugin` are merged), a short key is declared twice in the front matter, or the rendering would change the file's model. Say each problem; fixing it is the
     author's edit, then run `format` again;
   - a path that is missing, cannot be read, or cannot be written.
   With `--check`, name each file that is not canonical. The run fails, with a non-zero exit, when a file is refused, a
   path fails, or `--check` finds a file not canonical.
4. Say what a rewrite does not touch: wording, front matter, criterion markers, and comments that are not annotations
   stay as written. The form is the one Prettier writes, so `format` and Prettier can both run on the same file.
5. In a folder walk, only `.md` files are read. Hidden folders, `node_modules`, and, inside a git repository, files git
   ignores are skipped. A file named directly is always read.
6. Suggest running `format` on the file after an agent edits an opted-in one, so the diff holds only the real change,
   and `format --check <paths>` in CI to fail a pull request whose opted-in files are not canonical. Add the CI step
   only when the author asks.
