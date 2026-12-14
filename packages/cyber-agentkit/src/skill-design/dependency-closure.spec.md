---
implements:
  - ../../.agents/spec/skill-design/test/README.md
tests:
  - dependency-closure.test.ts
---

# Dependency closure: what the edges of an opted-in skill reach

## Intent

Walks the edges of an opted-in skill from a scope's seeds, across files, and answers the sections and whole files the
scope reads, the edges that did not resolve, and the parts of a file read only in part. It reads the skill's files
through the instruction model and leaves hashing and the report to its callers. It never changes a file.

- E1 (induced, skill-design#R227): an edge to `#id` or `path#id` reaches that section and its whole subtree, a
  subsection with an id of its own included, as a slice named `<path>#<id>`; an edge to a file reaches the whole file.
- E2 (induced, skill-design#R227): a reached file that did not opt in counts whole, and so does a file whose section an
  edge names when it does not declare it; an edge to a file that is not there is an input of its own, and each edge
  that did not resolve is reported as a line naming the file, the line, and the edge, as is an edge that leaves the skill folder, one that is not a valid target, and one to a folder; an edge to a built script is no input and no report.
- E3 (induced, skill-design#R227): the walk ends when nothing new is reached, so edges that lead back to a section or
  file already reached add nothing.
- E4 (induced, skill-design#R225): the links and named references of the text reached are followed as whole files, and
  every opted-in file read whole has its edges followed in turn.
- E5 (induced, skill-design#R229): a file reached in part is returned with the ranges read, and the text outside them
  is available as one string.
