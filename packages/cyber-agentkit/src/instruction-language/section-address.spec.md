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

- E1 (induced, instruction-model#R22, K9): an address matches a section whose id path equals it or ends with it at a
  `/` boundary; one match is `found` with its index, and no match is `none`.
- E2 (induced, instruction-model#R23, R24, K9): an address that matches more than one section is `ambiguous`, with the
  full id path of each match in file order.
- E3 (induced, instruction-model#R5, R19): a section with no id never matches, and sections that share one id path are
  one section, the first. A parsed file has no such pair: its second declaration under one parent is not taken.
- E4 (induced, instruction-model#R14, R22): an address is names joined by `/`; an empty or invalid segment is not an
  address.
