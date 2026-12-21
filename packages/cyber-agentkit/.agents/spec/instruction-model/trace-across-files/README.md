---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
---

# instruction-trace-across-files — a tool lists every `depends` edge, in named files, that names a declared id

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Same-file trace is [trace](../trace/README.md). Mentions wait on [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool asks where a declared id sits and which `depends` edges, in that file and in other named files, name that declaration, so a later rename or delete can find those places without searching the raw text of every file.
  <!-- ail sdd.from: #750 -->

Today a tool that needs every use of an id across files searches each file as text. The same characters in prose or in a fenced code block look like a use, and a `depends` edge written as `path#id` is easy to miss. Same-file trace already lists the edges of one file; this slice adds the edges of the other files the caller names.

## Non-goals

- **N1** (directed) Mentions. A mention is a use of an id that is not a `depends` edge; its surface form is still open ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.from: #739, #750 -->
- **N2** (directed) Rename, delete, and re-render across files. Those operations need this trace first.
  <!-- ail sdd.from: #750 -->
- **N3** (induced) Walking a directory for files the caller did not name. The caller names the files to search.
  <!-- ail sdd.from: #750 open question on operations across files -->
- **N4** (induced) A `depends` edge that names a file as a whole, with no address. That edge depends on the file, not on one section or entry.
  <!-- ail sdd.from: agent instruction language target grammar -->
- **N5** (induced) A `ref:` edge or a URL. Those name a reference or a remote target, not a file path this slice searches.
  <!-- ail sdd.from: agent instruction language D8 -->

## Key terms

- **K1** (induced) **across-files trace**: the same-file trace of an address, plus every `depends` edge of each named other file whose path and address name that same declaration.
  <!-- ail sdd.from: #750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K9, K12, K13, and [trace](../trace/README.md) K1.

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1.1 | A1 tool that reads opted-in instruction files | Find the declaration an address names, with its source range |
| A1.2 | A1 | List every `depends` edge, in the traced file and in each named other file, that names that declaration |
| A2 | A2 instruction file author (never invokes) | Have a later rename or delete start from those places, not from a text search across files |

## Use cases

### **UC1** (directed) — A tool traces a declared id across named files (A1.1, A1.2)

- **Trigger:** a tool asks for the trace of an address in an opted-in file, and names other files to search.
- **Entry points:** library call, primary; command `instruction trace`.
- **Inputs:** the file text, its path, an address, and the text and path of each other file to search.
- **Success:** the trace names the declaration, its source range, every same-file `depends` edge whose address names that declaration, and every `depends` edge of a named other file whose path and address name that declaration.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in yields no trace.
  - **UC1.2** (directed) An address that names no declaration is not found.
  - **UC1.3** (induced) An address that names more than one declaration is ambiguous, with each full id path.
  - **UC1.4** (induced) No other file is named: the trace is the same-file trace.

### **UC2** (induced) — Text that only looks like an id is not a use (A2)

- **Trigger:** a named other file holds the same characters as the id in prose or inside a fenced code block, and no `depends` edge of that file names that id.
- **Entry points:** library call, primary; command `instruction trace`.
- **Inputs:** the same files and address as UC1.
- **Success:** the trace lists no dependent for that look-alike text.
- **Extensions:** none, this slice counts only declarations and `depends` edges.

## Criteria

**Trace** (UC1)

- **R1** (directed) An opted-in file yields a trace for an address that names one section or entry. The trace holds that declaration's kind, id, id path, and source range. (UC1)
  <!-- ail sdd.from: #750 -->
- **R2** (directed) The trace lists every `depends` edge of the same file whose address names that declaration, each with the edge's target as written and its line. (UC1)
  <!-- ail sdd.from: #750 -->
- **R3** (directed) A file that does not opt in yields no trace. (UC1.1)
  <!-- ail sdd.from: instruction-model R1 -->
- **R4** (directed) An address that names no section or entry is not found. (UC1.2)
  <!-- ail sdd.from: instruction-model R48 -->
- **R5** (induced) An address that names more than one section or entry is ambiguous, and the trace holds each match's full id path. (UC1.3)
  <!-- ail sdd.from: instruction-model address matching -->
- **R6** (directed) The trace lists every `depends` edge of each named other opted-in file whose path names the traced file and whose address names that declaration, each with the other file's path, the edge's target as written, and its line. (UC1)
  <!-- ail sdd.from: #750 -->
- **R7** (induced) With no other file named, the trace lists only the same-file dependents. (UC1.4)
  <!-- ail sdd.from: instruction-trace R2 -->
- **R8** (induced) A named other file that does not opt in adds no dependent. (UC1)
  <!-- ail sdd.from: instruction-model R1 -->
- **R9** (induced) A `depends` edge that names the traced file as a whole, with no address, is not a dependent of a section or an entry. (UC1)
  <!-- ail sdd.from: agent instruction language target grammar -->

**Look-alikes** (UC2)

- **R10** (induced) Characters that match the id in prose or inside a fenced code block of a named other file are not dependents. (UC2)
  <!-- ail sdd.from: #750 -->

**Adapters** (UC1)

- **R11** (induced) The command `instruction trace` with no other file named answers as the same-file trace does. With other files named, it lists each cross-file dependent with that file's path. (UC1, UC1.4)
  <!-- ail sdd.from: #750 -->

## Open questions

- **Q1** (directed, #750) How the caller names the other files to search. Recommendation: the caller names each file; the library and the command do not walk a directory.
- **Q2** (directed, #750) Whether a `depends` edge that names a file as a whole is a dependent of every id in that file. Recommendation: it is not; it depends on the file, not on one section or entry.
- **Q3** (directed, #739) When a mention counts as a use in the trace. Recommendation: add mention dependents when the mentions spec settles its surface form.
- **Q4** (directed, #750) How a later rename or delete updates the cross-file edges this trace lists. Recommendation: a later slice; this one only reads.

This spec is not ready until Q1 to Q4 are answered.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [trace](../trace/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
