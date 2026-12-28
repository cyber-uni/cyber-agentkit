# Changes

The record of the statements of `README.md`.

## N1

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from Council 2026-12-22; added sdd.decided-by Council 2026-12-22.

## N2

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from Council 2026-12-22; added sdd.decided-by Council 2026-12-22.

## R9

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from Council 2026-12-22; added sdd.decided-by Council 2026-12-22.

For cyber-agentkit#744: cited until 2026-12-23 as `agent instruction language target grammar`.

## R11

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from Council 2026-12-22; added sdd.decided-by Council 2026-12-22.

## N3

For cyber-agentkit#744: cited until 2026-12-23 as `#750 open question on operations across files`.

## N4

For cyber-agentkit#744: cited until 2026-12-23 as `agent instruction language target grammar`.

## N5

For cyber-agentkit#744: cited until 2026-12-23 as `agent instruction language D8`.

cyber-agentkit#942 (statement-override): an override names the file below it by `ref:`, never by path.

## R5

For cyber-agentkit#744: cited until 2026-12-23 as `instruction-model address matching`.

## UC1.3

For cyber-agentkit#744: was `induced` with no source named; now `assumed`.

## UC1.4

For cyber-agentkit#744: was `induced` with no source named; now `assumed`.

## UC2

For cyber-agentkit#744: was `induced` with no source named; now `assumed`.

Council 2026-12-24, PR cyber-uni/cyber-agentkit#865: "q3 yes. q4 yes." Q4 asked whether the Inputs, Success and Extensions lines of these use cases may be changed to name the cited keys the caller gives, and the mentions and cited items these commands list or rewrite. The lines were edited by hand, as `update` refuses them.

cyber-agentkit#942: the extensions line now names what an override says too.

## G1

Recorded from the text as it stood when the spec was brought to the SDD 0.6.0 layout.

## K1

Recorded from the text as it stood when the spec was brought to the SDD 0.6.0 layout.

Council 2026-12-24, issue cyber-uni/cyber-agentkit#750, comment 8043860797, changed what a trace lists. K1 now names mentions (mentions R6), cited uses, and uses that go through the id. Stays induced. Updated through the command: text.

cyber-agentkit#942 (statement-override): an override in a named file is a new kind of use, beside an edge, a mention, and a cited use.

## K2

Recorded from the text as it stood when the spec was brought to the SDD 0.6.0 layout.

## UC1.1

Recorded from the text as it stood when the spec was brought to the SDD 0.6.0 layout.

## UC1.2

Recorded from the text as it stood when the spec was brought to the SDD 0.6.0 layout.

## R1

Recorded from the text as it stood when the spec was brought to the SDD 0.6.0 layout.

## R2

Recorded from the text as it stood when the spec was brought to the SDD 0.6.0 layout.

## R3

Recorded from the text as it stood when the spec was brought to the SDD 0.6.0 layout.

## R4

Recorded from the text as it stood when the spec was brought to the SDD 0.6.0 layout.

## R6

Recorded from the text as it stood when the spec was brought to the SDD 0.6.0 layout.

## R7

Recorded from the text as it stood when the spec was brought to the SDD 0.6.0 layout.

## R8

Recorded from the text as it stood when the spec was brought to the SDD 0.6.0 layout.

## R10

Recorded from the text as it stood when the spec was brought to the SDD 0.6.0 layout.

## UC1

Recorded from the text as it stood when the spec was brought to the SDD 0.6.0 layout.

Council 2026-12-24, PR cyber-uni/cyber-agentkit#865: "q3 yes. q4 yes." Q4 asked whether the Inputs, Success and Extensions lines of these use cases may be changed to name the cited keys the caller gives, and the mentions and cited items these commands list or rewrite. The lines were edited by hand, as `update` refuses them.

cyber-agentkit#942: the outcome now names the overrides in the named files, as Overrides says. The state stays, as for the earlier change of these lines on cyber-agentkit#865.

## R12

Council 2026-12-24, issue cyber-uni/cyber-agentkit#750, comment 8043860797: "The commands follow IDs in AIL's own `from` key, and in any other key the caller names with a new, repeatable `--cites <key>` option, such as `--cites sdd.from`. Today a rename leaves `sdd.from: #R4` stale, and the check still passes. It applies to trace, rename, delete, move, split, and merge. Only an item that resolves to an ID in the changed file counts, and these uses never become dependencies."

Settled by the Council, as relayed on 2026-12-24 by the session coordinating cyber-agentkit#750; these words are not in the text of comment 8043860797: files are named with `--also`, never searched for; each result names the key a use was found in.

## R13

Council 2026-12-24, issue cyber-uni/cyber-agentkit#750, comment 8043860797: "make `trace` also list the uses that go through an ID, marked as such: `delete` counts them and `trace` does not."

## R14

Council 2026-12-24, issue cyber-uni/cyber-agentkit#750, comment 8043860797: "The commands follow IDs in AIL's own `from` key, and in any other key the caller names with a new, repeatable `--cites <key>` option, such as `--cites sdd.from`. Today a rename leaves `sdd.from: #R4` stale, and the check still passes. It applies to trace, rename, delete, move, split, and merge. Only an item that resolves to an ID in the changed file counts, and these uses never become dependencies."

## R15

cyber-agentkit#942, the agent's reading, not the Council's words. Options: find overrides by searching the plugins and tiers, by a path in the list, or among the named files only. Among the named files: the Council says most cases will be no-ops because the author's file is in another plugin, and these commands never search for files.

Ready round 1, commit c66ee07e6: C7, C5: K51 is the one definition, this is the one rule for the named files, and the undecided case has an answer.

## R16

cyber-agentkit#942, the design comment, "Left for the build": "`instruction rename`, `delete`, and `trace` do not yet see where an override replaces, removes, or cites a statement." Ready round 1, commit c66ee07e6: Oracle: "in a named file" was not in the quoted words; R15 says it.

## R17

cyber-agentkit#942, the agent's reading, not the Council's words. Options: count it as a cited use, or as a kind of its own. Its own: a cited key is one the caller names, and this one needs no naming. The approved rules on cited keys stay as they are.

Ready round 1, commit c66ee07e6: C6, C5: what an override of a section is, items of the list, citations through the id, and what the listing tells apart. The one rule for the other across-files specs too.

Ready round 1, commit c66ee07e6: the same ID in another section is no replacement.

Ready round 2, commit 6ab3a0bf: C5: remove is also a function of the list and a merge marker.

## R18

[cyber-agentkit#955](https://github.com/cyber-uni/cyber-agentkit/pull/955) listed it as a known limit: `[base#R2]` followed a rename and `[#R2]` did not, with no word about it, while `reference load` reads both as the plugin's statement. Options: warn, or count it as a use. A use: every command over the override then answers it the same way. A second override below that adds the same id is a rare case, recorded as a question and not handled.
