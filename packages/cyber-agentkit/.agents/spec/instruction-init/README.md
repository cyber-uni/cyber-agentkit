---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
---

# instruction-init — opt a file in to the instruction language and give its sections ids in one operation

Reads and rewrites through the model of [instruction-model](../instruction-model/README.md); syntax is the design's: [agent instruction language](../../../../../docs/agent-instruction-language.md) (D11, Opt-in, Processing instructions). Issue [#703](https://github.com/cyber-uni/cyber-agentkit/issues/703), a slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Canonical form is [instruction-format](../instruction-format/README.md) K1.

## What

- **G1** (directed) An author opts an instruction file in and gives its sections ids in one operation, sees the proposal before anything is written, and gets a file whose wording is unchanged.
  <!-- ail sdd.from: #703, #658 -->

Today opting a file in is three hand edits: add the declaration, add an id to every section that something refers to, and add `depends` from the links each section already has. An author has to read the file to find which sections need an id, and an agent doing this by hand drifts from the canonical form.

## Non-goals

- **N1** (directed) Changing the wording inside a section. Init adds the declaration, ids, and edges; it does not rewrite prose.
  <!-- ail sdd.from: #703 -->
- **N2** (directed) Mentions. A mention is proposed when [mentions](../instruction-model/mentions/README.md) settles its surface form ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.from: #739 -->
- **N3** (induced) Renaming an id a section already declares. Init leaves a declared id as written.
  <!-- ail sdd.from: #703 UC3, #704 -->
- **N4** (induced) Format as a separate step. Init writes the file in canonical form; it does not replace `instruction format` for a file that already opts in and already has its ids.
  <!-- ail sdd.from: instruction-format N6 -->
- **N5** (induced) Offering the opt-in inside `enhance` for an `AGENTS.md`. That is [#696](https://github.com/cyber-uni/cyber-agentkit/issues/696).
  <!-- ail sdd.from: #703 -->

## Key terms

- **K1** (induced) **proposal**: the declaration, the ids, and the `depends` edges init would write, shown before the file is changed.
  <!-- ail sdd.from: #703 -->
- **K2** (induced) Shared: [instruction-model](../instruction-model/README.md) K1, K2, K4, K5, and [instruction-format](../instruction-format/README.md) K1.

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 instruction file author, person or agent | Opt a file in and give its sections ids without rewriting the wording |
| A2 | A2 instruction file author (never invokes as a second person) | See the proposal before the file changes |
| A3 | A3 tool that later reads the file (never invokes) | Parse a model whose ids and edges match what init wrote |

## Use cases

### **UC1** (directed) — An author opts a skill file in and gives its sections ids (A1, A2, A3)

- **Trigger:** the author asks to init a `SKILL.md` that does not opt in, whose section links to a reference file.
- **Entry points:** command `instruction init`, primary; library call that builds the proposal.
- **Inputs:** the file path.
- **Success:** the author sees the proposal; after it is accepted, `SKILL.md` declares `metadata.ail` as `"1.0"`, the section has an id and a `depends` edge to that reference, the wording is unchanged, and the file parses to a model with those ids and edges.
- **Extensions:**
  - **UC1.1** (directed) The author does not accept the proposal: the file is unchanged.
  - **UC1.2** (induced) A second run on the written file changes nothing.

### **UC2** (directed) — An author opts an `AGENTS.md` in without adding frontmatter (A1, A2)

- **Trigger:** the author asks to init an `AGENTS.md` that has no frontmatter.
- **Entry points:** command `instruction init`, primary.
- **Inputs:** the file path.
- **Success:** the declaration is the comment `<!-- ail 1.0 -->` before the first heading, and the top of the file is otherwise as it was.
- **Extensions:** none, a file without frontmatter keeps that form.

### **UC3** (directed) — An author inits a file that already opts in (A1)

- **Trigger:** the author asks to init a file that already declares the language.
- **Entry points:** command `instruction init`, primary.
- **Inputs:** the file path.
- **Success:** ids are added only to sections that lack one, and nothing else changes.
- **Extensions:**
  - **UC3.1** (directed) Every section already has an id: the file is unchanged.

## Criteria

**Proposal** (UC1, UC2, UC3)

- **R1** (directed) Init shows the proposal, and writes nothing until the author accepts it. (UC1, UC1.1, A2)
  <!-- ail sdd.from: #703 -->
- **R2** (directed) A file with frontmatter that does not opt in is proposed `metadata.ail` as the string `"1.0"`. A file without frontmatter is proposed the comment `<!-- ail 1.0 -->` before the first heading, and does not gain frontmatter. (UC1, UC2)
  <!-- ail sdd.from: #703, instruction-model K2 -->
- **R3** (directed) Each section that lacks an id is proposed one. A section that already declares an id keeps it. (UC1, UC3)
  <!-- ail sdd.from: #703 -->
- **R4** (directed) Each section is proposed a `depends` edge for a link it already has to another file or section, when that edge is not already declared. (UC1)
  <!-- ail sdd.from: #703 -->
- **R5** (directed) The wording inside every section stays as written. (UC1, N1)
  <!-- ail sdd.from: #703 -->

**Write** (UC1, UC2, UC3)

- **R6** (directed) After the author accepts, the written file parses to a model that holds the proposed declaration, ids, and edges, and the file is in canonical form. (UC1, A3)
  <!-- ail sdd.from: #703, instruction-format K1 -->
- **R7** (directed) A file that already opts in gains ids only on sections that lack one. (UC3)
  <!-- ail sdd.from: #703 UC3 -->
- **R8** (directed) A second run on a file init already wrote changes nothing. (UC1.2, UC3.1)
  <!-- ail sdd.from: #703 -->
- **R9** (directed) When the author does not accept the proposal, the file is unchanged. (UC1.1)
  <!-- ail sdd.from: #703 -->

## Open questions

- **Q1** (directed, #703) Which id to propose for a heading. Recommendation: the heading text lowercased, with each run of characters that are not letters or digits replaced by one hyphen, leading and trailing hyphens dropped; when that is empty or does not start with a letter, prefix `section-`; when that id is already used under the same parent, append `-2`, `-3`, and so on. A `SKILL.md` heading whose text is `Commands` or `Done when` is proposed `commands` or `done-when`.
- **Q2** (directed, #703) How the author accepts the proposal. Recommendation: the command prints the proposal and writes only when `--yes` is given; without `--yes` the file is unchanged.
- **Q3** (directed, #703) Which links become `depends` edges. Recommendation: a Markdown link whose target is a relative file path, a `#address` in the same file, or `path#address`; not an `http`, `https`, or `mailto` URL, and not a link inside a fenced code block.
- **Q4** (induced) Whether init also proposes ids for paragraphs and list items that lack one. Recommendation: sections only; an entry keeps the id it already declares.

This spec is not ready until Q1 to Q4 are answered.

## References

- Issue [#703](https://github.com/cyber-uni/cyber-agentkit/issues/703). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Decision [#658](https://github.com/cyber-uni/cyber-agentkit/issues/658). Related [#696](https://github.com/cyber-uni/cyber-agentkit/issues/696), [#704](https://github.com/cyber-uni/cyber-agentkit/issues/704).
- [instruction-model](../instruction-model/README.md), [instruction-format](../instruction-format/README.md).
- [agent instruction language](../../../../../docs/agent-instruction-language.md): Opt-in, Processing instructions, D11.
