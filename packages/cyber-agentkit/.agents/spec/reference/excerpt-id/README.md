---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.contracts: ../contracts/README.md
  ail.imports.instruction-model: ../../instruction-model/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# reference/excerpt-id — an opted-in contract is excerpted by a declared section id

Part of [reference](../README.md), and an extension of [contracts](../contracts/README.md) UC35. Its IDs are its own, not shared with the parent: `R1` here is not the parent's R1. Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Issue [#664](https://github.com/cyber-uni/cyber-agentkit/issues/664), a slice of epic [#655](https://github.com/cyber-uni/cyber-agentkit/issues/655). Finding a section by id is [instruction-model](../../instruction-model/README.md).

## What

- **G1** (decided) A brief quotes a contract party by the section's declared id, so rewording that heading still yields the same section.
  <!-- ail sdd.decided-by: cyber-agentkit#664 -->

Today `excerpt` finds a party's section by matching the heading text to the party name. Rewording the heading breaks every brief that quotes it, even when the section still declares an id. A file that does not opt in has no ids, so heading text is the only address it has.

A reworded heading alone still fails `reference check`, whose match stays on the heading text (N1, [contracts](../contracts/README.md) R157), until the `contract:` block lists the party by the new heading. The briefs that quote the id need no change.

## Key terms

- **K1** (derived) **declared id**: the id a section of an opted-in file declares, as [instruction-model](../../instruction-model/README.md) reads it.
  <!-- ail sdd.decided-by: cyber-agentkit#664 -->
- **K2** (derived) Shared: [reference/contracts](../contracts/README.md) UC35, R159, R160, and [instruction-model](../../instruction-model/README.md) K2, K9.
  <!-- ail from: contracts#UC35, contracts#R159, contracts#R160, instruction-model#K2, instruction-model#K9 -->

## Non-goals

- **N1** (decided) Changing how `check` matches a listed party to a section. That match stays on the heading text.
  <!-- ail sdd.decided-by: cyber-agentkit#664 -->
- **N2** (decided) Mentions. A mention is updated when [mentions](../../instruction-model/mentions/README.md) settles its surface form ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.decided-by: cyber-agentkit#739 -->
- **N3** (derived) Excerpting an entry, or a section that is not a listed party's. The excerpt is still one party's top-level section.
  <!-- ail from: contracts#R159 -->
- **N4** (derived) Changing the excerpt of a contract that does not opt in. Heading text keeps working there.
  <!-- ail sdd.decided-by: cyber-agentkit#664 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A skill that writes a brief | Quote a party's section after its heading has been reworded |
| A2 | A contract author (never invokes) | Reword a party heading without rewriting every brief that quotes it |
| A3 | A brief that already names a party (never invokes) | Keep receiving that party's section when the contract does not opt in, and when the heading still matches |

## Use cases

### **UC1** — A brief quotes an opted-in party by declared id (A1, A2)

<!-- ail seal: 98dce619 -->

(decided)

- **Trigger:** a skill asks for the excerpt of a listed party of an opted-in contract, naming the section's declared id.
- **Entry points:** command `reference excerpt`, primary; library call that builds the excerpt.
- **Inputs:** the contract name and the declared id.
- **Success:** the excerpt is the version line, a blank line, then that party's top-level section word for word, even after the heading was reworded.
- **Extensions:**
  - **UC1.1** (decided) The id names no section: the excerpt is refused.
    <!-- ail -->
  - **UC1.2** (assumed) The id names a section that is not a listed party's: the excerpt is refused.
    <!-- ail -->

### **UC2** — A contract that does not opt in is still excerpted by party heading (A3)

<!-- ail seal: 818fabe8 -->

(decided)

- **Trigger:** a skill asks for the excerpt of a listed party of a contract that does not opt in.
- **Entry points:** command `reference excerpt`, primary.
- **Inputs:** the contract name and the party name.
- **Success:** the excerpt is the same text heading matching already yields.
- **Extensions:** none, a file that does not opt in has no declared id.

### **UC3** — An opted-in contract is still excerpted by the listed party name (A3)
<!-- ail -->

(assumed)

- **Trigger:** a skill asks for the excerpt of a listed party of an opted-in contract, naming the party as the `contract:` block lists it.
- **Entry points:** command `reference excerpt`, primary.
- **Inputs:** the contract name and the listed party name.
- **Success:** the excerpt is that party's section, found by its heading.
- **Extensions:**
  - **UC3.1** (assumed) The heading was reworded so it no longer matches the listed party, and the caller named the party rather than the id: the excerpt is refused.
    <!-- ail -->

## Criteria

**Id** (UC1)

- **R1** (decided) When the contract opts in and the argument is a declared id of a listed party's top-level section, the excerpt is the version line, a blank line, then that section word for word. (UC1)
  <!-- ail from: contracts#R159; sdd.decided-by: cyber-agentkit#664 -->
- **R2** (decided) After that heading is reworded, the same id still yields the section. (UC1, A2)
  <!-- ail sdd.decided-by: cyber-agentkit#664 -->
- **R3** (decided) An argument that names no listed party and no declared id of one is refused. (UC1.1, UC1.2)
  <!-- ail from: contracts#R160; sdd.decided-by: cyber-agentkit#664 -->
- **R8** (derived) An id two sections declare in bold under one parent names the first of them. One that only comes from the words of two headings names neither, and the excerpt is refused. (UC1)
  <!-- ail from: instruction-model#K9 -->

**Heading** (UC2, UC3)

- **R4** (decided) A contract that does not opt in is excerpted by the listed party heading, as today. (UC2, N4)
  <!-- ail sdd.decided-by: cyber-agentkit#664 -->
- **R5** (derived) An opted-in contract whose heading still matches the listed party is excerpted when the caller names that party. (UC3)
  <!-- ail sdd.decided-by: cyber-agentkit#664, Council 2026-12-24 Q18 -->
- **R6** (derived) An opted-in contract whose heading no longer matches the listed party is refused when the caller names the party rather than the id. (UC3.1)
  <!-- ail sdd.decided-by: cyber-agentkit#664 -->
- **R7** (decided) When one argument matches one section's declared id and another section's heading, the declared id wins. (UC1)
  <!-- ail sdd.decided-by: Council 2026-12-24 Q19 -->

## Open questions

None.

## References

- Issue [#664](https://github.com/cyber-uni/cyber-agentkit/issues/664). Parent [#655](https://github.com/cyber-uni/cyber-agentkit/issues/655).
- [reference/contracts](../contracts/README.md), [instruction-model](../../instruction-model/README.md).
- Research for the instruction language this builds on: [skill instruction language prior art](../../../../../../.research/skill-instruction-language-prior-art/conclusion.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Opt-in, Section identifiers.
