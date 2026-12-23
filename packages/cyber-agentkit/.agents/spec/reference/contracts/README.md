---
spec-type: behavioral
---

# reference/contracts — two parties share one exact text, and a version names it

Part of [reference](../README.md). Its What, key terms, actors, adapters, names, and output contract apply here;
IDs are shared across the parent and its children. The work is issue #474; the first contract is
`delegation.contract` (#447).

A skill that hands work to another agent writes a brief, and judges the report that comes back. Both sides have to
follow the same rules, and the agent doing the work may run where this package is not installed, so the rules travel
inside the brief, word for word. The report quotes the version it answered to, and the delegator rejects one that
does not. That only works when a version names one text: if the text changes and the version does not, or a repository
customizes the text and keeps the version, a quoted version no longer says which rules were followed. An interface
cannot carry this, since its version names a shape that many texts fill. This capability makes a **contract** its own
kind of reference: its version lives in its frontmatter, a command prints the part a brief quotes, `check` keeps one
version to one text, and a function and a command check a report's opening lines.

**Non-goals (this child):**

- N24 (approved, the Council 2026-12-23, cyber-agentkit#744 Q6 O10: "for the 39 non-goals, review them and mark as approved if they are still valid") Checking what a report says beyond its opening lines. Judging the work stays with the delegator.
- N25 (approved, the Council 2026-12-23, cyber-agentkit#744 Q6 O10: "for the 39 non-goals, review them and mark as approved if they are still valid") Comparing a contract with a published copy. The version guard compares with a git ref the caller names.

**Key terms:** K45 is in the parent's [list](../README.md).

## Use Cases

### UC34 — Declare a contract (A6.9)

- **Trigger:** a plugin author ships rules two parties share, such as a delegator and a delegatee.
- **Entry points:** Code: a `<id>.contract` reference with a `contract:` block; `reference check`.
- **Inputs:** the id, the version, the parties, and a top-level section per party.
- **Outcome:** `check` passes the contract when its block is well formed, its name is `<id>.contract`, each party is a
  top-level section in the listed order, and its body carries no version line of its own.
- **Extensions:**
  - UC34.1 (assumed) The block is malformed, or the name does not match its id: `check` fails it.
  - UC34.2 (assumed) A party has no section, or the parties are out of order: `check` fails it.
  - UC34.3 (assumed) The body still carries a version line: `check` fails it; the version lives in the block.

### UC35 — Quote a contract in a brief (A1.4)

- **Trigger:** a skill delegates work and writes the brief.
- **Entry points:** Skill: the `reference` skill's Inspect mode. Code: `reference excerpt <name> <party>`.
- **Inputs:** the contract's name and the party whose section the brief carries.
- **Outcome:** the version line built from the block, then that party's section word for word, ready to put into the
  brief. Every skill quotes a contract the same way.
- **Extensions:**
  - UC35.1 (assumed) The name is not a contract, or the party is not one it lists: the command refuses with a code.

### UC36 — Keep one version to one text (A6.9, A5.1)

- **Trigger:** an author edits a contract, or a customizer changes what it composes to.
- **Entry points:** Code: `reference check`, `reference check --since <ref>`.
- **Inputs:** the contract as composed, and for the guard a git ref.
- **Outcome:** a customization that changes the text carries its own id or version, and an edited contract file
  carries a higher version than at the ref. Either one that does not fails `check`.
- **Extensions:**
  - UC36.1 (assumed) The contract did not exist at the ref: it passes.
  - UC36.2 (assumed) The change is to frontmatter or trailing whitespace only: it is not a change to the text.

### UC37 — Check a report (A1.4)

- **Trigger:** a delegator receives a report and must decide whether to use it.
- **Entry points:** Skill: the `reference` skill's Inspect mode. Code: `reference check-report <name> <file>`;
  `checkContractReport`.
- **Inputs:** the contract and the report.
- **Outcome:** the report passes when it opens with the exact version line, a `Model:` line, and `Status: done` or
  `Status: blocked`, in that order; otherwise the answer names the first wrong line. A failed report is an answer, not
  an error.

## Criteria

Edge IDs are in [graph.md](./graph.md).

- R156 (induced, UC34, UC34.1, E87): A reference whose `contract:` is a mapping, or that is named `<id>.contract`, is checked as
  a contract; a malformed block, or a name that is not `<id>.contract`, fails `check`.
- R157 (induced, UC34.2, E87): A contract fails `check` when a listed party has no top-level section, or the parties are out of
  the listed order.
- R158 (induced, UC34.3, E87): A contract whose body carries a `Version:` line outside a code fence fails `check`.
- R159 (induced, UC35, E88): `excerpt` prints `Version: <id>-contract <version>`, a blank line, then the party's top-level
  section, heading included, exactly as the composed document holds it.
- R160 (induced, UC35.1, E88): `excerpt` of a name that is not a found contract, or of a party the contract does not list,
  exits 1 with a code and prints nothing else.
- R161 (induced, UC36, E89): A contract whose composed text comes partly from a repo, user, managed, or project contribution,
  and whose id and version equal the shipped copy's, fails `check`.
- R162 (induced, UC36, UC36.1, UC36.2, E90): With `--since <ref>`, a contract file in the repository whose body differs from its
  copy at the ref while its version is not higher fails `check`; a file absent at the ref passes, and frontmatter and
  trailing whitespace are not compared.
- R163 (induced, UC37, E91): `check-report` passes a report that opens, after blank lines, with the exact version line, then a
  `Model:` line, then `Status: done` or `Status: blocked`; otherwise it gives the first wrong line, exit 0.

## Open questions

None.

## References

- Issue #474 (this kind), #447 and #448 (`delegation.contract`), #452 (shape checks for any reference).
- Interfaces, for the contrast: [interfaces](../interfaces/README.md).
