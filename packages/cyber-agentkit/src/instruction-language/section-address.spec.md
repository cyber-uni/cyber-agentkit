---
implements:
  - ../../.agents/spec/instruction-model/README.md
tests:
  - section-address.test.ts
---

# Section address: which section an address names

## Intent

Decides which section of a file an address names, for every piece that looks a section up: the edge resolver, the
finder, and the dependency closure of a skill. It is pure and knows only the sections' id paths, so each piece gives the
same answer for the same address.

- E1 (induced, .agents/spec/instruction-model/README.md R22, .agents/spec/instruction-model/README.md K9): an address matches a section whose id path equals it or ends with it at a
  `/` boundary; one match is `found` with its index, and no match is `none`.
- E2 (induced, .agents/spec/instruction-model/README.md R23, .agents/spec/instruction-model/README.md R24, .agents/spec/instruction-model/README.md K9): an address that matches more than one section is `ambiguous`, with the
  full id path of each match in file order.
- E3 (induced, .agents/spec/instruction-model/README.md R5, .agents/spec/instruction-model/README.md R19): a section with no id never matches, and sections that share one id path are
  one section, the first. A parsed file has no such pair: its second declaration under one parent is not taken.
- E4 (induced, .agents/spec/instruction-model/README.md R14, .agents/spec/instruction-model/README.md R22): an address is names joined by `/`; an empty or invalid segment is not an
  address.
- E5 (induced, .agents/spec/instruction-model/README.md R28, .agents/spec/instruction-model/README.md K9, .agents/spec/instruction-model/README.md K10): an address may leave out the namespace on the first id of a path: it
  matches a section whose id path, without that namespace, equals it or ends with it at a `/` boundary; exactly one
  match is `found`, more than one is `ambiguous` with the full id path of each match, namespace included. An address
  that carries the namespace matches only the section with that namespace.
- E6 (induced, .agents/spec/instruction-model/README.md R28, .agents/spec/instruction-model/README.md K9, .agents/spec/instruction-model/README.md K10): an address is names joined by `/`, and its first name may carry a
  namespace as `<plugin>:<name>`; a namespace on any other name is not an address.
- E7 (induced, .agents/spec/instruction-model/README.md R28, .agents/spec/instruction-model/README.md K9, .agents/spec/instruction-model/README.md R24): an address that equals one section's full id path names that section
  when every other match differs from it only by namespace, so `delegation` names the owner's `delegation` and not
  `plugin:delegation`; the exact match is `found`. When any other match differs by more than the namespace, such as a
  nested `a/b` beside a top-level `b`, the address stays `ambiguous` with each full id path.
- E8 (induced, .agents/spec/instruction-model/README.md R28, .agents/spec/instruction-model/README.md K10): whether some of the full id paths differ only by the namespace of their
  first id is answered apart, so each message that lists the paths of an ambiguous address can tell the author to add the
  namespace, and says it only then.
- E9 (induced, .agents/spec/instruction-model/README.md R27, .agents/spec/instruction-model/README.md R28, .agents/spec/instruction-model/README.md K10): the namespace of an address is a plugin's name: ASCII letters, digits,
  `_`, and `-`, and `.` between non-empty parts, so `my_plugin:a`, `acme.tools:a`, and `2fa:a` are addresses and `.a:b`,
  `a..b:c`, `a.:b`, and `a b:c` are not (E-CODEX-P8). Such a namespace matches as any other does.
- E10 (induced, .agents/spec/instruction-model/README.md K13, .agents/spec/instruction-model/README.md R56, instruction-heading-labels#R1): any id of an address may hold `.`: the last as an
  entry's id (`a/UC7.1`, `UC7.1`), an earlier one as the bold label of a heading (`UC3.2/R1`); items that are sections and
  entries together match by id path as sections alone do.
- E11 (induced, .agents/spec/instruction-model/README.md R57, .agents/spec/instruction-model/README.md UC9.7): one matcher answers what an address names among a model's sections and
  entries together: a section or an entry by its index, none, or ambiguous with each full address. The resolver (an edge)
  and the lookup (`findInstructionSection`) both use it, so an address ambiguous for one is ambiguous for the other.
