---
spec-type: behavioral
metadata:
  ail: "0.1"
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.mentions: ./mentions/README.md
  ail.imports.labels: ./labels/README.md
  ail.imports.resolve-edges: ../../../src/instruction-language/resolve-edges.ts
  ail.imports.test: ../skill-design/test/README.md
  ail.imports.resolve: ../reference/resolve/README.md
  ail.imports.front-matter: ../../../src/instruction-language/front-matter.ts
  ail.imports.parse-instruction-file: ../../../src/instruction-language/parse-instruction-file.ts
  ail.imports.agents: ../../../AGENTS.md
  ail.imports.heading-comments: ./heading-comments/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-model — an opted-in agent instruction file is read into a model of its sections, ids, and dependency edges

Syntax (opt-in forms, annotation grammar, key names) is the design's: [agent instruction language](../../../../../docs/agent-instruction-language.md). This includes the syntax that #726 changed (the tag, entries, prefixed keys): it is the design's, not this spec's (the Council 2026-12-17, #738 Q14 O29: "Q14: O29.", which reverses #731 Q6 O11: "ok", the earlier decision that this spec owns it). Slice 1 of epic
[#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue
[#657](https://github.com/cyber-uni/cyber-agentkit/issues/657).

| Child | Skill | Loop |
| --- | --- | --- |
| [imports](imports/spec.md) |  | An opted-in file can give a file, a reference, or a URL a short key, and use the key wherever a target is written. |
| [source-ranges](source-ranges/spec.md) |  | A tool goes from what the model holds to the text of the file that wrote it, without searching the file again. |
| [seal](seal/spec.md) |  | a tool that writes statements for an owner learns whether one was edited since it was sealed |
| [annotation-comment](annotation-comment/spec.md) |  | A tool reads and safely writes an annotation comment with the library's own exports |

## What

- **G1** (directed) Purpose: an opted-in agent instruction file is read into a model of its sections, their ids, and their dependency edges, described by a published JSON Schema.
  <!-- ail sdd.decided-by: cyber-agentkit#657 -->
- **G2** (directed) Purpose: an `AGENTS.md` or `CLAUDE.md` that opts in with the comment form is read into the same model, and a section of it is found by its id, so the section is still found after its heading is reworded. Slice 2 of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#668](https://github.com/cyber-uni/cyber-agentkit/issues/668).
  <!-- ail sdd.from: R39; sdd.decided-by: cyber-agentkit#668, Council 2026-12-14 {Q2, O5} -->
- **G3** (directed) Exception to V7: R60 fixes the model's field names `keys` and `entries`, because a consumer of the published model breaks on the name, so the name is the outcome.
  <!-- ail sdd.decided-by: cyber-agentkit#731 {Q5, O9} -->
- **G4** (directed) Exception to C1 (one intent): this spec holds the model, the always-loaded profile, namespaces, and entries in one spec. The outcome is not split into several specs.
  <!-- ail sdd.decided-by: cyber-agentkit#738 {Q15, O32} -->

Today no tool reads the agent instruction language. A skill's sections, the ids that name them, and the edges that say
one section or file depends on another are, to every tool, ordinary text and comments. So a tool that needs to know
what a section depends on (such as scoping what a skill test must rerun when one reference changes) has nothing to ask,
and each such tool would have to parse the files its own way.

This capability reads an opted-in instruction file into one model of its sections, their ids, and their dependency
edges, and publishes a JSON Schema that describes the model. A file that does not opt in yields no model, and every tool
behaves as it does today. The reading is lenient: what it does not understand is kept or skipped, and a problem such as a
duplicate id or an edge to a missing section is reported in the model, for a check to act on, not raised as a failure.

## Key terms

Shared terms: [glossary](../glossary.md). The terms below are the design's, induced from it.

- **K1** (induced) **instruction file**: a Markdown file an agent reads as
  instructions, such as a skill's `SKILL.md` or a reference file under a skill.
  <!-- ail sdd.from: agent-instruction-language -->
- **K2** (derived) **opted in**: the file declares it is written in the language with the version, in one of the two tagged forms of the design's [Opt-in](../../../../../docs/agent-instruction-language.md#opt-in): the file annotation (K15) before the first heading of a file with no front matter (K11), or the language's opt-in key in front matter (R33). No other sign counts: the untagged forms that came before the tag (UC4.5) are not read. For example, a file with no front matter opts in with `<!-- ail 0.1 -->`.
  <!-- ail from: agent-instruction-language, cyber-agentkit#950 -->
  <!-- ail sdd.from: agent-instruction-language, cyber-agentkit#950; sdd.decided-by: cyber-agentkit#726 {Q40, Q50, O83, Q51, O89}, cyber-agentkit#738 {Q28, O62}, cyber-agentkit#726 Q45, cyber-agentkit#726 {Q48, O96}, cyber-agentkit#726 Q53; sdd.why: “Q28: O62.”, meaning unchanged, the form left to the design -->
- **K3** (induced) **annotation**: an HTML comment whose text starts with the language's tag, as the design's [Grammar](../../../../../docs/agent-instruction-language.md#grammar) writes it, followed by keys (K16). Before the first heading the keys may be preceded by a version (K15). A comment without the tag is never an annotation and is not read. For example, `<!-- ail id: impl-notes; depends: #setup -->`.
  <!-- ail sdd.from: agent-instruction-language; sdd.why: “An annotation starts with the lowercase word `ail` and a space, with no symbol in front”; sdd.decided-by: cyber-agentkit#726 {Q40, Q50, O83, Q51, O89}, cyber-agentkit#738 {Q28, O62}, cyber-agentkit#726 {Q58, O112} -->
- **K4** (induced) **section id**: a name a file declares for one of its sections, in the section's annotation or through a bold leading label on its heading ([heading-labels](heading-labels/README.md) K1), so the section
  is named by it and not by the rest of its heading text. It is unique only among the sections under the same nearest ancestor with an id, or under the file root.
  <!-- ail sdd.from: agent-instruction-language; sdd.why: the SDD decision of 2026-12-20 on cyber-agentkit#753, [heading-labels](heading-labels/README.md) R1; sdd.decided-by: Council 2026-12-14 P1, Council 2026-12-14 P2 -->
- **K5** (derived) **edge**: a statement that a section, entry (K12) or file depends on a file, on a section or entry of the same file, or on a section or entry of another opted-in file. Each target in the list a file is laid over (R67), in a call or not, is an edge of the whole file. An item that names a group of ids (design [Dependency edges](../../../../../docs/agent-instruction-language.md#dependency-edges)) is one edge for each id. A mention ([mentions](mentions/README.md) K1) refers to an id and is not an edge.
  <!-- ail from: agent-instruction-language, mentions#R3, cyber-agentkit#942 -->
  <!-- ail sdd.from: agent-instruction-language, mentions#R3, cyber-agentkit#942; sdd.why: R57 makes an address name a section or an entry through one matcher -->
- **K6** (induced) **resolved, unresolved**: an edge to a file is resolved when the file exists, and an edge to a section (`#address` or `path#address`) is resolved when its address names exactly one section or entry; otherwise it is unresolved, as missing when it names none and as ambiguous when it names more than one. A reference edge (R14) is resolved or unresolved only when the caller passes a lookup by name (N7); without one it is left unchecked. An asset edge is unresolved when it has an address or a name that is no full file name; otherwise it is resolved or unresolved only when the caller passes a lookup of assets, and is left unchecked without one.
  <!-- ail sdd.from: R23, agent-instruction-language; sdd.why: ../../docs/agent-instruction-language.md Dependency edges section and resolve-edges .agents/spec/skill-design/test/README.md E3; sdd.decided-by: Council 2026-12-14 P3, Council 2026-12-14 P4 -->
- **K7** (induced) **model**: what an opted-in file is read into: its sections, their ids, and
  their edges and mentions, each with whether it resolved, plus the problems found.
  <!-- ail sdd.from: agent-instruction-language; sdd.why: .agents/spec/instruction-model/mentions/README.md R1, .agents/spec/instruction-model/mentions/README.md R9 -->
- **K8** (approved) **id path**: the ids of a section's ancestors that declare one, outermost first, then its own id, joined by the separator of the design's [D9](../../../../../docs/agent-instruction-language.md#d9-section-ids-are-scoped-to-their-parent). A section with no id has none. For example, `a/b`.
  <!-- ail from: cyber-agentkit#738 {Q30, O66}, Council 2026-12-14 P2 -->
  <!-- ail sdd.decided-by: cyber-agentkit#738 {Q30, O66}, Council 2026-12-14 P2 -->
- **K9** (approved) **address**: a full id path or any trailing part of one, down to the bare id; in the always-loaded profile, it may also leave out a namespace (K10) when only one section matches. An address names a section when it matches exactly one section of the file, or, among sections that differ only by namespace, when it equals one section's full id path (R28). There is no relative form.
  <!-- ail from: cyber-agentkit#738 {Q21, O46}, Council 2026-12-14 P3, Council 2026-12-14 Q1 -->
  <!-- ail sdd.from: R57, agent-instruction-language#D10; sdd.decided-by: cyber-agentkit#738 {Q21, O46}, Council 2026-12-14 P3, Council 2026-12-14 Q1 -->
- **K10** (approved) **namespace**: in the always-loaded profile only, a plugin's name carried on the first id of an id path, in the form of the design's [D10](../../../../../docs/agent-instruction-language.md#d10-a-plugins-section-in-an-always-loaded-file-carries-the-plugins-namespace). An id with a namespace is unique with its namespace. An id with no namespace is the owner's own. The core and the skill profile have none. For example, `buddy-agent-harness:delegation`.
  <!-- ail from: cyber-agentkit#738 {Q30, O66}, Council 2026-12-14 Q1 -->
  <!-- ail sdd.from: agent-instruction-language#D10; sdd.decided-by: cyber-agentkit#738 {Q30, O66}, Council 2026-12-14 Q1 -->
- **K11** (approved) **record key**: one of the seven front matter keys the reference system writes or reads about a reference file itself and not as the file's own front matter: `merge`, `extends`, `notice`, `sources`, `request`, `aliases`, `declined`. This is the one list; every rule below that says a file has front matter means front matter holding a key that is not a record key.
  <!-- ail from: Council 2026-12-15 {Q15, O33}, Council 2026-12-15 Q17 -->
  <!-- ail sdd.decided-by: Council 2026-12-15 {Q15, O33}, Council 2026-12-15 Q17 -->
- **K12** (accepted) **entry**: an annotated paragraph or list item of a section, one that carries an annotation (K3), or a paragraph or list item that declares an id through a bold leading label (for a list item [labels](labels/README.md) K1, for a paragraph [D15](../../../../../docs/agent-instruction-language.md#d15-every-id-is-visible)). A paragraph and a list item each take their id only from that label, at their start, and both take their edges from the annotation, under the keys of the design's [Grammar](../../../../../docs/agent-instruction-language.md#grammar). "Entry" means this everywhere, in prose and in code: the model field is `entries`, of type `InstructionEntry`. Being a criterion marker does not make a list item an entry (N1).
  <!-- ail from: cyber-agentkit#726 {Q43, Q58, O112}, cyber-agentkit#731 {Q3, O6}, cyber-agentkit#738 {Q16, O33, Q25, O56}, cyber-agentkit#748, cyber-agentkit#753, cyber-agentkit#726 {Q47, O77}, Council 2026-12-26 on cyber-agentkit#931 -->
  <!-- ail sdd.from: labels#R1, labels#R2; sdd.decided-by: cyber-agentkit#726 {Q43, Q58, O112}, cyber-agentkit#731 {Q3, O6}, cyber-agentkit#738 {Q16, O33, Q25, O56}, cyber-agentkit#748, cyber-agentkit#753, cyber-agentkit#726 {Q47, O77}, Council 2026-12-26 -->
- **K13** (approved) **entry address**: the id path of the entry's section (K8) followed by the entry's id, joined as an address of the design's [Grammar](../../../../../docs/agent-instruction-language.md#grammar) joins them; like a section address (K9) it may be shortened to a trailing part. An entry in a section with no id takes the id path of the nearest enclosing section that has one, or the file root (R49). An entry id may contain a dot and takes no namespace (K10), and follows the grammar of R59. For example, `#a/UC7.1`.
  <!-- ail from: cyber-agentkit#726 {Q43, Q59, O114}, cyber-agentkit#738 {Q23, O53, Q30, O66}, cyber-agentkit#726 {Q47, O77}, cyber-agentkit#726 {Q57, O109} -->
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q43, Q59, O114}, cyber-agentkit#738 {Q23, O53, Q30, O66}, cyber-agentkit#726 {Q47, O77}, cyber-agentkit#726 {Q57, O109} -->
- **K14** (approved) **bare key, prefixed key**: a bare key has no dot and belongs to the language, whether or not the reader knows it yet. Everything under the language's own name in front matter, and everything in the opt-in comment, which is the file annotation (K15) that carries the version, belongs to the language too, with a dot or without. In any other annotation a key with a dot is a prefixed key: it carries a tool's name in front, in the form of the design's [D4](../../../../../docs/agent-instruction-language.md#d4-bare-keys-belong-to-the-language-prefixed-keys-to-a-tool), and belongs to that tool. For example, `sdd.from` is a prefixed key.
  <!-- ail from: cyber-agentkit#726 {Q46, O75}, cyber-agentkit#738 {Q30, O66}, cyber-agentkit#738, cyber-agentkit#795 {Q12, O37}, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q46, O75}, cyber-agentkit#738 {Q30, O66}, cyber-agentkit#738, cyber-agentkit#795 {Q12, O37}, Council 2026-12-22 -->
- **K15** (approved) **file annotation**: the annotation before the first heading, which may carry a version, keys (K16), or both, the version first, in the form of the design's [Opt-in](../../../../../docs/agent-instruction-language.md#opt-in). The bare version is allowed only there. For example, `<!-- ail 0.1; depends: references/api.md -->`.
  <!-- ail from: cyber-agentkit#726 {Q45, Q58, O112}, cyber-agentkit#738 {Q28, O62} -->
  <!-- ail sdd.from: K16; sdd.decided-by: cyber-agentkit#726 {Q45, Q58, O112}, cyber-agentkit#738 {Q28, O62}, Council 2026-12-28 -->
- **K16** (approved) **key**: one part of an annotation that pairs a key's name with its value, in the form of the design's [Grammar](../../../../../docs/agent-instruction-language.md#grammar); the model field is `keys`, of type `InstructionKey`. For example, `depends: #setup`. Where earlier text called these "entries", it now says keys: "entry" is a paragraph or list item only, as K12 defines it.
  <!-- ail from: cyber-agentkit#726 {Q58, O112}, cyber-agentkit#738 {Q28, O62} -->
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q58, O112}, cyber-agentkit#738 {Q28, O62} -->
- **K17** (approved) **short key**: a name an opted-in file gives to one target, which stands for that target wherever the file writes one in a dependency or a mention. For example, `ctl` for `references/controller.md`, so that `[ctl#R4]` names the entry R4 of that file. It is not a key in the sense of K16.
  <!-- ail from: cyber-agentkit#795 Q10, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 Q10, Council 2026-12-22 -->
- **K18** (approved) **declaration of a short key**: the key (K16), in an opted-in file's front matter or opt-in comment, that gives a target its short key (K17), in the form of the design's [D13](../../../../../docs/agent-instruction-language.md#d13-a-file-gives-a-target-a-short-key). An import names the target and says nothing else; an implements also says that the file fulfils what the target asks for.
  <!-- ail from: cyber-agentkit#795 Q10, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 Q10, Council 2026-12-22 -->

## Non-goals

- **N1** (approved) Criteria. The language does not define them: its model lists no criteria, and no check of the language reports one. A tool that needs criteria reads them itself.
  <!-- ail from: Council 2026-12-17, cyber-agentkit#731, cyber-agentkit#660, cyber-agentkit#731 {Q3, O6}, cyber-agentkit#753, cyber-agentkit#731 Q63, cyber-agentkit#660 {Q65, O129} -->
  <!-- ail sdd.from: K12; sdd.decided-by: Council 2026-12-17, cyber-agentkit#731, cyber-agentkit#660, cyber-agentkit#731 {Q3, O6}, cyber-agentkit#753, cyber-agentkit#731 Q63, cyber-agentkit#660 {Q65, O129} -->
- **N3** (directed) Changing how a skill test hashes its inputs. That is
  [#662](https://github.com/cyber-uni/cyber-agentkit/issues/662), which this capability serves but does not change.
  <!-- ail sdd.decided-by: cyber-agentkit#657 -->
- **N4** (directed) Any command that shows or rewrites the model (explain, format:
  [#658](https://github.com/cyber-uni/cyber-agentkit/issues/658),
  [#660](https://github.com/cyber-uni/cyber-agentkit/issues/660),
  [#661](https://github.com/cyber-uni/cyber-agentkit/issues/661)). `instruction format` is specified in [instruction-format](../instruction-format/README.md).
  <!-- ail sdd.decided-by: cyber-agentkit#657 -->
- **N5** (directed) What `instruction explain` and `skill test` do with an entry. The model holds an entry's edges and checks them; those two specs say when an entry is read.
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q54, O102}, cyber-agentkit#729 -->
- **N6** (directed) SDD's own keys and moving SDD's specs to them, which is a separate issue, and `instruction format` ([#660](https://github.com/cyber-uni/cyber-agentkit/issues/660)), which this change leaves out and which [instruction-format](../instruction-format/README.md) specifies.
  <!-- ail sdd.decided-by: cyber-agentkit#726 -->
- **N7** (directed) Finding a reference by name across tiers. The model resolves a reference edge only when the caller passes a lookup (R14).
  <!-- ail sdd.decided-by: cyber-agentkit#738 Q24 -->
- **N8** (directed) Relative addresses. An address is a full id path or a trailing part of one, and there is no relative form (K9).
  <!-- ail sdd.decided-by: cyber-agentkit#738 Q24 -->
- **N9** (approved) Checking that a file fulfils what its implements declaration (K18) names. The tool that owns the target checks that.
  <!-- ail from: cyber-agentkit#795 Q10, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 Q10, Council 2026-12-22 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool or check author (writes a tool that reads instruction files; such as dependency-scoped hashing, [#662](https://github.com/cyber-uni/cyber-agentkit/issues/662)) | Ask for a skill's model and get its sections, ids, and edges |
| A1 | A1 | Get a model of a reference file under a skill that opted in on its own |
| A1 | A1 | Find edges that resolve to nothing, and ids declared twice, to report them |
| A1 | A1 | Keep annotation keys the reader does not know, and read the rest of the file |
| A1 | A1 (here also a plugin that keeps a section in a user's `AGENTS.md`) | Find a section of an opted-in `AGENTS.md` by its id, after the user reworded its heading |
| A2 | A2 instruction file author (never invokes) | Write a file that opts in without breaking it for tools that do not read the language |
| A2 | A2 (here the author of an `AGENTS.md`; never invokes) | Reword a section's heading without losing the section for the tools that find it by id |
| A2 | A2 (here a plugin that adds a section to a user's `AGENTS.md`; never invokes) | Keep its section under a bare id that another plugin also uses, without a clash |
| A1 | A1 | Learn which plugin claims a section of an `AGENTS.md` |
| A1 | A1 | Give a paragraph or list item an id and edges, and find it by its address |
| A2 | A2 (here the owner of another tool whose own comments and keys sit in the same file; never invokes) | Keep its comments and its prefixed keys in the file without changing the file's model |
| A2 | A2 | Give a file, reference, or URL a short key, and use the key wherever a target is written |
| A2 | A2 | Say which file or reference a file fulfils, for the tool that owns that contract to read |

Actor A1 is assumed: the Council named the use cases, not the actor.

## Use cases

### **UC1** (induced) — Get the model of a skill (A1)

<!-- ail sdd.from: parse-instruction-file -->

- **Trigger:** a tool asks for the model of a skill's instruction file.
- **Entry points:** library call, primary. Skill and command deliveries are other slices.
- **Inputs:** the instruction file.
- **Success:** the model holds the file's sections, their ids, and their edges, and validates against the published
  schema.
- **Extensions:**
  - **UC1.1** (directed) The file does not opt in: no model is returned, and the tool carries on as it does today.
    <!-- ail sdd.decided-by: cyber-agentkit#657 -->

### **UC2** (induced) — Get the model of a reference file (A1)

<!-- ail sdd.from: parse-instruction-file -->

- **Trigger:** a tool asks for the model of a reference file under a skill that opts in, in the form R33 allows for a file with front matter or without it.
- **Entry points:** library call, primary.
- **Inputs:** the reference file, with its front matter when it has any. For a reference a skill loads by name, the front matter is the composed front matter of the reference ([reference](../reference/README.md) K49).
- **Success:** the file gets a model of its own, apart from the skill's.
- **Extensions:**
  - **UC2.1** (induced) The reference file does not opt in: no model, as UC1.1.
    <!-- ail sdd.from: UC1.1 -->
  - **UC2.2** (approved) (amended by the Council 2026-12-15, Q15 O33 "Record keys don't count" and Q17: "For those that should be in frontmatter, keep them in frontmatter"; reworded 2026-12-22 for #748, meaning unchanged: the key left to the design) The reference file has front matter holding a key that is not a record key (K11), that does not declare the language's opt-in key (R33), and holds the comment form: it does not opt in, so no model, as UC1.1.
    <!-- ail from: cyber-agentkit#726 {Q48, O96}, cyber-agentkit#726 Q53, Council 2026-12-15 {Q9, O21} -->
    <!-- ail sdd.from: R33; sdd.decided-by: cyber-agentkit#726 {Q48, O96}, cyber-agentkit#726 Q53, Council 2026-12-15 {Q9, O21} -->

### **UC3** (induced) — Find what does not resolve (A1)

<!-- ail sdd.from: agent-instruction-language, resolve-edges -->

- **Trigger:** a check asks the model for edges that resolve to nothing, and for ids declared twice.
- **Entry points:** library call, primary.
- **Inputs:** a model.
- **Success:** each edge that names a missing section or file comes back unresolved, and each id declared more than once
  is reported, both in the model, so the check can report them.
- **Extensions:**
  - **UC3.1** (induced) An edge names a section of another file that opted in: it is resolved against that file's declared ids.
    <!-- ail sdd.from: agent-instruction-language -->
  - **UC3.2** (induced) An edge names a section (`path#id`) of another file that did not opt in: it is unresolved.
    <!-- ail sdd.from: agent-instruction-language; sdd.why: ../../docs/agent-instruction-language.md Dependency edges section -->
  - **UC3.3** (induced) An edge whose target file is missing, or is a folder and not a file, is unresolved as an edge to a missing file.
    <!-- ail sdd.from: resolve-edges; sdd.why: an edge target file that is missing or a folder -->
  - **UC3.4** (approved) An edge whose address matches more than one section of the target file is unresolved as ambiguous, and the model gives the full id path of each match.
    <!-- ail from: Council 2026-12-14 P4 -->
    <!-- ail sdd.decided-by: Council 2026-12-14 P4 -->

### **UC4** (induced) — Read a file with parts the reader does not know (A1, A2)

<!-- ail sdd.from: agent-instruction-language -->

- **Trigger:** a tool asks for the model of an opted-in file that holds an annotation key, a comment, or syntax the
  reader does not know.
- **Entry points:** library call, primary.
- **Inputs:** the instruction file.
- **Success:** the file still parses; an annotation with an unknown key is kept in the model.
- **Extensions:**
  - **UC4.1** (directed) A comment that is not an annotation: it is skipped.
    <!-- ail sdd.from: agent-instruction-language#D3 -->
  - **UC4.2** (directed) Syntax the design still reserves for later (quoting items): it is read as plain text. A dotted key is a prefixed key (K14, UC4.4), and an `x-` key is no longer reserved: it is an unknown bare key.
    <!-- ail sdd.from: agent-instruction-language#D4; sdd.decided-by: cyber-agentkit#726 {Q46, O75} -->
  - **UC4.3** (directed) A comment without the language's tag ([Grammar](../../../../../docs/agent-instruction-language.md#grammar)), for example another tool's `<!-- toc: false -->`: it is never an annotation, and the keys it holds change nothing in the model.
    <!-- ail sdd.decided-by: cyber-agentkit#726 {Q40, Q50, O83, Q51, O89}, cyber-agentkit#738 {Q30, O66} -->
  - **UC4.4** (directed) An annotation key with a tool's prefix (K14), for example `sdd.from`: it is kept in the model as another tool's key, and is not an unknown key.
    <!-- ail sdd.decided-by: cyber-agentkit#726 {Q46, O75}, cyber-agentkit#748 -->
  - **UC4.5** (directed) The untagged opt-in comment or the untagged opt-in front matter key that came before the tag, as the design's [Compatibility and migration](../../../../../docs/agent-instruction-language.md#compatibility-and-migration) lists them, for example `<!-- instruction-lang: 1.0 -->`: neither is read, so the file does not opt in by it, with no deprecation warning and no fallback.
    <!-- ail sdd.decided-by: cyber-agentkit#726 Q53, cyber-agentkit#738 {Q30, O66} -->

### **UC5** (induced) — Opt a file in without breaking it (A2)

<!-- ail sdd.from: parse-instruction-file -->

- **Trigger:** an author adds the opt-in declaration to a file.
- **Entry points:** library call, primary (the file is read by it); the author does not invoke it.
- **Inputs:** the file with its declaration.
- **Success:** the file is read into a model, and a tool that does not read the language sees the file as it did before.
- **Extensions:** none, the declaration and annotations are the design's host-compatible syntax.

### **UC6** (induced) — Find a section by id (A1, A2)

<!-- ail sdd.from: agent-instruction-language -->

- **Trigger:** a tool asks for the section of an `AGENTS.md` or `CLAUDE.md` that an address names.
- **Entry points:** library call, primary. The command that prints the section is the entry point of [instruction-check](../instruction-check/README.md) UC2.
- **Inputs:** the instruction file and the address (K9).
- **Success:** the section's heading, its range in the file, and its text come back, and the same section is found when its heading has been reworded and its id kept.
- **Extensions:**
  - **UC6.1** (induced) The file does not opt in: no model, so nothing is found, as UC1.1.
    <!-- ail sdd.from: UC1.1 -->
  - **UC6.2** (induced) The file opts in but no section matches the address: nothing is found, and the tool is told so.
    <!-- ail sdd.from: agent-instruction-language -->
  - **UC6.3** (approved) The id is declared twice under one parent: the section of the first declaration is found, and the duplicate stays reported in the model, as R5.
    <!-- ail from: Council 2026-12-14 {Q6, O15}, Council 2026-12-14 P4 -->
    <!-- ail sdd.decided-by: Council 2026-12-14 {Q6, O15}, Council 2026-12-14 P4 -->
  - **UC6.4** (approved) The address matches sections under different parents: nothing is found, the tool is told the address is ambiguous, and it gets the full id path of each match.
    <!-- ail from: Council 2026-12-14 P4 -->
    <!-- ail sdd.decided-by: Council 2026-12-14 P4 -->
  - **UC6.5** (directed) In the always-loaded profile, the address leaves out a namespace and exactly one section matches: that section is found.
    <!-- ail sdd.decided-by: cyber-agentkit#688 -->
  - **UC6.6** (directed) In the always-loaded profile, the address leaves out a namespace and more than one section matches, and it equals no section's full id path: nothing is found, the tool is told the address is ambiguous, and it gets the full id of each match, namespace included.
    <!-- ail sdd.decided-by: cyber-agentkit#688 -->
  - **UC6.7** (induced) The address equals one section's full id path while others match it with the namespace left out: that section is found, as R28 says.
    <!-- ail sdd.from: R28; sdd.decided-by: Council 2026-12-14 {Q1, O3} -->

### **UC7** (induced) — Keep two plugins' sections of one name in one file (A2)

<!-- ail sdd.from: parse-instruction-file -->

- **Trigger:** two plugins each add a section with the same bare id, such as `delegation`, to one user's `AGENTS.md`, each id carrying its plugin's namespace (K10).
- **Entry points:** library call, primary (the file is read by it); the plugin does not invoke it. The check of [instruction-check](../instruction-check/README.md) UC1 is the delivery that reports.
- **Inputs:** the opted-in always-loaded file with both sections.
- **Success:** the model holds both sections, each with its own full id, and neither is reported as a duplicate.
- **Extensions:**
  - **UC7.1** (induced) Two sections share the namespace and the bare id under one parent: the duplicate is reported, as R5 says.
    <!-- ail sdd.from: R5, R27 -->
  - **UC7.2** (induced) The file is of the core or the skill profile: an id with a namespace is not a valid id and is reported as one, so the sections are not kept.
    <!-- ail sdd.from: R29 -->

### **UC8** (induced) — Read which plugin claims a section (A1)

<!-- ail sdd.from: parse-instruction-file -->

- **Trigger:** a tool asks the model, or the finder, for the namespace of a section of an `AGENTS.md`.
- **Entry points:** library call, primary.
- **Inputs:** the opted-in always-loaded file, and for the finder an address.
- **Success:** the section's namespace comes back apart from its bare id, so the tool learns which plugin claims it.
- **Extensions:**
  - **UC8.1** (induced) The section's id has no namespace: it comes back with no namespace, as the owner's own.
    <!-- ail sdd.from: K10 -->

### **UC9** (induced) — Give an entry an id and find it (A1)

<!-- ail sdd.from: parse-instruction-file -->

- **Trigger:** a tool asks for the model of an opted-in file whose paragraph or list item has an annotation or a bold leading label (K12), or asks for the entry an address names.
- **Entry points:** library call, primary. The command that reports problems is [instruction-check](../instruction-check/README.md) UC1.
- **Inputs:** the instruction file, and for a lookup the entry address (K13).
- **Success:** the model holds the entry with its id, its section, its edges, and its source range, and the address `#<section path>/<entry id>` names it; a lookup returns the entry's source range and text, as for a section.
- **Extensions:**
  - **UC9.1** (directed) Two entries would get the same address, as two entries of one section with one id do, or two entries sharing an address prefix: the duplicate is reported in the model, and the file still parses.
    <!-- ail sdd.decided-by: cyber-agentkit#726 {Q43, Q59, O114}, cyber-agentkit#726 {Q47, O77} -->
  - **UC9.2** (induced) An entry id equals the id of a section nested under the same parent: the collision is reported in the model.
    <!-- ail sdd.from: R5; sdd.decided-by: cyber-agentkit#726 Q43, cyber-agentkit#726 {Q47, O77} -->
  - **UC9.3** (directed) The entry's edge key names a missing section, entry, or file: the edge is unresolved, as for a section.
    <!-- ail sdd.decided-by: cyber-agentkit#726 Q43, cyber-agentkit#748, cyber-agentkit#726 {Q47, O77} -->
  - **UC9.4** (induced) A tagged comment follows nothing it can describe (R42, R58's placement): it is skipped from the model, and `instruction check` warns about it ([instruction-check](../instruction-check/README.md) R21).
    <!-- ail sdd.from: R41; sdd.why: a tagged comment is ours, so dropping it unseen hides a misplaced `depends`; sdd.decided-by: cyber-agentkit#726 {Q39, O58} -->
  - **UC9.5** (approved) The entry sits in a section with no id: its address is taken from the nearest ancestor with an id, or the file root, and it is a duplicate of any other entry with the same address.
    <!-- ail from: cyber-agentkit#726 {Q59, O114} -->
    <!-- ail sdd.from: R12; sdd.decided-by: cyber-agentkit#726 {Q59, O114} -->
  - **UC9.6** (approved) A lookup names an entry: the entry's source range (the paragraph's lines, or the whole list item) and its text come back, as for a section.
    <!-- ail from: cyber-agentkit#726 {Q57, O109} -->
    <!-- ail sdd.decided-by: cyber-agentkit#726 {Q57, O109} -->
  - **UC9.7** (approved) A lookup address matches more than one section or entry: nothing is found, the tool is told the address is ambiguous, and it gets the full address of each match, as for an edge.
    <!-- ail from: cyber-agentkit#726 {Q57, O109} -->
    <!-- ail sdd.decided-by: cyber-agentkit#726 {Q57, O109} -->
  - **UC9.8** (induced) An annotation follows a table, a code block, or another block that is not a paragraph or a list item: it describes nothing, as UC9.4 says.
    <!-- ail sdd.from: R42, R58 -->

## Criteria

**Model** (UC1, UC2, UC5)

- **R1** (directed) A file that
  does not opt in yields no model, and every tool behaves as it does today. (UC1, UC2, UC5)
  <!-- ail sdd.decided-by: cyber-agentkit#657 -->
- **R2** (directed) The model of an opted-in skill holds each of its sections, the
  id each section takes, if any (R66), and each of its edges. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#657, cyber-agentkit#748 -->
- **R64** (induced) A tool that does not read the language sees a file that opted in, its declaration and annotations written in the design's host-compatible syntax (D1, D2), as it saw the file before. (UC5)
  <!-- ail sdd.from: agent-instruction-language#D1; sdd.why: “a tool that does not read the language sees the file as it did before”; sdd.decided-by: cyber-agentkit#738 -->
- **R32** (approved) A reference file under a skill that opts in gets a model of its own, separate from the skill's. (UC2)
  <!-- ail from: Council 2026-12-15 {Q9, O21} -->
  <!-- ail sdd.from: R33; sdd.decided-by: Council 2026-12-15 {Q9, O21} -->
- **R33** (approved) A file with front matter opts in only through the language's opt-in key in that front matter, a reference file under a skill included. A file with no front matter, or with front matter holding only record keys (K11), opts in only through the version in the file annotation (K15). For a reference loaded by name, the front matter read is its composed front matter. The comment form in a file with any other front matter key does not opt it in. (UC2, UC2.2)
  <!-- ail from: cyber-agentkit#726 Q45, cyber-agentkit#731 {Q4, O8}, cyber-agentkit#738 {Q13, O27}, cyber-agentkit#726 {Q48, O96}, cyber-agentkit#726 Q53, Council 2026-12-15 {Q9, O21} -->
  <!-- ail sdd.decided-by: cyber-agentkit#726 Q45, cyber-agentkit#731 {Q4, O8}, cyber-agentkit#738 {Q13, O27}, cyber-agentkit#726 {Q48, O96}, cyber-agentkit#726 Q53, Council 2026-12-15 {Q9, O21} -->
- **R35** (induced) Front matter with no keys at all (an empty block, `---` then `---`) holds no key other than a record key (K11), so it counts as no front matter, and the comment form opts the file in, both for the instruction reader and for the reader of a reference's composed front matter that a skill test run uses. (UC2, UC2.2)
  <!-- ail sdd.from: test#R237 -->
- **R36** (induced) The instruction reader and the reader of a reference's composed front matter that a skill test run uses read the opt-in from the same effective front matter: front matter that is not valid YAML, or not a mapping, is ignored and so counts as no front matter, so the comment form opts the file in, except that front matter which writes one declaration of a short key (K18) twice is not passed over, as [imports](imports/spec.md) R5 says; a value that is not a map under the key that holds the opt-in (R33) contributes nothing, so it does not by itself make the front matter count; then the record-key rule of K11 and R33 applies to what is left. (UC2, UC2.2)
  <!-- ail sdd.from: R35, resolve#R105, resolve#R175, imports/spec.md#R5 -->
- **R37** (induced) The instruction reader and the reader of a reference's composed front matter that a skill test run uses accept the same front matter block: one that closes with `---` or with `...`. (UC2, UC2.2)
  <!-- ail sdd.from: R35 -->
- **R38** (induced) An empty map under the key that holds the opt-in (R33) is a map, so it makes the front matter count and blocks the comment form's opt-in; a value there that is not a map is dropped, as R36 says. (UC2, UC2.2)
  <!-- ail sdd.from: R36, R33, front-matter; sdd.why: commit 16625887e; sdd.decided-by: cyber-agentkit#738 {Q13, O27} -->
- **R34** (approved) For a reference loaded by name, when a lower layer opts in with the comment form and has no front matter, and an upper layer adds front matter holding a key that is not a record key (K11), such as the `description` that `reference create` writes, the composed front matter is not empty, so the comment form no longer opts the composed reference in unless its composed front matter carries the language's opt-in key (R33). (UC2, UC2.2)
  <!-- ail from: cyber-agentkit#726 {Q48, O96}, cyber-agentkit#738 {Q26, O58}, cyber-agentkit#726 Q53, Council 2026-12-15 {Q16, O35} -->
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q48, O96}, cyber-agentkit#738 {Q26, O58}, cyber-agentkit#726 Q53, Council 2026-12-15 {Q16, O35} -->
- **R12** (approved) The model gives, for each section with an id, what an edge to it reaches: its own text and every subsection under it, including subsections that declare their own id. Each piece of text still belongs to exactly one id, its nearest enclosing one. (UC1, UC3)
  <!-- ail from: Council -->
  <!-- ail sdd.from: agent-instruction-language#D7 -->

**Always-loaded profile** (UC2, UC6)

- **R15** (directed) An `AGENTS.md` or `CLAUDE.md` with no front matter, as K11 reads it, that opts in with the comment form before its first heading gets a model, and its sections declare ids as any opted-in file's do. (UC2, UC6)
  <!-- ail sdd.from: R39, K11; sdd.decided-by: cyber-agentkit#668, cyber-agentkit#748, Council 2026-12-14 {Q2, O5} -->
- **R16** (directed) A library function returns, for an id declared in an opted-in file, the heading, the range, and the text of the section that declares it, the text being what R12 says an edge to it reaches. (UC6)
  <!-- ail sdd.decided-by: cyber-agentkit#668, Council 2026-12-14 {Q5, O14} -->
- **R17** (directed) The same id finds the same section after its heading text is reworded. (UC6)
  <!-- ail sdd.from: R16, agent-instruction-language; sdd.decided-by: cyber-agentkit#668 -->
- **R18** (induced) An address that no section of the file matches finds nothing, and the answer says so in a way that is reported differently from an empty section and from an ambiguous address. (UC6)
  <!-- ail sdd.from: UC6.2; sdd.decided-by: Council 2026-12-14 P4 -->
- **R19** (approved) An id declared twice under one parent finds the first section that declares it, and the duplicate stays reported in the model. (UC6.3)
  <!-- ail from: Council 2026-12-14 {Q6, O15}, Council 2026-12-14 P4 -->
  <!-- ail sdd.decided-by: Council 2026-12-14 {Q6, O15}, Council 2026-12-14 P4 -->
- **R66** (induced) A section that declares an id already declared under the same parent does not take it, and an entry whose address an earlier entry already has does not take its id: each has no id in the model, which is why an address finds only the first section, as R19 says, or the first entry. (UC6.3, UC9.1)
  <!-- ail sdd.from: R19, R62, parse-instruction-file; sdd.why: the parser reports the second declaration as a duplicate and gives that section no id; sdd.decided-by: cyber-agentkit#738 Q20, cyber-agentkit#738, cyber-agentkit#755 -->
- **R24** (approved) An address that matches sections under different parents finds nothing, and the answer says it is ambiguous and lists the full id path of each match. (UC6.4)
  <!-- ail from: Council 2026-12-14 P4 -->
  <!-- ail sdd.decided-by: Council 2026-12-14 P4 -->
- **R39** (approved) An `AGENTS.md` or `CLAUDE.md` that opens with frontmatter and opts in with the language's key is read into the same model as one that opts in with the comment form, is in the always-loaded profile, and its plugin sections may carry a namespace (K10, R27). (UC2, UC6, UC7)
  <!-- ail from: cyber-agentkit#696 {Q33, O32} -->
  <!-- ail sdd.from: R15, R29; sdd.decided-by: cyber-agentkit#696 {Q33, O32} -->
- **R40** (induced) A section's range ends before a trailing managed region instead of absorbing it, in the always-loaded profile only (an `AGENTS.md` or `CLAUDE.md` that opts in). A managed region is a begin comment and a later end comment of the same name, in the form another tool (buddy-agent-harness) writes around the text it manages; a begin comment with no matching end comment ends nothing. Only a region that begins after the last heading counts, so no heading is dropped, and a heading inside it is not a section. Every consecutive trailing region is excluded; when text lies between two regions, only the later one is trailing. The last section before such a region has the range and text it would have without it, and this holds even when the region is all of that section's body: the region is still cut. Each excluded region is reported as an informational problem that fails no check, so the cut is visible (instruction-check R16). (UC6)
  <!-- ail sdd.from: R16, agents; sdd.why: “Fix in #696”; sdd.decided-by: cyber-agentkit#696 {Q34, O30}, cyber-agentkit#696 -->

**Problems reported in the model** (UC3)

- **R4** (directed) An edge that
  names a missing section comes back unresolved in the model, and the file still parses. (UC3)
  <!-- ail sdd.decided-by: cyber-agentkit#657 -->
- **R5** (directed) An id declared on two sections under the same nearest ancestor with an id, or under the file root, is reported in the model as a duplicate, and the file still parses. (UC3)
  <!-- ail sdd.from: agent-instruction-language#D3; sdd.decided-by: cyber-agentkit#657, Council 2026-12-14 P1 -->
- **R6** (induced) An edge to a section or an entry of another opted-in file is resolved against that file's declared sections and entries by address (K9), as R57 matches them. (UC3)
  <!-- ail sdd.from: UC3.1, K6, R57, agent-instruction-language; sdd.why: the edge resolver matches another file's address with the one matcher for sections and entries; sdd.decided-by: Council 2026-12-14 P3 -->
- **R14** (induced) An item of the edge key (design D5) that names a reference (a name, with an address when it has one) is read as a reference edge:
  the model gives the reference name, and the address when there is one, never a file path, and the model does not resolve it
  against a file path; resolving it is left to a lookup by name that the caller supplies, as the lookup of a section in
  another file is, and without such a lookup the edge is neither resolved nor unresolved (K6, N7). An invalid address after `#` is still reported as an invalid target. (UC3)
  <!-- ail sdd.from: agent-instruction-language#D8; sdd.why: “Q13: O27.” to the outcome, the literal syntax left to the design (D8); sdd.decided-by: cyber-agentkit#738 {Q13, O27, Q30, O66}, Council 2026-12-14 P2 -->
- **R22** (approved) An edge to `#address` or `path#address` is resolved when its address matches exactly one section or entry of the target file, and is unresolved as missing when it matches none. (UC3)
  <!-- ail from: cyber-agentkit#748, Council 2026-12-14 P3 -->
  <!-- ail sdd.decided-by: cyber-agentkit#748, Council 2026-12-14 P3 -->
- **R23** (approved) An edge whose address matches more than one section or entry is reported in the model as unresolved with the reason ambiguous, with the full address of each match (K8, K13), and the file still parses. (UC3.4)
  <!-- ail from: cyber-agentkit#748, Council 2026-12-14 P4 -->
  <!-- ail sdd.decided-by: cyber-agentkit#748, Council 2026-12-14 P4 -->
- **R63** (induced) An edge to a section of another file that did not opt in is unresolved, and an edge whose target file is missing, or is a folder and not a file, is unresolved as an edge to a missing file. (UC3.2, UC3.3)
  <!-- ail sdd.from: UC3.2, UC3.3; sdd.why: K6's file-edge rule and the edge resolver's missing-file outcome -->

**Leniency** (UC4)

- **R7** (directed) An annotation with a key the reader does not know is kept in the model, and the file still parses. (UC4)
  <!-- ail -->
- **R8** (directed) A comment that is not an annotation is skipped, and the file still parses. (UC4)
  <!-- ail sdd.from: agent-instruction-language#D3 -->
- **R9** (directed) Reserved syntax is read as plain text, and the file still parses. (UC4)
  <!-- ail sdd.from: agent-instruction-language#D4 -->

**Scoped ids** (UC1, UC3, UC6)

- **R20** (approved) The same id declared on sections under different parents is not a duplicate, and each such section keeps its own id. (UC1, UC3)
  <!-- ail from: Council 2026-12-14 P1 -->
  <!-- ail sdd.decided-by: Council 2026-12-14 P1 -->
- **R21** (approved) Each section of the model with an id carries its id path (K8), which skips ancestors that have no id, and the published JSON Schema describes it as an addition: a model valid before stays valid. (UC1)
  <!-- ail from: cyber-agentkit#738 {Q21, O46}, Council 2026-12-14 P2, Council 2026-12-14 P5 -->
  <!-- ail sdd.from: R53; sdd.decided-by: cyber-agentkit#738 {Q21, O46}, Council 2026-12-14 P2, Council 2026-12-14 P5 -->
- **R26** (induced) For each edge to a section, the model gives the address as the file wrote it, a bare id or a longer id path, so a caller can tell which section the author meant and report it back in the author's own words. (UC3)
  <!-- ail sdd.from: resolve-edges; sdd.why: the edge's `id` field holds the address as written; sdd.decided-by: cyber-agentkit#681, Council 2026-12-14 P3 -->

**Namespaces in the always-loaded profile** (UC1, UC3, UC6, UC7, UC8)

- **R27** (approved) In the always-loaded profile, a section id may carry a namespace (K10), and it is unique with its namespace: the same bare id under different namespaces under one parent is not a duplicate. (UC7, UC3)
  <!-- ail from: Council 2026-12-14 Q1 -->
  <!-- ail sdd.from: agent-instruction-language#D10; sdd.decided-by: Council 2026-12-14 Q1 -->
- **R28** (approved) In the always-loaded profile, an address that equals a section's full id path names that section, even when other sections match it with the namespace left out, so `delegation` names the owner's own section and not `buddy-agent-harness:delegation`. Otherwise an address that leaves out the namespace names a section when exactly one section matches, and finds nothing as ambiguous, as R24 says, when more than one matches. (UC6, UC6.5, UC6.6, UC6.7)
  <!-- ail from: Council 2026-12-14 Q1 -->
  <!-- ail sdd.from: agent-instruction-language#D10; sdd.decided-by: Council 2026-12-14 Q1 -->
- **R29** (approved) In a file of the core or the skill profile, an id with a namespace is not a valid id and stays reported as one. (UC1, UC3, UC7.2)
  <!-- ail from: Council 2026-12-14 Q1 -->
  <!-- ail sdd.from: agent-instruction-language#D10; sdd.decided-by: Council 2026-12-14 Q1 -->
- **R30** (approved) Every file and every edge that was valid before namespaces stays valid and resolves to the same section, and the published JSON Schema describes a namespace as an addition. (UC1, UC3, UC6, UC7)
  <!-- ail from: cyber-agentkit#738 {Q21, O46}, Council 2026-12-14 Q1 -->
  <!-- ail sdd.from: R53; sdd.decided-by: cyber-agentkit#738 {Q21, O46}, Council 2026-12-14 Q1 -->
- **R31** (directed) In the always-loaded profile, the model gives each section's namespace apart from its bare id, and the section the finder returns gives its namespace apart from its bare id; a section whose id has no namespace gives none. (UC8, UC8.1)
  <!-- ail sdd.from: agent-instruction-language#D10; sdd.decided-by: cyber-agentkit#688 -->

**Tagged annotations and entries** (UC2, UC4, UC5, UC9)

- **R41** (directed) A comment is an annotation only when it carries the language's tag; a comment without the tag, and the keys it holds, leaves the model as if the comment were absent. (UC4.1, UC4.3)
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q40, Q50, O83, Q51, O89}, cyber-agentkit#738 {Q13, O27} -->
- **R42** (directed) An annotation describes what it follows: the heading it comes after (R58 says where), the paragraph it comes right after, and for a list item the entry whose own indented line at its end it is. (UC9)
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q39, O58}, cyber-agentkit#660 {Q70, O143}, cyber-agentkit#731 {Q4, O8} -->
- **R43** (induced) A tagged comment that follows none of these describes nothing: it is skipped from the model, since it describes no heading or entry, and the file still parses; `instruction check` reports it (instruction-check R21). This holds as well in a file that opts in through front matter (R33), for a tagged comment before the first heading: it follows no heading, so it describes nothing, is skipped from the model, and is reported by the check. (UC9.4)
  <!-- ail sdd.from: R41; sdd.why: a tagged comment is ours, and dropping it unseen hides a misplaced `depends`; sdd.decided-by: cyber-agentkit#726 {Q39, O58} -->
- **R44** (accepted) An entry takes its edges from the edge key of its annotation. A paragraph takes its id only from a bold ID at its start ([D15](../../../../../docs/agent-instruction-language.md#d15-every-id-is-visible)), and a list item takes its id from its bold leading label only ([labels](labels/README.md) R1, R2). The model holds the entry with its id, its section, and its edges. (UC9)
  <!-- ail from: Council 2026-12-26 on cyber-agentkit#931 -->
  <!-- ail sdd.from: K12; sdd.decided-by: cyber-agentkit#726 Q43, cyber-agentkit#738 {Q30, O66}, cyber-agentkit#753, cyber-agentkit#726 {Q47, O77}, Council 2026-12-26 -->
- **R46** (induced) An entry id equal to the id of a section nested under the same parent is reported in the model as a duplicate. (UC9.2)
  <!-- ail sdd.from: R5; sdd.decided-by: cyber-agentkit#726 Q43, cyber-agentkit#726 {Q47, O77} -->
- **R47** (approved) An entry id takes no namespace: the namespace goes only on the first id of an id path, as K10 says. An entry id with a namespace is not a valid id and is reported as one. (UC9)
  <!-- ail from: cyber-agentkit#726, cyber-agentkit#738 {Q23, O53} -->
  <!-- ail sdd.from: K10, R29; sdd.decided-by: cyber-agentkit#726, cyber-agentkit#738 {Q23, O53} -->
- **R48** (directed) Each item of an entry's edge key is an edge from that entry, resolved and reported as a section's edge is (R4, R22, R23): a missing target is unresolved, and an address that matches more than one section or entry is ambiguous. (UC9.3)
  <!-- ail sdd.decided-by: cyber-agentkit#726 Q43, cyber-agentkit#738 {Q30, O66}, cyber-agentkit#726 {Q47, O77} -->
- **R49** (approved) An entry in a section with no id takes its address from the nearest enclosing section with an id, or the file root, and two entries that would get the same address are a duplicate (R56). (UC9.5)
  <!-- ail from: cyber-agentkit#726 {Q59, O114} -->
  <!-- ail sdd.from: UC9.5; sdd.decided-by: cyber-agentkit#726 {Q59, O114} -->
- **R50** (directed) The model keeps an annotation's bare key the reader does not know, as R7 says, and keeps a prefixed key (K14) as another tool's key that no check calls unknown. (UC4.4)
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q46, O75} -->
- **R51** (directed) The annotation before the first heading may carry a version and keys (K16); a bare version anywhere else is not read, and a file with no front matter opts in as R33 says. (UC2, UC5)
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q45, Q58, O112}, cyber-agentkit#731 {Q4, O8}, cyber-agentkit#738 {Q13, O27} -->
- **R52** (directed) A file with front matter declares its opt-in and its file-wide edges in its front matter as flat string keys, at the place the design's D6 writes them, and the file-wide edges key replaces the earlier file-wide one. The rule that the comment form stops counting in a file with front matter stays (R33). (UC2, UC5)
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q48, O96}, cyber-agentkit#738 {Q13, O27, Q26, O58} -->
- **R62** (derived) The front matter opt-in (R33) takes one value: the language version the reader knows (R70), as a string. Any other single value is reported in the model as a version the reader does not know, and the model carries that value as text, as the front matter reads it (an unquoted `0.1` is a number), so the file is not read as the known version. A map or a list there holds no version and does not opt the file in. A version in the opt-in of the comment form that the reader does not know is reported the same way. (UC1, UC2)
  <!-- ail from: R52, cyber-agentkit#950 -->
  <!-- ail sdd.from: R52, cyber-agentkit#950; sdd.decided-by: cyber-agentkit#755, cyber-agentkit#738 {Q13, O27}, Council 2026-12-22 {Q12, O8}; sdd.why: “approve” -->
- **R53** (directed) The untagged opt-in forms that came before the tag, the untagged comment and the untagged front matter key that K2 and UC4.5 name, are not read at all: a file that declares only those does not opt in, and nothing warns that they are deprecated or falls back to them. (UC4.5)
  <!-- ail sdd.decided-by: cyber-agentkit#726 Q53, cyber-agentkit#738 {Q13, O27} -->
- **R56** (approved) An entry id is unique among all the entries that share an address prefix, may contain a dot, and the entry is found by its entry address (K13). Two entries that would get the same address are reported in the model as a duplicate, and the file still parses. (UC9, UC9.1, UC9.5)
  <!-- ail from: cyber-agentkit#726 {Q59, O114, Q43}, cyber-agentkit#738 {Q13, O27}, cyber-agentkit#726 {Q47, O77} -->
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q59, O114, Q43}, cyber-agentkit#738 {Q13, O27}, cyber-agentkit#726 {Q47, O77} -->
- **R57** (approved) The library find call returns, for an address that names an entry, the entry's source range and text, as it does for a section, and the model gives each entry a source range. A lookup and an edge match the same set for an address: an address that is ambiguous for an edge, by R23, is ambiguous for the lookup, and an address no section or entry matches finds nothing. (UC9, UC9.6, UC9.7)
  <!-- ail from: cyber-agentkit#726 {Q57, O109} -->
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q57, O109} -->
- **R58** (induced) A heading's annotation is in the run of comments under the heading as the design's [Grammar](../../../../../docs/agent-instruction-language.md#grammar) defines that run: where it begins, what it holds, and what ends it. The paragraph of R42 is a paragraph only, not a table, a code block, or any other block, and no blank line comes between it and its annotation. A blank line may come before a list item's annotation (R42) when the item is loose. An annotation anywhere else describes nothing, as R43 says. (UC9, UC9.4, UC9.8)
  <!-- ail sdd.from: R42, R4, agent-instruction-language, heading-comments#R1; sdd.why: “R42 placement is exact”; sdd.decided-by: cyber-agentkit#738, cyber-agentkit#748, cyber-agentkit#743 -->
- **R61** (induced) Tagged comments from where an element's annotation may begin (R42, R58) all annotate that same element, and a comment without the tag among them, the first in a heading's run included, is skipped, not a stop. A paragraph's and a list item's comments stay on consecutive lines; a heading's continue across blank lines, to the end of its run (R58, [heading-comments](heading-comments/README.md)). Several annotations of one element all describe it: their keys add up, the items of every edge key all count, and an id after the first is not taken, which `instruction check` warns about (instruction-check K2). (UC9)
  <!-- ail sdd.from: R42, R58, agent-instruction-language; sdd.why: .agents/spec/instruction-format/README.md R27 relies on it, split from R42, which it was appended to; sdd.decided-by: cyber-agentkit#738, cyber-agentkit#748, cyber-agentkit#743 -->
- **R65** (induced) Text on an annotation's line after the annotation ends is not read, and `instruction check` warns about it (instruction-check R26); the annotation is still read and still describes what it follows, as it would with no such text. (UC4, UC9)
  <!-- ail sdd.from: R58, R61, agent-instruction-language; sdd.decided-by: cyber-agentkit#732 {Q2, O4}, cyber-agentkit#738 -->
- **R59** (induced) An entry id is valid when it follows the entry id grammar of the design's Section identifiers: `UC7.1` is valid; `UC.`, `.UC`, `a..b` and `7.1` are not. An entry id that is not valid is reported in the model as an id that is not valid, and the file still parses. (UC9)
  <!-- ail sdd.from: K13, a703639e8, agent-instruction-language; sdd.why: an entry id follows a grammar; sdd.decided-by: cyber-agentkit#738 {Q13, O27}, cyber-agentkit#738 {Q14, O29} -->
- **R60** (approved) The model and its published JSON Schema name an annotation's `key: value` parts `keys` and an annotated paragraph or list item `entries`; a consumer written for the field `entries` as key-value parts of 2.28.0 breaks, and the change says so. (UC1, UC4, UC9)
  <!-- ail from: cyber-agentkit#726 {Q58, O112}, cyber-agentkit#731 {Q5, O9} -->
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q58, O112}, cyber-agentkit#731 {Q5, O9} -->
- **R55** (induced) The published JSON Schema describes an entry, its id, its edges and its source range, and validates every model with entries; a model valid before stays valid, with two exceptions: a model written before the field rename of R60 no longer validates, and a file that opted in only through an untagged form (R53) no longer gives a model. (UC1, UC9)
  <!-- ail sdd.from: R21, R10, R30; sdd.decided-by: cyber-agentkit#726 {Q43, Q57, O109}, cyber-agentkit#738 {Q21, O46}, cyber-agentkit#726 {Q47, O77} -->

**Schema and examples** (UC1, UC2, UC3, UC4)

- **R10** (directed) The published JSON Schema validates every model
  the reader returns, including those of the cases in R4, R5, and R7 to R9. (UC1, UC2, UC3, UC4)
  <!-- ail sdd.decided-by: cyber-agentkit#657 -->
- **R13** (approved) Every slice-1 example in the design parses, and the tests record the model it gives, reading the examples from the design document itself. (UC1, UC2, UC3, UC4)
  <!-- ail from: Council -->
  <!-- ail -->

### Laid-over files (UC1, UC2)

- **R67** (decided) The model gives the ordered list of files an opted-in file is laid over (`extends`), and each item counts as a dependency of the whole file, which a declaration of a short key does not. (UC2)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R68** (assumed) The model gives, for a section, the statements it removes, and for a section or statement, what it was written over. Neither is an edge, and neither is an unknown key. One that stands where it has no effect, or whose values do not fit the IDs, is given as a problem instead. For a target in the list (R67), the model gives the calls it stands in, in order ([statement-override](../reference/statement-override/spec.md) R289). A call [statement-override](../reference/statement-override/spec.md) R291 or R292 gives no meaning is given as a problem. (UC2)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R69** (assumed) The list (R67) reads the same in each form the design gives it: a list in front matter, a string in front matter written as in the comment, and the opt-in comment. (UC2)
  <!-- ail sdd.from: cyber-agentkit#942 -->

### Language version (UC1, UC2)

- **R70** (derived) The reader knows one language version, `0.1`, and the model carries the version as the file writes it. (UC1, UC2)
  <!-- ail from: cyber-agentkit#950 -->
  <!-- ail sdd.from: cyber-agentkit#950 -->

## Open questions

- Q54: Does the model hold `remove` and `over` as records that are no edges, and the calls a target of the list stands in (R68), and does the list read the same in each form (R69)? It is assumed.

## References

- [Agent instruction language](../../../../../docs/agent-instruction-language.md): the grammar, opt-in forms, the
  intermediate model, decisions D1 to D10 (D9: scoped section ids, [#681](https://github.com/cyber-uni/cyber-agentkit/issues/681); D10: a plugin namespace in the always-loaded profile), and Delivery. This spec states outcomes and does not copy it.
- Issue [#726](https://github.com/cyber-uni/cyber-agentkit/issues/726) under epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654): the tag `ail`, entries, and prefixed keys (the Council 2026-12-16). Its syntax is held by the design (D4 and D6 are amended 2026-12-16), by the Council 2026-12-17, #738 Q14 O29: "Q14: O29.".
- Issue [#657](https://github.com/cyber-uni/cyber-agentkit/issues/657) under epic
  [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), which the Council approved.
- Research: skipped, the Council approved the design document (epic #654), which holds the prior art and decisions.
- [skill-design/test](../skill-design/test/README.md): its hashing is not changed here (N3,
  [#662](https://github.com/cyber-uni/cyber-agentkit/issues/662)).
