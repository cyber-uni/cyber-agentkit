---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.instruction-model: ../../instruction-model/README.md
  ail.imports.canonical-form: ../canonical-form/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# skill-design/undeclared-links — skill check warns when a section links to a file or section its depends does not list

Child of [skill-design](../README.md). Coupling is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md) (`skill check`). Slice of epic [#655](https://github.com/cyber-uni/cyber-agentkit/issues/655), issue [#666](https://github.com/cyber-uni/cyber-agentkit/issues/666). Structural checks of an opted-in skill are [#659](https://github.com/cyber-uni/cyber-agentkit/issues/659).

## What

- **G1** (directed) `skill check` warns, without failing, when a section of an opted-in skill links to a file or a section that the section's `depends` does not list, so the author can declare the read before a stale result goes unnoticed.
  <!-- ail sdd.decided-by: cyber-agentkit#666 -->

Declared edges help only when they are complete. Today `skill check` reports an edge that names nothing, and says nothing when a section links to a file or a section that no edge of that section names. An author who adds a link can leave the edge out, and a later edit of the linked text can go unnoticed because nothing recorded the read.

## Non-goals

- **N1** (directed) Failing `skill check` because a link is undeclared. The warning never fails the check.
  <!-- ail sdd.decided-by: cyber-agentkit#666 -->
- **N2** (directed) Writing the missing `depends` edge. The check only reports.
  <!-- ail sdd.decided-by: cyber-agentkit#666 -->
- **N3** (induced) A skill that does not opt in. It keeps today's checks and gets no coupling warning.
  <!-- ail sdd.decided-by: cyber-agentkit#659 -->
- **N4** (induced) Mentions. A mention is checked when [mentions](../../instruction-model/mentions/README.md) settles its surface form ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.decided-by: cyber-agentkit#739 -->
- **N5** (induced) Measuring a skill's structure from declared edges. That is [#663](https://github.com/cyber-uni/cyber-agentkit/issues/663).
  <!-- ail sdd.decided-by: cyber-agentkit#663 -->

## Key terms

- **K1** (induced) **coupling link**: a Markdown link, outside a fenced code block and outside inline code, whose target is a relative file path, a `#address` in the same file, or `path#address`. An `http`, `https`, or `mailto` URL, an absolute path, and a link inside a fence or inline code are not coupling links.
  <!-- ail sdd.decided-by: cyber-agentkit#666 -->
- **K2** (induced) **declared**: a coupling link is declared when a `depends` item of the same owner names the same file, and, when the link names a section, that item names that section or the file as a whole.
  <!-- ail sdd.decided-by: cyber-agentkit#666 -->
- **K3** (induced) Shared: [instruction-model](../../instruction-model/README.md) K2, K4, and [skill-design/canonical-form](../canonical-form/README.md) K2.
  <!-- ail sdd.from: instruction-model#K2, instruction-model#K4, canonical-form#K2 -->

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 skill author, person or agent, who runs `skill check` | Learn that a section links to a file or a section its `depends` does not list, without the check failing |
| A2 | A2 CI job that runs `skill check` (never invokes as a person) | Keep a pull request passing when the only finding is an undeclared link |

## Use cases

### **UC1** (directed) — An author checks a skill whose section links outside its declared reads (A1, A2)
<!-- ail -->

- **Trigger:** the author runs `skill check` on a skill that opts in, and a section of that skill has a coupling link its `depends` does not list.
- **Entry points:** command `skill check`, primary.
- **Inputs:** the skill folder.
- **Success:** the check warns, names the file and the undeclared link, and still exits as it would without that warning.
- **Extensions:**
  - **UC1.1** (directed) Every coupling link of every opted-in file is declared: the check prints nothing about undeclared links.
    <!-- ail -->
  - **UC1.2** (directed) The skill does not opt in: the check reports no instruction-language aspect and no coupling warning.
    <!-- ail -->

## Criteria

**Warning** (UC1)

- **R1** (directed) When a section of an opted-in skill file has a coupling link its `depends` does not list, `skill check` warns and names that file and that link. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#666 -->
- **R2** (directed) That warning never fails `skill check`. (UC1, N1)
  <!-- ail sdd.decided-by: cyber-agentkit#666 -->
- **R3** (directed) When every coupling link of every opted-in file is declared, `skill check` prints nothing about undeclared links. (UC1.1)
  <!-- ail sdd.decided-by: cyber-agentkit#666 -->
- **R4** (directed) A skill that does not opt in gets no coupling warning. (UC1.2, N3)
  <!-- ail sdd.decided-by: cyber-agentkit#666, cyber-agentkit#659 -->
- **R5** (induced) A coupling link to a section is declared when the owner's `depends` names that section, or names the file that holds it as a whole. A `depends` that names only a section of a file does not declare a link to the file as a whole. (UC1, K2)
  <!-- ail sdd.decided-by: cyber-agentkit#666 -->
- **R6** (assumed) A URL, a `mailto` link, an absolute path, and a link inside a fence or inline code raise no coupling warning. (K1)
  <!-- ail sdd.serves: UC1 -->

## Open questions

- **Q1** (directed) Which links count. Recommendation: a Markdown link whose target is a relative file path, a `#address` in the same file, or `path#address`; not an `http`, `https`, or `mailto` URL, not an absolute path, and not a link inside a fenced code block or inline code.
  <!-- ail sdd.decided-by: cyber-agentkit#666 -->
- **Q2** (assumed) Whose `depends` must list the link. Recommendation: the section that owns the text the link sits in, which is the nearest section with an id at or above that text; a link in the preamble, or in a section with no id and no such ancestor, is owned by the file, whose `depends` are `metadata.ail.depends`.
  <!-- ail -->
- **Q3** (assumed) Whether a `depends` on a file covers a link to a section of that file. Recommendation: yes, because depending on the file already records a read of it; a `depends` that names only a section does not cover a link to the file as a whole.
  <!-- ail -->
- **Q4** (assumed) Whether an entry's `depends` counts. Recommendation: an entry's own coupling links are checked against that entry's `depends`; a section's `depends` does not declare a link that sits in an entry of that section.
  <!-- ail -->

This spec is not ready until Q1 to Q4 are answered.

## References

- Issue [#666](https://github.com/cyber-uni/cyber-agentkit/issues/666). Parent [#655](https://github.com/cyber-uni/cyber-agentkit/issues/655). Blocker [#659](https://github.com/cyber-uni/cyber-agentkit/issues/659).
- [skill-design/check](../check/README.md), [skill-design/canonical-form](../canonical-form/README.md), [instruction-model](../../instruction-model/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): `skill check`.
