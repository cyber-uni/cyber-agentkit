---
implements:
  - ../../.agents/spec/instruction-model/README.md
tests:
  - front-matter.test.ts
metadata:
  ail: "1.0"
---

# Front matter: the block a file opens with, and the front matter the opt-in is read from

## Intent

Finds the front matter block an instruction file opens with, and reads a front matter value into the effective front
matter both readers of the opt-in read: `parseInstructionFile`, for a file read by itself, and the run, through
`givenFront`, for a named reference's composed front matter. One rule in one place, so the two never disagree on
whether a file opts in. It is pure, and never throws on the content.

- **E1** (induced) a block opens with `---` and closes with `---` or `...`, with `\n` or `\r\n`
  line ends, and may hold no YAML at all; it gives the YAML as written, what it parses to (nothing when it is not valid
  YAML), and how many lines it takes. A text that does not open with `---` has none.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R37, .agents/spec/instruction-model/README.md R35 -->
- **E2** (induced) front matter that is not a YAML mapping (nothing, invalid YAML, a list, a bare
  value) reads as none.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R36 -->
- **E3** (induced) a `metadata` that is not a map is left out, so it never by itself makes front
  matter count; a `metadata` map, an empty one included, is kept.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R36 -->
- **E4** (induced) the record keys are left out, and front matter left with no key reads
  as none; any other key, `description` for one, is kept.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R33, .agents/spec/instruction-model/README.md R35, .agents/spec/instruction-model/README.md K11 -->
