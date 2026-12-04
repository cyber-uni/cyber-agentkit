# Amend an instruction file

Offer the user each section a plugin contributes to their `AGENTS.md`, one at a time, and write only what they
approve. Any plugin contributes sections as implementations of the `instruction.section` interface.

## 1. Find the sections

Load the implementations of the `instruction.section` interface with the `reference` skill of `cyber-agentkit`. With
`amend <key>`, take only `instruction.section.<key>`. With none found, say so and stop: nothing is installed that
offers a section. Load each one; its `heading` and `file` (default `AGENTS.md`) say where it goes, its `Wording` what
to write, its `History` what it retired.

## 2. Settle each section's state

Read the target file, at the repository root. When it does not exist, every section is `missing`. For each section,
find the heading it names, matched by text or anchor, up to the next heading at its level or above.

- No such heading: `missing`.
- Found: run `prose-update classify` as the `prose-update` skill of `cyber-agentkit` says, with the `Wording` as
  offered, the found section as found, and the `History` as historic. `up-to-date` and `owners` are `present`: offer
  nothing. `update`, `conflict`, and `undetermined` are `outdated`: the skill's recommendation is the proposal.

Report the states as a table before offering anything. Nothing is offered for a `present` section.

## 3. Offer one at a time

For each `missing` or `outdated` section, in the order found:

1. Show the file, the heading, and the exact text that would be written: the whole section for `missing`, the
   recommended text with each change marked for `outdated`. Name the plugin that contributes it.
2. Ask the user to approve, skip, or edit it. Wait for the answer before showing the next section.
3. On approval, write exactly the text shown: a `missing` section after the file's last section, an `outdated`
   one in place of the found section. Change nothing else in the file, and keep every sentence the owner wrote.
4. A skipped section is not written, and not offered again in this run.

With no user to answer, write nothing: report each state and each proposal.

## 4. Report

List each section as `written`, `skipped`, `present`, or `proposed` (no user present), and the file it touched. Leave
committing the file to the user.
