# Read an instruction file as a syntax tree

Read an opted-in instruction file into a syntax tree of its Markdown nodes, each with its source range, plus the AIL
annotations, Identifiers, sections, entries, and edges that overlay them. It reads the file and changes none.

1. Take the file the author names. When they name none, ask which file.
2. Run `tree <file>`. The default answer is the node counts: nodes, identifiers, and annotations. Add `--full` when the
   author wants the tree itself.
3. Report the counts, or the tree, as the command prints them.
4. When the command fails, say whether the file does not opt in, so it has no tree, or the file cannot be read. Print no
   tree for a failure.
