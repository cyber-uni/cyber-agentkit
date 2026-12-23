---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/history/README.md
tests:
  - declared-sections.test.ts
metadata:
  ail: "1.0"
---

# A plugin's declared sections, read from its folder or from a git ref

## Intent

Finds a plugin's sections and histories where its own manifest declares them, in the working folder or at a git
ref, and answers each section's body (its wording, without the front matter) and history under its id path. A section
is a file `<id>.md` whose front matter holds the marker `instruction-section: 1`. It writes nothing.

- **E1** (induced) the plugin's manifest, the first of the manifest paths that names the
  plugin (`plugin.json` at the root, then each harness's own folder), declares one folder, relative to the plugin root,
  at `extensions["org.cyberuni.cyber-agentkit"].sections`; the sections are read from that folder, whatever it is
  named.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R1, .agents/spec/instruction-enhance/README.md R23, .agents/spec/instruction-enhance/README.md K5 -->
- **E2** (induced) the namespace of the sections is the manifest's `name`.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R23, .agents/spec/instruction-enhance/README.md K2 -->
- **E3** (induced) a section `<id>.md` has its history `<id>.history.md` beside it; an id path `a/b` is
  `a/b.md` and `a/b.history.md` in nested folders. A section with no history file has an empty history. The id comes
  only from the path (instruction-enhance#R32).
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R3, .agents/spec/instruction-enhance/history/README.md R27 -->
- **E4** (induced) a history file with no section text beside it is not a section.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R3 -->
- **E5** (induced) a manifest the plugin does not have fails `manifest-missing`; one with no declaration,
  `sections-undeclared`; a declared folder that is not a folder, `sections-folder-missing`; a folder outside the plugin
  root, `sections-outside-root`. None is a section with an entry missing.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R9 -->
- **E6** (induced) at a git ref, the manifest, the folder, the sections, and the histories are
  read as the ref holds them, so a moved folder is found where the ref declares it. A baseline that holds no manifest,
  a manifest with no sections declaration, or a declared folder it does not hold holds no sections: every section now
  counts as new and nothing is required (history#UC2.1, UC2.4, R28), so the first adoption of the declaration passes.
  Only these absences mean no sections; a manifest the ref holds that does not parse, a folder outside the root, or a
  git read that fails for another reason is `baseline-unreadable` (E7).
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R8, .agents/spec/instruction-enhance/history/README.md UC2.3, .agents/spec/instruction-enhance/history/README.md R28 -->
- **E7** (induced) a ref git cannot resolve, a git read that fails after the ref resolves (a folder
  or file git cannot read, as opposed to one the ref lacks), or a manifest the ref holds that does not parse fails
  `baseline-unreadable`, with git's reason when git gave one, apart from every problem of the sections.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R8, .agents/spec/instruction-enhance/history/README.md UC2.3 -->
- **E8** (induced) reading changes no file.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R9 -->
- **E9** (induced) only a file whose front matter holds
  `instruction-section: 1` is a section; its text is the body after the front matter, so the metadata is not part of it.
  Any other `.md` file in the folder is not a section. A history file beside an `<id>.md` that lacks the marker is
  answered as a lost marker of that id (`lostMarkers`), so the check can report it.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R31, .agents/spec/instruction-enhance/README.md R33, .agents/spec/instruction-enhance/README.md R34, .agents/spec/instruction-enhance/history/README.md R26, .agents/spec/instruction-enhance/history/README.md R35 -->
- **E10** (induced) a section whose body, after leading blank lines, does not begin with an ATX
  heading line (`#` to `######` and a space), or whose body holds the section's own id comment (the tagged `<!-- ail id: ... -->` in the lead right after the heading,
  never an untagged one, outside a fenced block; an id annotation on a paragraph or list item further down is an entry's
  and is allowed), is malformed: it is listed in `malformed` with the rule it broke (`no-heading` or `id-comment`) and is still
  read as a section, so a baseline's malformed section is read like any other. Later headings deeper than the first are
  allowed; one at the same or a higher level is `sibling-heading`. Inline code spans are ignored as well as fenced
  blocks when looking for an id comment (instruction-enhance#R34).
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R34 -->
- **E11** (induced) every read, from the folder or from a ref, drops a leading U+FEFF and turns
  `\r\n` into `\n`, so a checkout's line endings or a BOM are no change to a section's text or history.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R26 -->
- **E12** (induced) a marked file whose id path fails the shared id-path predicate (a segment
  with whitespace, `\` or `:`, the rule `retire` uses) is listed in `invalidIds` and is no section.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R39 -->
- **E13** (induced) a git ref is read at its merge base with HEAD, or at the ref itself when
  there is no merge base.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R38 -->
- **E14** (induced) a section also answers the metadata its front matter holds beside
  the marker, as `meta`: `destination` (`global` or `repository`, the one key that is also the plugin's "where it
  belongs" guidance), `covered-when` (the coverage test), and `stale-when`, each absent when the front matter has none.
  The metadata is no part of the section's text, so editing it changes no wording (instruction-enhance#R31).
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R42, .agents/spec/instruction-enhance/README.md R43, .agents/spec/instruction-enhance/README.md K6, .agents/spec/instruction-enhance/README.md K7 -->
- **E15** (induced) the value of `destination` is `global` or `repository`, optionally
  followed by the reason in prose (after whitespace, `:`, `,`, `;`, or a dash), which the section answers as
  `destinationReason`. A value that is neither (`elsewhere`, `globally`, a non-string) is answered as
  `invalidDestination` with the value as written and listed in `invalidDestinations` under its id; it is no
  `destination`, and the section is still read.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R42, .agents/spec/instruction-enhance/README.md K6, Q27 -->
