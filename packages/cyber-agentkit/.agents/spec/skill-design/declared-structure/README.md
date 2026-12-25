---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.test: ../test/README.md
  ail.imports.skill-design: ../README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# skill-design/declared-structure — skill structure measures an opted-in skill from its declared edges and names that source

Child of [skill-design](../README.md). Scope inputs of an opted-in skill are [skill-design/test](../test/README.md) R224 to R227. Slice of epic [#655](https://github.com/cyber-uni/cyber-agentkit/issues/655), issue [#663](https://github.com/cyber-uni/cyber-agentkit/issues/663). Hashing those inputs is [#662](https://github.com/cyber-uni/cyber-agentkit/issues/662).

## What

- **G1** (directed) `skill structure` measures an opted-in skill from the declared edges of its scopes, and the report names that source, so an author can compare blast radius before and after declaring the reads.
  <!-- ail sdd.decided-by: cyber-agentkit#663 -->

Today `skill structure` measures isolation and blast radius from the inputs each eval scope records. For a skill that does not opt in, those inputs are guessed from headings and links. For a skill that opts in, `skill test` already takes a scope's inputs from the declared edges. An author who declares the reads cannot tell from the structure report whether the numbers used those edges or the old guess, and cannot trust a before-and-after comparison of blast radius.

## Non-goals

- **N1** (directed) Changing how `skill test` hashes a scope. That is [#662](https://github.com/cyber-uni/cyber-agentkit/issues/662).
  <!-- ail sdd.decided-by: cyber-agentkit#662, cyber-agentkit#663 -->
- **N2** (directed) Opting the `skill` skill in, or measuring the effect of that opt-in. That is [#667](https://github.com/cyber-uni/cyber-agentkit/issues/667).
  <!-- ail sdd.decided-by: cyber-agentkit#667 -->
- **N3** (induced) Failing `skill structure` because isolation or blast radius is low. The score still reports and never fails.
  <!-- ail sdd.decided-by: cyber-agentkit#538 -->
- **N4** (induced) Warning when a section links outside its declared `depends`. That is [#666](https://github.com/cyber-uni/cyber-agentkit/issues/666).
  <!-- ail sdd.decided-by: cyber-agentkit#666 -->
- **N5** (induced) A skill that does not opt in. It keeps today's measure from guessed headings and links.
  <!-- ail sdd.decided-by: cyber-agentkit#663 -->

## Key terms

- **K1** (induced) **declared-edge inputs**: the inputs [skill-design/test](../test/README.md) R224 to R227 give each scope of a skill that opts in.
  <!-- ail sdd.from: test#R224; sdd.decided-by: cyber-agentkit#662 -->
- **K2** (induced) **guessed inputs**: the inputs [skill-design/test](../test/README.md) R178 gives each scope of a skill that does not opt in.
  <!-- ail sdd.from: test#R178 -->
- **K3** (induced) **source**: the way the measured inputs were taken: declared edges, or guessed headings and links.
  <!-- ail sdd.decided-by: cyber-agentkit#663 -->
- **K4** (induced) Shared: [skill-design](../README.md) K11, K19, and [skill-design/test](../test/README.md) R178, R181, R224 to R227.
  <!-- ail sdd.from: skill-design#{K11, K19}, test#R178, test#R181, test#R224 -->

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 skill author, person or agent, who runs `skill structure` | See isolation and blast radius computed from the declared edges of an opted-in skill, and see which source the report used |
| A2 | A2 `create` or `update` run that reports structure numbers (never invokes as a person) | Report the same numbers the author would see from `skill structure`, including the source |

## Use cases

### **UC1** (directed) — An author measures an opted-in skill (A1, A2)
<!-- ail -->

- **Trigger:** the author runs `skill structure` on a skill that opts in and has readable evals.
- **Entry points:** command `skill structure`, primary.
- **Inputs:** the skill folder.
- **Success:** isolation and blast radius are computed from the declared-edge inputs of each scope, and the report names that source.
- **Extensions:**
  - **UC1.1** (directed) The skill does not opt in: the measure uses guessed inputs, and the report names that source.
    <!-- ail -->
  - **UC1.2** (assumed) The folder holds no `SKILL.md`, or the evals cannot be read: the command fails as it does today.
    <!-- ail -->

### **UC2** (directed) — An author compares blast radius before and after declaring the reads (A1)
<!-- ail -->

- **Trigger:** the author measures a skill, declares its reads, and measures again.
- **Entry points:** command `skill structure`, primary.
- **Inputs:** the skill folder before and after the opt-in.
- **Success:** the second report names declared edges as the source, and a section that no declared edge reaches is no input of a scope that did not declare it, so its blast radius is not the guessed one.
- **Extensions:**
  - **UC2.1** (assumed) The second measure still uses guessed inputs: the report names that source, and the comparison is not a declared-edge measure.
    <!-- ail -->

## Criteria

**Measure** (UC1, UC2)

- **R1** (directed) For a skill that opts in, isolation and blast radius are computed from the declared-edge inputs of each scope. (UC1, K1)
  <!-- ail sdd.from: test#R224; sdd.decided-by: cyber-agentkit#663 -->
- **R2** (directed) For a skill that does not opt in, isolation and blast radius are computed from the guessed inputs of each scope. (UC1.1, N5, K2)
  <!-- ail sdd.from: test#R178; sdd.decided-by: cyber-agentkit#663 -->
- **R3** (directed) A section with an id that no declared edge of a scope reaches is no input of that scope, so an edit to it does not add that scope's cases to the section's blast radius. (UC2, K1)
  <!-- ail sdd.from: test#R224; sdd.decided-by: cyber-agentkit#663 -->
- **R4** (induced) The trigger scope keeps the inputs [skill-design/test](../test/README.md) R228 gives it. (UC1, K4)
  <!-- ail sdd.from: test#R228 -->

**Report** (UC1, UC2)

- **R5** (directed) The report of a skill that opts in names declared edges as the source. (UC1, K3)
  <!-- ail sdd.decided-by: cyber-agentkit#663 -->
- **R6** (directed) The report of a skill that does not opt in names guessed headings and links as the source. (UC1.1, K3)
  <!-- ail sdd.decided-by: cyber-agentkit#663 -->
- **R7** (induced) `skill structure` still reports and never fails on a low isolation or a wide blast radius. (N3)
  <!-- ail sdd.decided-by: cyber-agentkit#538; sdd.serves: UC1, UC2 -->
- **R8** (induced) When the folder holds no `SKILL.md`, or the evals cannot be read, `skill structure` fails as it does today. (UC1.2)
  <!-- ail sdd.decided-by: cyber-agentkit#538 -->

## Open questions

- **Q1** (directed) Whether structure walks the declared edges itself, or measures the inputs `skill test` already hashes. Recommendation: measure those hashed inputs, because #662 already takes them from the declared edges, and a second walk could drift from the hashes that decide staleness.
  <!-- ail sdd.decided-by: cyber-agentkit#663 -->
- **Q2** (assumed) How the report names the source. Recommendation: one line `source: declared edges` when every scope other than trigger was taken by edges; `source: guessed headings and links` when none was; when some scopes used edges and some did not, name each scope's source.
  <!-- ail -->
- **Q3** (assumed) Whether a mixed skill, where `SKILL.md` opts in and a linked file does not, still counts as declared edges. Recommendation: yes for each scope whose inputs were taken by edges, which is what hashing already records; a scope left on guessed headings names that source.
  <!-- ail -->
- **Q4** (assumed) Whether isolation uses the same inputs as blast radius. Recommendation: yes, because both numbers are computed from the recorded scope inputs, and the issue asks for both to come from the declared edges.
  <!-- ail -->

This spec is not ready until Q1 to Q4 are answered.

## References

- Issue [#663](https://github.com/cyber-uni/cyber-agentkit/issues/663). Parent [#655](https://github.com/cyber-uni/cyber-agentkit/issues/655). Blocker [#662](https://github.com/cyber-uni/cyber-agentkit/issues/662). Blocks [#667](https://github.com/cyber-uni/cyber-agentkit/issues/667).
- [skill-design/test](../test/README.md), [skill-design/undeclared-links](../undeclared-links/README.md), [instruction-model](../../instruction-model/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): `skill structure`.
