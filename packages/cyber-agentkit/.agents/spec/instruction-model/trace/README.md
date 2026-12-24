---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.instruction-model: ../README.md
  ail.imports.syntax-tree: ../syntax-tree/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-trace — a tool lists where a declared id is declared and which `depends` edges name it

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). The tree this walks is [syntax-tree](../syntax-tree/README.md). Mentions are covered by [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool asks where a declared id sits in an opted-in file and which `depends` edges in that file name it, so a later rename or delete can find those places without searching the raw text.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

Today a tool that needs every use of an id searches the file as text. The same characters in prose or in a fenced code block look like a use, and a real `depends` edge is easy to miss. The syntax tree already holds the declarations and the edges; this slice reads them.

## Key terms

- **K1** (induced) **trace**: the declaration an address names in one opted-in file, every `depends` edge of that file whose address names the same declaration, the mentions of it, its cited uses (K3), and the uses that go through its id.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K9, K12, K13, and the syntax tree in [syntax-tree](../syntax-tree/README.md).
  <!-- ail sdd.from: instruction-model#K4, instruction-model#K9, instruction-model#K12, instruction-model#K13, syntax-tree -->
- **K3** (approved) **cited key**: a key whose items the commands follow to the ids they name: AIL's own `from`, and each other key the caller names, with the repeatable option `--cites <key>`, such as `--cites sdd.from`.
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->

## Non-goals

- **N1** (directed) Mentions. A mention counts as a use in the trace. The [mentions](../mentions/README.md) spec states the rule.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **N2** (directed) Rename, delete, and re-render. Those operations of [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) need this trace first.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N3** (induced) An edge into another file. This slice traces one opted-in file; [trace-across-files](../trace-across-files/README.md) lists the edges of named files.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->
- **N4** (induced) A CLI command. This slice is the library read.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1.1 | A1 tool that reads an opted-in instruction file | Find the declaration an address names, with its source range |
| A1.2 | A1 | List every `depends` edge of that file that names the same declaration |
| A2 | A2 instruction file author (never invokes) | Have a later rename or delete start from those places, not from a text search |

## Use cases

### **UC1** (directed) — A tool traces a declared id in one file (A1.1, A1.2)
<!-- ail -->

- **Trigger:** a tool asks for the trace of an address in an opted-in file.
- **Entry points:** library call, primary.
- **Inputs:** the file text, its path, and an address (an id, an id path, or its trailing part); and each cited key the caller names.
- **Success:** the trace names the declaration, its source range, and every same-file `depends` edge whose address names that declaration. It also names each mention and each cited use of the declaration, and each use that goes through its id.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in yields no trace.
    <!-- ail -->
  - **UC1.2** (directed) An address that names no declaration is not found.
    <!-- ail -->
  - **UC1.3** (assumed) An address that names more than one declaration is ambiguous, with each full id path.
    <!-- ail -->

### **UC2** (assumed) — Text that only looks like an id is not a use (A2)
<!-- ail -->

- **Trigger:** the file holds the same characters as the id in prose or inside a fenced code block, and no `depends` edge names that id.
- **Entry points:** library call, primary.
- **Inputs:** the same file and address as UC1.
- **Success:** the trace lists no dependent for that look-alike text.
- **Extensions:** none, this slice counts only declarations, `depends` edges, mentions, and cited uses.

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

**Look-alikes** (UC2)

- **R6** (induced) Characters that match the id in prose or inside a fenced code block are not dependents. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
**Cited uses** (UC1)

- **R7** (approved) Only `from` and the keys the caller names are cited keys (K3). No other key is guessed. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R8** (approved) Only an item of a cited key that resolves to a declared id in the traced or changed file is a cited use. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R9** (approved) A cited use is never a dependency: it adds no edge, and nothing to an eval case's staleness or input hash. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R10** (approved) A trace lists each cited use of the declaration, told apart from an edge and a mention, with the key it was found in. Every result or refusal that reports a cited use names that key. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R11** (approved) A trace also lists each edge, mention, and cited use that goes through the traced declaration's id, marked as going through it. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R13** (assumed) A use goes through the traced id when its address reaches another declaration by way of that id without naming the traced declaration itself, such as `#a/b` when tracing `a`. (UC1)
  <!-- ail -->
- **R14** (assumed) An item of a cited key is read as a `depends` target is: `#R4`, `path#R4`, `shortkey#R4`, a group `#{R1, R2}`, or a range of ids. Every item read in none of these ways, and not as a bare id, is left alone. (UC1)
  <!-- ail -->
- **R15** (assumed) `from` and the named keys are read from each annotation comment the model places, on the file, a section, or an entry. A comment the model does not place is not read. (UC1)
  <!-- ail -->
- **R16** (assumed) An item the language already reads as an edge or a declared id is not counted again as a cited use, so naming `depends` adds nothing. (UC1)
  <!-- ail -->
- **R17** (assumed) An item with no `#` that is a bare Identifier, such as `R4` or `UC1.2`, and is not a declared short key, names that id in the file that holds it. For a cited item this is an exception to [imports](../imports/spec.md) R3, under which a name with a `.` is a path. (UC1)
  <!-- ail -->
- **R18** (induced) In front matter only a key the caller names is read, as `metadata.<key>` with a string or a list. When the caller names `from`, `metadata.from` is read this way too. (UC1)
  <!-- ail sdd.from: src/instruction-language/cited-uses.ts -->

## Open questions

- Q3: K3 names the option `--cites <key>`, though N4 leaves the command out of this spec, and R10 rules on refusals, though this spec only reads. May K3 end at "each other key the caller names", and R10 drop "or refusal"? Recommended: yes; the across-files specs keep the command, and the change specs keep the refusals.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [syntax-tree](../syntax-tree/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
