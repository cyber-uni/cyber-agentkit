---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.history: history/README.md
  ail.imports.prose-update: ../prose-update/README.md
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-enhance — a user's plugin-written AGENTS.md sections are brought to a plugin's newer wording, judged against the history of that section's wordings

Builds on [prose-update](../prose-update/README.md) (the mechanics of retiring and classifying wordings) and
[instruction-model](../instruction-model/README.md) (finding a section by id). Issue
[#505](https://github.com/cyber-uni/cyber-agentkit/issues/505), under epic
[#656](https://github.com/cyber-uni/cyber-agentkit/issues/656). Child specs hold the use cases.

## What

- **G1** (approved) Purpose: one system holds the history of a section's wordings, so a plugin can retire a wording, a present section can be judged against that history, and a check or `doctor` can read the result.
  <!-- ail from: cyber-agentkit#505 -->
  <!-- ail sdd.decided-by: cyber-agentkit#505 -->
- **G2** (approved) Purpose: when a plugin rewrites a section it keeps in a user's `AGENTS.md`, a user who adopted the old wording is offered the new one with their own sentences kept, and a user who wrote their own is left alone.
  <!-- ail from: cyber-agentkit#505 -->
  <!-- ail sdd.decided-by: cyber-agentkit#505 -->

Today `enhance` lives in buddy-agent-harness: it finds each of its eight sections by heading, compares the full text, and
reads a history file per section, and its `doctor` reads those files to say whether a section is current. Another plugin
that keeps a section in a user's `AGENTS.md` would have to build the same machinery, and a section whose heading the user
rewords is no longer found.

This capability keys each plugin section's history by the section's id, judges a present section against it, offers the
newer wording through `enhance`, and lets a check or `doctor` read the verdict. The plugin keeps shipping its own section
text and history.

## Non-goals

- **N1** (approved) Moving `enhance` beyond what #505 decides.
  <!-- ail from: cyber-agentkit#656 -->
  <!-- ail sdd.decided-by: cyber-agentkit#656 -->
- **N2** (approved) Opting in an `AGENTS.md` the owner did not approve. `enhance` may offer the opt-in and writes it only with the owner's approval (R64).
  <!-- ail from: cyber-agentkit#656, cyber-agentkit#696, cyber-agentkit#656 Q15 -->
  <!-- ail sdd.decided-by: cyber-agentkit#656, cyber-agentkit#696, cyber-agentkit#656 Q15 -->
- **N3** (approved) Following a section across a renamed id.
  <!-- ail from: Council 2026-12-14, cyber-agentkit#505 -->
  <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505 -->
- **N4** (approved) Changing `prose-update`. Its facts, history text shape, and `retire` are used as they are. Where answer 1 says "unchanged", it holds for `prose-update` only; `instruction-model` gains the namespace statements (the Council 2026-12-14, #505 follow-up Q2: "'Unchanged' holds for prose-update only. instruction-model gets the namespace statements.").
  <!-- ail from: Council 2026-12-14, cyber-agentkit#505 -->
  <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505 -->
- **N5** (induced) Judging by meaning, in the verdicts, whether a section is already covered. The verdicts come from the sentences compared; the coverage decision before a `missing` section is offered is the skill's agent's (R46), not a verdict; so is the "Stale when" test on a present section (R57; the Council 2026-12-15, #691 Q28: "The verdicts still judge structure only.").
  <!-- ail sdd.from: prose-update#N1; sdd.why: “This narrows the rule that a missing section is always offered: a section the owner already covers in their own words is not offered.”; sdd.decided-by: cyber-agentkit#691 Q17 -->

## Key terms

Shared terms: [glossary](../glossary.md) (enhance, doctor, check). Wording, offered wording, retired wording, found text,
and history are [prose-update](../prose-update/README.md) K1 to K3; section id, id path, and address are
[instruction-model](../instruction-model/README.md) K4, K8, and K9.

- **K1** (approved) **plugin section**: a section of a user's `AGENTS.md` whose id carries a plugin's name as a namespace ([instruction-model](../instruction-model/README.md) K10), written `<plugin>:<id>` on the first id of its id path, so the id shows which plugin claims it. A section whose id has no namespace is the owner's own.
  <!-- ail from: cyber-agentkit#726 {Q40, Q50, O83, Q51, O89}, Council 2026-12-14, cyber-agentkit#505, cyber-agentkit#726 {Q55, O105} -->
  <!-- ail sdd.from: agent-instruction-language#D10; sdd.decided-by: cyber-agentkit#726 {Q40, Q50, O83, Q51, O89}, Council 2026-12-14, cyber-agentkit#505, cyber-agentkit#726 {Q55, O105} -->
- **K2** (approved) **history key**: a plugin section's namespace plus its id path, that is, its id path with `<plugin>:` on the first id.
  <!-- ail from: Council 2026-12-14, cyber-agentkit#505 -->
  <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505 -->
- **K3** (approved) **verdict**: what a plugin section is judged to be against its history, one of six:
  <!-- ail -->
  - `current`: the current wording, possibly with sentences the owner added.
  - `outdated`: a retired wording, unchanged.
  - `edited`: a retired wording the owner changed, whether the change merges cleanly or collides. The collision detail travels with the verdict.
  - `owner's own`: shares no sentence with any wording the plugin shipped.
  - `can't tell`: a tied base, or an empty section. A section with no history is judged as if its history held the current wording alone.
  - `missing`: a plugin section the file does not hold. `enhance` offers it as an addition for the section's destination (K6), unless the owner already covers it (R46).
  <!-- ail from: Council 2026-12-14, cyber-agentkit#505, cyber-agentkit#691 Q18, Council 2026-12-14 Q1 -->
  <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505, cyber-agentkit#691 Q18, Council 2026-12-14 Q1 -->
- **K4** (approved) **baseline**: an earlier state of the plugin's section text, such as the base branch in CI, that a change is compared with.
  <!-- ail from: Council 2026-12-14, cyber-agentkit#505 -->
  <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505 -->
- **K5** (approved) **declared location**: where a plugin says, in its own manifest, that its section text and history are, which `enhance` reads.
  <!-- ail from: Council 2026-12-14, cyber-agentkit#505, Council 2026-12-14 Q2 -->
  <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505, Council 2026-12-14 Q2 -->
- **K6** (approved) **destination**: where a plugin section belongs, the global agent instructions file or the repository's `AGENTS.md`, named by the section file's front matter. It is one piece of metadata, the same that carries the plugin's "where it belongs" guidance, and its value may carry the reason in prose after the destination, which the skill shows the owner.
  <!-- ail from: cyber-agentkit#691 {Q16, Q27}, cyber-agentkit#691 Q23 -->
  <!-- ail sdd.decided-by: cyber-agentkit#691 {Q16, Q27}, cyber-agentkit#691 Q23 -->
- **K7** (approved) **coverage test**: the plugin's own test, kept in the section file's front matter (R43), for whether an owner's file already covers a section in the owner's own words.
  <!-- ail from: cyber-agentkit#691 Q17 -->
  <!-- ail sdd.decided-by: cyber-agentkit#691 Q17 -->
- **K8** (induced) **recognised section**: a section of an `AGENTS.md` whose heading matches a plugin section and whose text the judge's own comparison ([judge](./judge/README.md) R36) calls `current` or `outdated`, taken on the section's own text or on its text with its subsections; so a section with subsections the owner added that the judge calls `current` is recognised by text, not by heading only. Revised 2026-12-16 by code-controller's commit 383d04f01. A section whose heading matches but whose text equals no wording is a heading-only match (R67).
  <!-- ail sdd.why: “It recognises a section by its heading, and confirms the match by comparing the text with the section's current wording and the wordings in its history.”; sdd.decided-by: cyber-agentkit#696, cyber-agentkit#656, cyber-agentkit#656 Q15, cyber-agentkit#696 P6 -->

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1.1 | A1 plugin author | Retire a section's wording and keep it, so sections written from it are still recognised |
| A1.2 | A1, or a CI job acting for them | Learn that a section's wording changed with no history entry added |
| A2.1 | A2 owner who runs `enhance` | Be offered, one at a time, the newer wording of each plugin section they adopted, with their own sentences kept, and approve each |
| A2.2 | A2 owner (never invokes) | Have the sentences and sections they wrote left alone |
| A2.3 | A2 owner whose file has not opted in, or whose adopted sections carry no id | Opt the file in and have the plugin sections they adopted recognised and tagged, with their approval, so they are judged and not offered again as duplicates |
| A3.1 | A3 check or `doctor` author (a program) | Get each plugin section's verdict without judgment |

Actors are assumed: the Council named the capabilities, not the actors. A2.3 is induced from #696 ("Use Cases": an existing buddy-agent-harness user, an owner who declines).

## Use cases

Each use case lives in the child that owns the capability.

| Child | Capability | Use cases |
| --- | --- | --- |
| [history](./history/README.md) | Keep and require the retired wordings of a section | UC1, UC2 |
| [judge](./judge/README.md) | Say what a present section is against its history | UC3 |
| [amend](./amend/README.md) | Offer the newer wording and write what the owner approves | UC4 |

## Criteria

**Whole system** (UC*)

- **R1** (approved) A plugin keeps its section text and its history; the history, the judgment, and the amendment read them from the location the plugin declared in its own manifest. (UC*)
  <!-- ail from: Council 2026-12-14, cyber-agentkit#505 -->
  <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505 -->
- **R2** (induced) The same section text, history, and file give the same verdicts and the same offered text on every call; the agent's decisions that the owner already covers a section (R46) and that a present section is stale (R57) are not part of what must repeat. (UC*)
  <!-- ail sdd.from: prose-update#R14; sdd.decided-by: cyber-agentkit#691 Q17 -->
- **R23** (approved) A plugin declares one folder in its own manifest; that folder holds each section's text and its history, and the namespace of the plugin's sections is the plugin's name from that manifest. (UC*)
  <!-- ail from: cyber-agentkit#689 {Q1, O1} -->
  <!-- ail sdd.decided-by: cyber-agentkit#689 {Q1, O1} -->
- **R31** (approved) A section's file in the declared folder is `<id>.md`, marked as a section by front matter that holds only that marker and the section's metadata; its body, the heading line and prose, is the section's wording; a file in the folder without the marker is not a section; and editing the metadata is not a wording change. (UC*)
  <!-- ail from: cyber-agentkit#689 {Q8, P3} -->
  <!-- ail sdd.decided-by: cyber-agentkit#689 {Q8, P3} -->
- **R32** (approved) A section's id lives in one place, its path in the declared folder, with the namespace taken from the manifest's `name`; the section's body carries no id comment; `enhance` writes the id comment when it adds or updates the section in a user's file; and the comment is structure, not wording, so histories written before it was set aside stay valid. (UC*)
  <!-- ail from: cyber-agentkit#689 Q9 -->
  <!-- ail sdd.decided-by: cyber-agentkit#689 Q9 -->
- **R33** (induced) The marker is a versioned front-matter key, `instruction-section: 1`. (UC*)
  <!-- ail sdd.from: R31 -->
- **R34** (induced) A section file's body opens with one heading line, and no later heading outside fenced code is at the same or a higher level than it; deeper subsections are allowed. The body holds no id comment of the section's own, the tagged annotation `<!-- ail id: ... -->` that gives its heading an id; the section's id is the plugin's to give, so it is not in the file. An annotation in the body that gives a paragraph or list item an entry id (instruction-model K12) is allowed, because it is not the section's id. An id comment counts only outside fenced code and inline code spans. (UC*)
  <!-- ail sdd.from: R31, R32; sdd.why: the check rejected any tagged `id` comment, entry ids included, though only the section's own id is the plugin's to give, .agents/spec/instruction-model/README.md K12, .agents/spec/instruction-model/README.md R44 -->
- **R39** (induced) A section's id path is one the retire command accepts: each segment has no whitespace, backslash or colon. The check reports a marked file whose path gives another id with its own reason, told apart from a missing entry, and does not check it as a section, so the check never requires what retire cannot do. (UC*)
  <!-- ail sdd.from: R31, R32, history#R24 -->
- **R42** (approved) A section's file names its destination (K6) in its front matter, as metadata, so editing it is not a wording change (R31); the destination and the plugin's "where it belongs" guidance are one piece of metadata, one key whose value may carry the reason in prose for the owner to be shown. (UC*)
  <!-- ail from: cyber-agentkit#691 {Q16, Q27}, cyber-agentkit#691 Q23 -->
  <!-- ail sdd.decided-by: cyber-agentkit#691 {Q16, Q27}, cyber-agentkit#691 Q23 -->
- **R43** (approved) A plugin's coverage test and staleness guidance for a section ("Covered when", "Stale when") are kept in that section file's front matter, as metadata, so editing them is not a wording change (R31); the skill's agent applies the "Stale when" test to a present section (R57). (UC*)
  <!-- ail from: cyber-agentkit#691 {Q19, Q28} -->
  <!-- ail sdd.decided-by: cyber-agentkit#691 {Q19, Q28} -->

## Open questions

None.

## References

- [prose-update](../prose-update/README.md): `parseHistory`, `retire`, and the classification used here.
- [instruction-model](../instruction-model/README.md): finding a section by id and address.
- Issue [#505](https://github.com/cyber-uni/cyber-agentkit/issues/505) and the Council's words of 2026-12-14.
- Issue [#696](https://github.com/cyber-uni/cyber-agentkit/issues/696) and the [decision Q15 on #656](https://github.com/cyber-uni/cyber-agentkit/issues/656#issuecomment-7729263605): `enhance` offers to opt a file in and tag the plugin sections it recognises.
- buddy-agent-harness `enhance` and `doctor-buddy-agent-harness`: the behavior this generalises.
- Research: skipped, the Council decided the design in the #505 session and [prose-update](../../../../../.research/prose-update/conclusion.md) holds the prior art.
