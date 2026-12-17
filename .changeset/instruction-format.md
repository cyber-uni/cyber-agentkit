---
'cyber-agentkit': minor
---

Add `instruction format`, which puts opted-in agent instruction files in canonical form in place, so a diff after an agent's edit holds only the real change ([#660](https://github.com/cyber-uni/cyber-agentkit/issues/660)).

- An element's annotations become one `ail` comment after it: `id` first, then `depends`, then the other keys as written, with one space inside each part. A heading's annotation sits after one blank line, with one blank line after it. A paragraph's or a list item's annotation sits on the line right after it. The file's own `<!-- ail 1.0 -->` goes before the first heading, followed by a blank line. The form is the one Prettier writes, so the two do not undo each other's work.
- Wording, front matter, criterion markers, comments that are not annotations (a managed region included), the byte order mark and line endings are kept.
- It takes files and folders. A folder walk inside a git repository skips files git ignores. A file that does not opt in is skipped.
- A file is left as it is, with its problems reported, when `instruction check` would fail on it (an invalid or duplicate id, an edge to nothing), when an annotation is misplaced, when one element has the same key in two annotations, or when formatting would change what the file parses to.
- `--check` writes nothing, lists each file not in canonical form, and fails, for CI.

The language now also reads a heading's annotation on the first non-blank line after the heading, so a file Prettier has formatted keeps its section ids. The rest of the toolkit follows:

- Reference composition reads a section's id after a blank line, so a formatted plugin section keeps its id when a project layer patches it, and composed output is in the canonical form.
- `enhance` accepts a section in the canonical form, and adopt, add and a rewrite leave it there: the id joins the section's existing `ail` comment instead of a second one.
