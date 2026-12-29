---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.instruction-model: ../README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-annotate — a tool sets or removes one key of a declaration's annotation

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750).

## What

- **G1** (decided) A tool records what it knows about a declared section or entry, such as a statement's state and sources, in that declaration's annotation, without editing the file's text itself.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

Today an agent edits the comment by hand. It can put the comment where the language does not read it, or break the keys beside the one it changes.

## Key terms

- **K1** (derived) **annotate**: set one key of a declaration to a list of items, in place of all it held, or remove the key.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **K2** (derived) Shared: [instruction-model](../README.md) K4, K9, K12, K13, K14, and K16.
  <!-- ail from: instruction-model#K4, instruction-model#K9, instruction-model#K12, instruction-model#K13, instruction-model#K14, instruction-model#K16 -->

## Non-goals

- **N1** (derived) Changing an id. [rename](../rename/README.md) and [delete](../delete/README.md) do, since other text names the id.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N2** (derived) The file's own annotation. No address names the whole file.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

- **N3** (derived) Checking that a value names something. A tool may record a dependency on what it writes next; [check](../../instruction-check/README.md) reports an edge that leads nowhere.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A tool that records facts about a declaration, such as SDD | Write one key and leave the rest of the file as written |

## Use cases

### **UC1** — A tool sets or removes a key (A1)

<!-- ail seal: a0546a0f -->

(decided)

- **Trigger:** a tool has a value to record for a declared id, or one to take away.
- **Entry points:** library call, primary; `instruction annotate`.
- **Inputs:** the file text, its path, the address, the key, and its items.
- **Success:** the model read from the new text holds the key with those items at that declaration, and is the same otherwise.
- **Extensions:**
  - **UC1.1** (decided) A file that does not opt in, or an address that names no declaration or more than one, is not rewritten.
    <!-- ail -->
  - **UC1.2** (assumed) A key or value the language could not read back is refused.
    <!-- ail -->
  - **UC1.4** (assumed) A declaration where no annotation can be read, such as an item that ends in an unclosed code block, is refused.
    <!-- ail -->
  - **UC1.3** (assumed) A declaration that holds the key more than once is refused.
    <!-- ail -->

## Criteria

- **R1** (decided) Setting a key replaces its whole value where the key stands, or adds the key to the annotation the declaration has. All other text is unchanged. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R2** (derived) A declaration with no annotation gets one where the language places it, with the blank lines around it that [format](../../instruction-format/README.md) writes. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R3** (decided) Removing a key leaves the other keys, and takes the annotation out when nothing else is in it. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R4** (derived) A key that is an id, or a bare name the language does not define, and a value that would not read back as the items given, are refused, and nothing is written. (UC1.2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R5** (decided) A file that does not opt in, an address that names no declaration or several, and a key held more than once are each refused with their own answer. (UC1.1, UC1.3)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R6** (derived) The file keeps its byte order mark and line endings. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R7** (derived) Setting a key to what it holds, or removing one that is not there, changes nothing and says so. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R8** (derived) A change is refused when, annotations aside, any declaration would cover other text, or any other key, edge or mention would read otherwise than before. (UC1, UC1.4)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

## Open questions

None.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Consumer [cyber-sdd#289](https://github.com/cyberuni/cyber-sdd/issues/289).
