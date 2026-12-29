# Edit agent instructions

Make a change to agent instructions, such as an `AGENTS.md`, a `CLAUDE.md`, a skill's files, a rule, or a guide, so
that no id, `depends` edge, link, or seal is left wrong.

1. Name each file the change touches. A change made as part of other work, such as renaming a function that a rule
   names, or recording a rule the user states in passing, counts.
2. For each file, see whether it opts in to the instruction language: it has an `<!-- ail <version> -->` comment, or a
   `metadata.ail` key in its front matter. A file that does not: say so, edit it as plain text, add no opt-in, and
   skip the steps below for it.
3. Make each part of the change the way this table says. Load the command's file and follow it.

   | The change | How |
   | --- | --- |
   | Rename a heading or a bold ID | [rename](rename.md), never a text edit: the edges that name it follow |
   | Remove a bold ID or a plugin's claim | [delete](delete.md) |
   | Move a section under another parent | [move](move.md) |
   | Split one section in two, or join two | [split](split.md) or [merge](merge.md) |
   | Set or remove `depends` or another annotation key | [annotate](annotate.md) |
   | Seal a section or a statement | [seal](seal.md) |
   | Add or reword text | edit the text itself |

4. Before `rename`, `delete`, `move`, `split`, or `merge`, search the repository's other instruction files for the old
   heading, anchor, or ID, and pass each file that names it with `--also`.
5. Before changing text that carries a state of `approved`, `decided`, or `accepted`, or a `seal`, run `state` on it. A
   settled text changes only after the owner okays that change; a request to edit the file is not that okay. After an
   okayed change to sealed text, renew the seal as [seal](seal.md) says.
6. After writing, run `format <file>`, then `check <file>`. Repair what your change broke, and report what was broken
   before it without repairing it.
7. Report each file, the command that changed it or that its text was edited, and what `check` answered.
