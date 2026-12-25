---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.instruction-format: ../../instruction-format/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# skill-design/canonical-form — skill check warns when an opted-in skill file is not in canonical form

Child of [skill-design](../README.md). Canonical form is [instruction-format](../../instruction-format/README.md) K1. Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#710](https://github.com/cyber-uni/cyber-agentkit/issues/710).

## What

- **G1** (directed) `skill check` warns, without failing, when a file of an opted-in skill is not in canonical form, and names the format command that writes that form.
  <!-- ail sdd.decided-by: cyber-agentkit#710, cyber-agentkit#658 -->

Today `skill check` reports structural problems of an opted-in skill and says nothing when an id comment, a `depends` comment, or the spacing around them has drifted from canonical form. An agent that edits a skill can leave that drift, and the next reader sees two layouts for one file. Format already knows the form; `skill check` does not ask it.

## Non-goals

- **N1** (directed) Failing `skill check` because a file is not canonical. The warning never fails the check.
  <!-- ail sdd.decided-by: cyber-agentkit#710, cyber-agentkit#658 -->
- **N2** (directed) Rewriting the file. Format writes canonical form; this check only reports.
  <!-- ail sdd.from: instruction-format#G1 -->
- **N3** (induced) A skill that does not opt in. It keeps today's checks and gets no warning about form.
  <!-- ail sdd.decided-by: cyber-agentkit#710 -->
- **N4** (induced) A file format refuses. Structural checks already report those problems; this check does not add a second report of them.
  <!-- ail sdd.from: instruction-format#K2 -->

## Key terms

- **K1** (induced) Shared: [instruction-format](../../instruction-format/README.md) K1 **canonical form**.
  <!-- ail sdd.from: instruction-format#K1 -->
- **K2** (assumed) **opted-in skill file**: `SKILL.md`, or a Markdown file under `references/`, that opts in to the instruction language.
  <!-- ail -->

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 skill author, person or agent, who runs `skill check` | Learn that an opted-in file has drifted from canonical form, without the check failing |
| A2 | A2 CI job that runs `skill check` (never invokes as a person) | Keep a pull request passing when the only drift is form |

## Use cases

### **UC1** (directed) — An author checks a skill whose opted-in file is not canonical (A1)
<!-- ail -->

- **Trigger:** the author runs `skill check` on a skill that opts in, and a file of that skill is not in canonical form.
- **Entry points:** command `skill check`, primary.
- **Inputs:** the skill folder.
- **Success:** the check warns, names the file and the format command, and still exits as it would without that warning.
- **Extensions:**
  - **UC1.1** (directed) Every opted-in file of the skill is canonical: the check prints nothing about form.
    <!-- ail -->
  - **UC1.2** (directed) The skill does not opt in: the check reports no instruction-language aspect and no warning about form.
    <!-- ail -->

## Criteria

**Warning** (UC1)

- **R1** (directed) When an opted-in skill file is not in canonical form, `skill check` warns, names that file, and names `instruction format` as the command that writes the form. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#710 -->
- **R2** (directed) That warning never fails `skill check`. (UC1, N1)
  <!-- ail sdd.decided-by: cyber-agentkit#710, cyber-agentkit#658 -->
- **R3** (directed) When every opted-in skill file is canonical, `skill check` prints nothing about form. (UC1.1)
  <!-- ail sdd.decided-by: cyber-agentkit#710 -->
- **R4** (directed) A skill that does not opt in gets no warning about form. (UC1.2)
  <!-- ail sdd.decided-by: cyber-agentkit#710 -->
- **R5** (induced) A file format refuses is left to the structural checks; this warning is not raised for it. (N4)
  <!-- ail sdd.from: instruction-format#K2; sdd.serves: UC1 -->

## Open questions

None. [#658](https://github.com/cyber-uni/cyber-agentkit/issues/658) decided the warning, and [#710](https://github.com/cyber-uni/cyber-agentkit/issues/710) states the three cases.

## References

- Issue [#710](https://github.com/cyber-uni/cyber-agentkit/issues/710). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Decision [#658](https://github.com/cyber-uni/cyber-agentkit/issues/658).
- [instruction-format](../../instruction-format/README.md), [skill-design/check](../check/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): `skill check`.
