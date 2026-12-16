# Find a section by address

Print the section of an opted-in instruction file that an address names. An address is an id, an id path such as
`skills/references`, or a trailing part of one. In an `AGENTS.md` or `CLAUDE.md` that opts in (by the comment form or by the frontmatter key), a
plugin's section id carries the plugin's name, as `buddy-agent-harness:delegation`, and the address may leave the
namespace out. The section is found by its id, so it is
found even after its heading was reworded. It reads the file and changes none.

1. Take the file and the address the author names. When the author names the section by its heading only, say that `find`
   needs an address, and ask for it.
2. Run `find <file> <address>`. It prints the section's full id path as `id path: <path>` and, when the section's id
   carries a plugin namespace, `namespace: <plugin>`, then a blank line and the section's text, with the subsections
   under it. In JSON, `idPath`, `sectionId` (the bare id), and `namespace` (null for the owner's own section) sit
   beside `text`.
3. Show the text, and say which plugin claims the section when a `namespace` line is printed; no such line means the
   owner's own section. Name the section by its `id path` in a later call.
    When the id is declared twice under one parent, the section of the first declaration is printed.
4. When the command fails, tell the three failures apart: the file does not opt in, so it has no sections with ids; no
   section of the file matches the address; or `section-ambiguous`, where the address matches more than one section.
   An address equal to a section's full id path wins over sections that differ from it only by namespace, so
   `delegation` names the owner's own `delegation` beside `buddy-agent-harness:delegation`; a top-level `b` beside a
   nested `a/b` stays ambiguous. For `section-ambiguous`, list the candidate id paths it prints, namespaces included,
   and ask the author to name one of them: add the namespace when the candidates differ by it, else lengthen the
   address. Name the file and the address, and print no text as the section.
