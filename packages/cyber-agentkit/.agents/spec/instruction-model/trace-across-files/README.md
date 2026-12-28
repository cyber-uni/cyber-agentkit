---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.instruction-model: ../README.md
  ail.imports.trace: ../trace/README.md
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-trace-across-files — a tool lists every `depends` edge, in named files, that names a declared id

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Same-file trace is [trace](../trace/README.md). Mentions are covered by [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool asks where a declared id sits and which `depends` edges, in that file and in other named files, name that declaration, so a later rename or delete can find those places without searching the raw text of every file.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

Today a tool that needs every use of an id across files searches each file as text. The same characters in prose or in a fenced code block look like a use, and a `depends` edge written as `path#id` is easy to miss. Same-file trace already lists the edges of one file; this slice adds the edges of the other files the caller names.

## Key terms

- **K1** (derived) **across-files trace**: the same-file trace of an address, plus every `depends` edge, mention, and cited use of each named other file whose path and address name that same declaration, and the uses there that go through its id. What a named override ([statement-override](../../reference/statement-override/spec.md) K51) says of that declaration counts too, as [Overrides](#overrides) says.
  <!-- ail from: cyber-agentkit#942, cyber-agentkit#750 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K9, K12, K13, and [trace](../trace/README.md) K1.
  <!-- ail sdd.from: instruction-model#K4, instruction-model#K9, instruction-model#K12, instruction-model#K13, trace#K1 -->

## Non-goals

- **N1** (directed) Mentions. A mention counts as a use in the trace. The [mentions](../mentions/README.md) spec states the rule.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **N2** (directed) Rename, delete, and re-render across files. This trace only reads; [rename-across-files](../rename-across-files/README.md), [delete-across-files](../delete-across-files/README.md), [move-across-files](../move-across-files/README.md), [split-across-files](../split-across-files/README.md), and [merge-across-files](../merge-across-files/README.md) act on the edges in other files.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->
- **N3** (induced) Walking a directory for files the caller did not name. The caller names the files to search.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N4** (induced) A `depends` edge that names a file as a whole, with no address. That edge depends on the file, not on one section or entry.
  <!-- ail sdd.from: agent-instruction-language -->
- **N5** (derived) A `ref:` edge or a URL. Those name a reference or a remote target, not a file path this slice searches. In an override of the traced file, one that names that file is not left out ([Overrides](#overrides)).
  <!-- ail from: agent-instruction-language, cyber-agentkit#942 -->
  <!-- ail sdd.from: agent-instruction-language, cyber-agentkit#942 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that reads opted-in instruction files | Find the declaration an address names, with its source range |
| A1 | A1 | List every `depends` edge, in the traced file and in each named other file, that names that declaration |
| A2 | A2 instruction file author (never invokes) | Have a later rename or delete start from those places, not from a text search across files |

## Use cases

### **UC1** (directed) — A tool traces a declared id across named files (A1)
<!-- ail -->

- **Trigger:** a tool asks for the trace of an address in an opted-in file, and names other files to search.
- **Entry points:** library call, primary; command `instruction trace`.
- **Inputs:** the file text, its path, an address, and the text and path of each other file to search; and each cited key the caller names.
- **Success:** the trace names the declaration, its source range, every same-file `depends` edge whose address names that declaration, and every `depends` edge of a named other file whose path and address name that declaration. It also names each mention and each cited use of the declaration, each place where a named override replaces or removes it, and each use that goes through its id.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in yields no trace.
    <!-- ail -->
  - **UC1.2** (directed) An address that names no declaration is not found.
    <!-- ail -->
  - **UC1.3** (assumed) An address that names more than one declaration is ambiguous, with each full id path.
    <!-- ail -->
  - **UC1.4** (assumed) No other file is named: the trace is the same-file trace.
    <!-- ail -->

### **UC2** (assumed) — Text that only looks like an id is not a use (A2)
<!-- ail -->

- **Trigger:** a named other file holds the same characters as the id in prose or inside a fenced code block, and no `depends` edge of that file names that id.
- **Entry points:** library call, primary; command `instruction trace`.
- **Inputs:** the same files and address as UC1.
- **Success:** the trace lists no dependent for that look-alike text.
- **Extensions:** none, this slice counts only declarations, `depends` edges, mentions, and cited uses, and what a named override says of the declaration ([Overrides](#overrides)).

## Criteria

**Trace** (UC1)

- **R1** (directed) An opted-in file yields a trace for an address that names one section or entry. The trace holds that declaration's kind, id, id path, and source range. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R2** (directed) The trace lists every `depends` edge of the same file whose address names that declaration, each with the edge's target as written and its line. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R3** (directed) A file that does not opt in yields no trace. (UC1.1)
  <!-- ail sdd.from: instruction-model#R1 -->
- **R4** (directed) An address that names no section or entry is not found. (UC1.2)
  <!-- ail sdd.from: instruction-model#R48 -->
- **R5** (induced) An address that names more than one section or entry is ambiguous, and the trace holds each match's full id path. (UC1.3)
  <!-- ail sdd.from: instruction-model -->
- **R6** (directed) The trace lists every `depends` edge of each named other opted-in file whose path names the traced file and whose address names that declaration, each with the other file's path, the edge's target as written, and its line. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R7** (induced) With no other file named, the trace lists only the same-file dependents. (UC1.4)
  <!-- ail sdd.from: trace#R2 -->
- **R8** (induced) A named other file that does not opt in adds no dependent. (UC1)
  <!-- ail sdd.from: instruction-model#R1 -->
- **R9** (approved) A `depends` edge that names the traced file as a whole, with no address, is not a dependent of a section or an entry. (UC1)
  <!-- ail from: Council 2026-12-22 -->
  <!-- ail sdd.from: agent-instruction-language; sdd.decided-by: Council 2026-12-22 -->

**Look-alikes** (UC2)

- **R10** (induced) Characters that match the id in prose or inside a fenced code block of a named other file are not dependents. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

**Adapters** (UC1)

- **R11** (approved) The command `instruction trace` with no other file named answers as the same-file trace does. With other files named, it lists each cross-file dependent with that file's path. The caller names each file to search; neither the library nor the command walks a directory. (UC1, UC1.4)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#750 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->

### Cited uses

- **R12** (approved) The trace lists each cited use of the declaration ([trace](../trace/README.md) K3) in the traced file and in each named other opted-in file, with the file's path and the key it was found in. Files are named by the caller and never searched for. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R13** (approved) An edge, a mention, or a cited use of a named other file that goes through the traced id is listed too, marked as going through it, as [trace](../trace/README.md) says. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R14** (approved) The command `instruction trace` takes each cited key the caller names, and reads those keys in the traced file and in each named other file. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->

### Overrides

- **R15** (assumed) Among the files the caller names, an opted-in one is an override of the traced file when [statement-override](../../reference/statement-override/spec.md) K51 says so. When the named files do not show which of two applies above the other, the file counts as no override, and the answer says that it could not tell. (UC1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R16** (decided) The trace lists where an override replaces, removes, or cites the declaration. (UC1)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R17** (assumed) Each such place is listed with its file and line as a replacement, a removal, or a citation. A statement of the override that stands in for the declaration, or a section that matches it (statement-override R246, R254), is a replacement; the key `remove` ([statement-override](../../reference/statement-override/spec.md) K53) naming it is a removal; and a mention, an edge, a cited item, or an item of the laid-over list, whatever call it stands in, that names it or goes through its id is a citation. (UC1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R18** (assumed) In an override, a plain citation, a mention or a `depends` that writes `#` and an address with no file, short key, or `ref:`, is a citation of the declaration of the traced file when the override's own text declares no one thing at that address. [statement-override](../../reference/statement-override/spec.md) R264 has a load read it so. When the override declares it, it is a citation of the override's own and not listed. So `instruction trace` lists it, `instruction delete` is refused while it stands, and a rename, move, split, or merge rewrites it. (UC1)
  <!-- ail sdd.from: cyber-agentkit#942 -->

## Open questions

- Q5: Is an override found only among the named files, does the answer say when it cannot tell, and is each use listed by its kind (R15, R17)? It is assumed.
- Q6: Is a plain citation of what the override does not declare one of the traced file (R18)? It is assumed. One case is not told apart: a second named override below the citing one that adds a statement of its own under the same id, which a load reads in place of the traced one, is still changed as the traced one.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [trace](../trace/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
