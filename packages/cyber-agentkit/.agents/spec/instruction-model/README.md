---
spec-type: behavioral
---

# instruction-model — an opted-in agent instruction file is read into a model of its sections, ids, and dependency edges

Syntax (opt-in forms, annotation grammar, key names) is the design's: [agent instruction language](../../../../../docs/agent-instruction-language.md). This includes the syntax that #726 changed (the tag, entries, prefixed keys): it is the design's, not this spec's (the Council 2026-12-17, #738 Q14 O29: "Q14: O29.", which reverses #731 Q6 O11: "ok", the earlier decision that this spec owns it). Slice 1 of epic
[#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue
[#657](https://github.com/cyber-uni/cyber-agentkit/issues/657).

## What

- G1 (directed, #657 "an opted-in agent instruction file is read into a model of its sections, their ids, and their dependency edges, described by a published JSON Schema") Purpose: an opted-in agent instruction file is read into a model of its sections, their ids, and their dependency edges, described by a published JSON Schema.
- G2 (directed, #668 and the Council 2026-12-14, Q2 O5: "add the always-loaded profile (opt-in, finding a section by id)"; widened by R39, which reads a front matter opt-in as always-loaded too) Purpose: an `AGENTS.md` or `CLAUDE.md` that opts in with the comment form is read into the same model, and a section of it is found by its id, so the section is still found after its heading is reworded. Slice 2 of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#668](https://github.com/cyber-uni/cyber-agentkit/issues/668).
- G3 (directed, the Council 2026-12-17, #731 Q5 O9: "ok" (the recommended option), names V7) Exception to V7: R60 fixes the model's field names `keys` and `entries`, because a consumer of the published model breaks on the name, so the name is the outcome.
- G4 (directed, the Council 2026-12-17, #738 Q15 O32: "Q15: O32.", names C1) Exception to C1 (one intent): this spec holds the model, the always-loaded profile, namespaces, and entries in one spec. The outcome is not split into several specs.

Today no tool reads the agent instruction language. A skill's sections, the ids that name them, and the edges that say
one section or file depends on another are, to every tool, ordinary text and comments. So a tool that needs to know
what a section depends on (such as scoping what a skill test must rerun when one reference changes) has nothing to ask,
and each such tool would have to parse the files its own way.

This capability reads an opted-in instruction file into one model of its sections, their ids, and their dependency
edges, and publishes a JSON Schema that describes the model. A file that does not opt in yields no model, and every tool
behaves as it does today. The reading is lenient: what it does not understand is kept or skipped, and a problem such as a
duplicate id or an edge to a missing section is reported in the model, for a check to act on, not raised as a failure.

## Non-goals

- N1 (approved, the Council 2026-12-17, #731 (decision Q63 of #660 "Criterion-marker comes from SDD, not part of ail", reaching past format by Q65 O129; revised by the Council 2026-12-17, #731 Q3 O6: "ok" (the recommended option)): "the language no longer defines criteria. The design drops the criterion grammar and its Criteria section. The model no longer lists criteria. The structure checks no longer report a duplicate criterion id. A tool that needs criteria, such as SDD or the skill tools, reads them itself, outside the language. Annotations, sections, entries, keys and edges are unchanged. An entry that needs an id takes one from its trailing `ail` comment, as it does today."; replaces #657, which had criteria come in the model in slice 3) Criteria. The language does not define them: its model lists no criteria, and no check of the language reports one. A tool that needs criteria reads them itself.
- N2 (retired, the Council 2026-12-14, Q2 O5: "Retire N2 and add the always-loaded profile (opt-in, finding a section by id) to the instruction-model spec.") The `AGENTS.md` profile. It was slice 2; G2 and UC6 now hold it.
- N3 (directed, #657) Changing how a skill test hashes its inputs. That is
  [#662](https://github.com/cyber-uni/cyber-agentkit/issues/662), which this capability serves but does not change.
- N4 (directed, #657) Any command that shows or rewrites the model (explain, format:
  [#658](https://github.com/cyber-uni/cyber-agentkit/issues/658),
  [#660](https://github.com/cyber-uni/cyber-agentkit/issues/660),
  [#661](https://github.com/cyber-uni/cyber-agentkit/issues/661)). `instruction format` is specified in [instruction-format](../instruction-format/README.md).
- N5 (directed, #726 Q54 O102 "Model and check only") Entries in `instruction explain`'s reads and stale output and in `skill test`'s hashed inputs. An entry's edges are in the model and checked; those two stay section-based, and entries there are a later issue.
- N6 (directed, #726 "Out of scope") SDD's own keys and moving SDD's specs to them, which is a separate issue, and `instruction format` ([#660](https://github.com/cyber-uni/cyber-agentkit/issues/660)), which this change leaves out and which [instruction-format](../instruction-format/README.md) specifies.
- N7 (directed, the Council 2026-12-17, #738 Q24: "add N7 (finding a reference by name across tiers; the model resolves a ref: edge only when the caller passes a lookup)") Finding a reference by name across tiers. The model resolves a reference edge only when the caller passes a lookup (R14).
- N8 (directed, the Council 2026-12-17, #738 Q24: "add N8 (relative addresses, pointing to K9)") Relative addresses. An address is a full id path or a trailing part of one, and there is no relative form (K9).

## Key terms

Shared terms: [glossary](../glossary.md). The terms below are the design's, induced from it.

- K1 (induced, design Grammar, Intermediate model) **instruction file**: a Markdown file an agent reads as
  instructions, such as a skill's `SKILL.md` or a reference file under a skill.
- K2 (induced, design Opt-in; revised by the Council 2026-12-16, #726 Q40/Q50 O83/Q51 O89, Q45, Q48 O96 and Q53) **opted in**: the file declares it is written in the language with the version, in the tagged form the design names: `<!-- ail 1.0 -->` before the first heading of a file with no front matter (K11), or `metadata.ail` in front matter. No other sign counts: the untagged comment `<!-- instruction-lang: 1.0 -->` and `metadata.instruction-lang` are not read.
- K3 (induced, design Grammar; revised by the Council 2026-12-16, #726 Q40/Q50 O83/Q51 O89 and Q58 O112: "An annotation starts with the lowercase word `ail` and a space, with no symbol in front") **annotation**: an HTML comment whose text starts with the tag, the lowercase word `ail` and a space, followed by `key: value` parts, each a key (K16), such as `<!-- ail id: impl-notes; depends: #setup -->`. Before the first heading the keys may be preceded by a version (K15). A comment without the tag is never an annotation and is not read.
- K4 (induced, design Section identifiers; revised by the Council 2026-12-14, P1 and P2) **section id**: a name a file declares for one of its sections, so the section
  is named by it and not by its heading text. It is unique only among the sections under the same nearest ancestor with an id, or under the file root.
- K5 (induced, design Dependency edges; revised, the Oracle's second-round finding F30, evidence: R57 makes an address name a section or an entry through one matcher) **edge**: a statement that a section, entry (K12) or file depends on a file, on a section or entry of
  the same file, or on a section or entry of another opted-in file.
- K6 (induced, design Dependency edges; revised on the Oracle review, evidence: the design's Dependency edges section and resolve-edges test E3; revised by the Council 2026-12-14, P3 and P4; revised, the Oracle's second-round finding F30, evidence: R57 and R23, one matcher for sections and entries; the reference edge sentence revised 2026-12-17 on the cold judge's finding, evidence: the edge resolver leaves a reference edge unchecked when no lookup is given) **resolved, unresolved**: an edge to a file is resolved when the file exists, and an edge to a section (`#address` or `path#address`) is resolved when its address names exactly one section or entry; otherwise it is unresolved, as missing when it names none and as ambiguous when it names more than one. A reference edge (R14) is resolved or unresolved only when the caller passes a lookup by name (N7); without one it is left unchecked.
- K7 (induced, design Intermediate model) **model**: what an opted-in file is read into: its sections, their ids, and
  their edges, each with whether it resolved, plus the problems found.
- K8 (approved, the Council 2026-12-14, P2: "`/` joins ids into an id path, skipping sections with no id") **id path**: the ids of a section's ancestors that declare one, outermost first, then its own id, joined by `/`, such as `a/b`. A section with no id has none.
- K9 (approved, the Council 2026-12-14, P3; amended by the Council 2026-12-14, Q1 and the Council 2026-12-14, Q1 O3; Q1 text: "In the AGENTS.md profile only, an id may carry a 'plugin:' prefix, and an address may leave it out when only one section matches."; design D10: "an address is a full id path or any trailing part of it down to the bare id"; widened by R57, which makes an address name an entry too (the Council 2026-12-17, #738 Q21 O46: "Q21: O46.")) **address**: a full id path or any trailing part of one, down to the bare id; in the always-loaded profile, it may also leave out a namespace (K10) when only one section matches. An address names a section when it matches exactly one section of the file, or, among sections that differ only by namespace, when it equals one section's full id path (R28). There is no relative form.
- K10 (approved, the Council 2026-12-14, Q1: "In the AGENTS.md profile only, an id may carry a 'plugin:' prefix"; design D10) **namespace**: in the always-loaded profile only, a plugin's name written as `<plugin>:<id>` on the first id of an id path, such as `buddy-agent-harness:delegation`. An id with a namespace is unique with its namespace. An id with no namespace is the owner's own. The core and the skill profile have none.
- K11 (approved, the Council 2026-12-15, Q15 O33 "Record keys don't count" and Q17: "For those that should be in frontmatter, keep them in frontmatter"; list as in the reference docs, Frontmatter table) **record key**: one of the seven front matter keys the reference system writes or reads about a reference file itself and not as the file's own front matter: `merge`, `extends`, `notice`, `sources`, `request`, `aliases`, `declined`. This is the one list; every rule below that says a file has front matter means front matter holding a key that is not a record key.
- K12 (approved, the Council 2026-12-16, #726 Q43 and Q47 O77: "A paragraph or list item (an entry) takes `id` and `depends` from its annotation"; revised by the Council 2026-12-16, #726 Q58 O112 "entries + keys": "entry" means an annotated paragraph or list item everywhere, in prose and code, and the field is `entries` (type `InstructionEntry`); revised by the Council 2026-12-17, #731 Q3 O6: "ok" (the recommended option); revised by the Council 2026-12-17, #738 Q16 O33: "Q16: O33.": K12 says "annotated"; revised by the Council 2026-12-17, #738 Q25 O56: "Q25: O56.": it takes its `id` and `depends` from the annotation, so no key is needed for it to be an entry) **entry**: an annotated paragraph or list item of a section: one that carries an annotation (K3), from which it takes its `id` and `depends`. "Entry" means this everywhere, in prose and in code: the model field is `entries`, of type `InstructionEntry`. A criterion marker is not an entry (N1).
- K13 (approved, the Council 2026-12-16, #726 Q43 and Q47 O77: "Its id ... is reached as `#<section path>/<entry id>`, like a nested section. Ids may contain `.`, so `UC7.1` is valid."; overridden in part by the Council 2026-12-16, #726 Q59 O114 "Confirm the widening": the first words "unique within its section" are replaced by R56, an entry id is unique among all entries that share an address prefix; and by Q57 O109 "Yes, with its range": an entry address is also found, as R57 says; "takes no namespace" confirmed approved by the Council 2026-12-17, #738 Q23 O53: "Q23: O53.") **entry address**: the id path of the entry's section (K8), then `/`, then the entry's id, such as `#a/UC7.1`; like a section address (K9) it may be shortened to a trailing part. An entry in a section with no id takes the id path of the nearest enclosing section that has one, or the file root (R49). An entry id may contain `.` and takes no namespace (K10), and follows the grammar of R59.
- K14 (approved, the Council 2026-12-16, #726 Q46 O75: "Every bare key belongs to the language, now and later. Another tool prefixes its keys with its name, such as `sdd.state`.") **bare key, prefixed key**: a bare key has no `.` and belongs to the language, whether or not the reader knows it yet; a prefixed key is `<tool>.<key>` and belongs to the tool named by the prefix.
- K15 (approved, the Council 2026-12-16, #726 Q45: "Before the first heading, the comment is `<!-- ail [version][; entries] -->`... The bare version is allowed only there."; "entries" there are the keys of K16, by the Council 2026-12-16, #726 Q58 O112) **file annotation**: the annotation before the first heading, `<!-- ail [version][; keys] -->`, such as `<!-- ail 1.0; depends: references/api.md -->`. The bare version is allowed only there.
- K16 (approved, the Council 2026-12-16, #726 Q58 O112 "entries + keys": "One `key: value` part of an annotation is a \"key\" (model field `keys`, type `InstructionKey`)") **key**: one `key: value` part of an annotation, such as `id: impl-notes` or `depends: #setup`; the model field is `keys`, of type `InstructionKey`. Where earlier text called these "entries", it now says keys: "entry" is an annotated paragraph or list item only (K12).

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1.1 | A1 tool or check author (writes a tool that reads instruction files; such as dependency-scoped hashing, [#662](https://github.com/cyber-uni/cyber-agentkit/issues/662)) | Ask for a skill's model and get its sections, ids, and edges |
| A1.2 | A1 | Get a model of a reference file under a skill that opted in on its own |
| A1.3 | A1 | Find edges that resolve to nothing, and ids declared twice, to report them |
| A1.4 | A1 | Keep annotation keys the reader does not know, and read the rest of the file |
| A1.5 | A1 (here also a plugin that keeps a section in a user's `AGENTS.md`) | Find a section of an opted-in `AGENTS.md` by its id, after the user reworded its heading |
| A2.1 | A2 instruction file author (never invokes) | Write a file that opts in without breaking it for tools that do not read the language |
| A2.2 | A2 (here the author of an `AGENTS.md`; never invokes) | Reword a section's heading without losing the section for the tools that find it by id |
| A2.3 | A2 (here a plugin that adds a section to a user's `AGENTS.md`; never invokes) | Keep its section under a bare id that another plugin also uses, without a clash |
| A1.6 | A1 | Learn which plugin claims a section of an `AGENTS.md` |
| A1.7 | A1 | Give a paragraph or list item an id and edges, and find it by its address |
| A2.4 | A2 (here the owner of another tool whose own comments and keys sit in the same file; never invokes) | Keep its comments and its prefixed keys in the file without changing the file's model |

Actor A1 is assumed: the Council named the use cases, not the actor.

## Use cases

### UC1 — Get the model of a skill (A1.1)

- **Trigger:** a tool asks for the model of a skill's instruction file.
- **Entry points:** library call, primary. Skill and command deliveries are other slices.
- **Inputs:** the instruction file.
- **Success:** the model holds the file's sections, their ids, and their edges, and validates against the published
  schema.
- **Extensions:**
  - UC1.1 (directed, #657 "A file that does not opt in yields no model") The file does not opt in: no model is returned, and the tool carries on as it does today.

### UC2 — Get the model of a reference file (A1.2)

- **Trigger:** a tool asks for the model of a reference file under a skill that opts in, in the form R33 allows for a file with front matter or without it.
- **Entry points:** library call, primary.
- **Inputs:** the reference file, with its front matter when it has any. For a reference a skill loads by name, the front matter is the composed front matter of the reference ([reference](../reference/README.md) K49).
- **Success:** the file gets a model of its own, apart from the skill's.
- **Extensions:**
  - UC2.1 (induced, UC1.1) The reference file does not opt in: no model, as UC1.1.
  - UC2.2 (approved, revised by the Council 2026-12-16, #726 Q48 O96 and Q53: the key is `metadata.ail`, the old key is not read; first, the Council 2026-12-15, Q9 O21 "Run reads front matter", words as in R33) (amended by the Council 2026-12-15, Q15 O33 "Record keys don't count" and Q17: "For those that should be in frontmatter, keep them in frontmatter") The reference file has front matter holding a key that is not a record key (K11), that does not declare `metadata.ail`, and holds the comment form: it does not opt in, so no model, as UC1.1.

### UC3 — Find what does not resolve (A1.3)

- **Trigger:** a check asks the model for edges that resolve to nothing, and for ids declared twice.
- **Entry points:** library call, primary.
- **Inputs:** a model.
- **Success:** each edge that names a missing section or file comes back unresolved, and each id declared more than once
  is reported, both in the model, so the check can report them.
- **Extensions:**
  - UC3.1 (induced, design Dependency edges) An edge names a section of another file that opted in: it is resolved against that file's declared ids.
  - UC3.2 (induced, design Dependency edges; revised on the Oracle review, evidence: the design's Dependency edges section) An edge names a section (`path#id`) of another file that did not opt in: it is unresolved.
  - UC3.3 (induced, from the code: an edge target file that is missing or a folder) An edge whose target file is missing, or is a folder and not a file, is unresolved as an edge to a missing file.
  - UC3.4 (approved, the Council 2026-12-14, P4: "an address that matches more than one section is `unresolved-edge` with a new reason `ambiguous`") An edge whose address matches more than one section of the target file is unresolved as ambiguous, and the model gives the full id path of each match.

### UC4 — Read a file with parts the reader does not know (A1.4, A2.4)

- **Trigger:** a tool asks for the model of an opted-in file that holds an annotation key, a comment, or syntax the
  reader does not know.
- **Entry points:** library call, primary.
- **Inputs:** the instruction file.
- **Success:** the file still parses; an annotation with an unknown key is kept in the model.
- **Extensions:**
  - UC4.1 (directed, design D3) A comment that is not an annotation: it is skipped.
  - UC4.2 (directed, design D4; revised by the Council 2026-12-16, #726 Q46 O75: "This defines the dotted keys the design reserved and drops the reserved `x-` form." Override: D4 reserved dotted keys and `x-` keys, and the Council's word replaces that) Syntax the design still reserves for later (quoting items): it is read as plain text. A dotted key is a prefixed key (K14, UC4.4), and an `x-` key is no longer reserved: it is an unknown bare key.
  - UC4.3 (directed, #726 Q40/Q50 O83/Q51 O89) A comment without the tag, such as another tool's `<!-- toc: false -->`: it is never an annotation, and the keys it holds change nothing in the model.
  - UC4.4 (directed, #726 Q46 O75) An annotation key with a prefix, such as `sdd.state`: it is kept in the model as another tool's key, and is not an unknown key.
  - UC4.5 (directed, the Council 2026-12-16, #726 Q53: "don't need to consider backward compatibility") The untagged comment `<!-- instruction-lang: 1.0 -->` or the key `metadata.instruction-lang`: neither is read, so the file does not opt in by it, with no deprecation warning and no fallback.

### UC5 — Opt a file in without breaking it (A2.1)

- **Trigger:** an author adds the opt-in declaration to a file.
- **Entry points:** library call, primary (the file is read by it); the author does not invoke it.
- **Inputs:** the file with its declaration.
- **Success:** the file is read into a model, and a tool that does not read the language sees the file as it did before.
- **Extensions:** none, the declaration and annotations are the design's host-compatible syntax.

### UC6 — Find a section by id (A1.5, A2.2)

- **Trigger:** a tool asks for the section of an `AGENTS.md` or `CLAUDE.md` that an address names.
- **Entry points:** library call, primary. The command that prints the section is the entry point of [instruction-check](../instruction-check/README.md) UC2.
- **Inputs:** the instruction file and the address (K9).
- **Success:** the section's heading, its range in the file, and its text come back, and the same section is found when its heading has been reworded and its id kept.
- **Extensions:**
  - UC6.1 (induced, UC1.1) The file does not opt in: no model, so nothing is found, as UC1.1.
  - UC6.2 (induced, design Section identifiers) The file opts in but no section matches the address: nothing is found, and the tool is told so.
  - UC6.3 (approved, the Council 2026-12-14, Q6 O15: "Return the first section that declares the id, and keep reporting the duplicate."; narrowed by P4: "it returns the first section only for a true duplicate under one parent") The id is declared twice under one parent: the section of the first declaration is found, and the duplicate stays reported in the model, as R5.
  - UC6.4 (approved, the Council 2026-12-14, P4) The address matches sections under different parents: nothing is found, the tool is told the address is ambiguous, and it gets the full id path of each match.
  - UC6.5 (directed, #688 "A tool finds `delegation` by its short address when only one plugin has that section") In the always-loaded profile, the address leaves out a namespace and exactly one section matches: that section is found.
  - UC6.6 (directed, #688 "gets an ambiguity error listing each full id when two do"; wording fixed 2026-12-17 on the cold judge's finding, meaning unchanged) In the always-loaded profile, the address leaves out a namespace and more than one section matches, and it equals no section's full id path: nothing is found, the tool is told the address is ambiguous, and it gets the full id of each match, namespace included.
  - UC6.7 (induced, R28, the Council 2026-12-14, Q1 O3 "Exact match wins") The address equals one section's full id path while others match it with the namespace left out: that section is found, as R28 says.

### UC7 — Keep two plugins' sections of one name in one file (A2.3)

- **Trigger:** two plugins each add a section with the same bare id, such as `delegation`, to one user's `AGENTS.md`, each id carrying its plugin's namespace (K10).
- **Entry points:** library call, primary (the file is read by it); the plugin does not invoke it. The check of [instruction-check](../instruction-check/README.md) UC1 is the delivery that reports.
- **Inputs:** the opted-in always-loaded file with both sections.
- **Success:** the model holds both sections, each with its own full id, and neither is reported as a duplicate.
- **Extensions:**
  - UC7.1 (induced, R5, R27) Two sections share the namespace and the bare id under one parent: the duplicate is reported, as R5 says.
  - UC7.2 (induced, R29) The file is of the core or the skill profile: an id with a namespace is not a valid id and is reported as one, so the sections are not kept.

### UC8 — Read which plugin claims a section (A1.6)

- **Trigger:** a tool asks the model, or the finder, for the namespace of a section of an `AGENTS.md`.
- **Entry points:** library call, primary.
- **Inputs:** the opted-in always-loaded file, and for the finder an address.
- **Success:** the section's namespace comes back apart from its bare id, so the tool learns which plugin claims it.
- **Extensions:**
  - UC8.1 (induced, K10) The section's id has no namespace: it comes back with no namespace, as the owner's own.

### UC9 — Give an entry an id and find it (A1.7)

- **Trigger:** a tool asks for the model of an opted-in file whose paragraph or list item has an annotation, or asks for the entry an address names.
- **Entry points:** library call, primary. The command that reports problems is [instruction-check](../instruction-check/README.md) UC1.
- **Inputs:** the instruction file, and for a lookup the entry address (K13).
- **Success:** the model holds the entry with its id, its section, its edges, and its source range, and the address `#<section path>/<entry id>` names it; a lookup returns the entry's source range and text, as for a section.
- **Extensions:**
  - UC9.1 (directed, #726 Q43 and Q47 O77; widened by the Council 2026-12-16, #726 Q59 O114 "Confirm the widening": an entry id is unique among all entries that share an address prefix; override: the first words said "within its section", and the Council's later word replaces them) Two entries would get the same address, as two entries of one section with one id do, or two entries sharing an address prefix: the duplicate is reported in the model, and the file still parses.
  - UC9.2 (induced, #726 Q43 and Q47 O77 "like a nested section", R5; agent decision) An entry id equals the id of a section nested under the same parent: the collision is reported in the model.
  - UC9.3 (directed, #726 Q43 and Q47 O77 "An entry's `depends` makes edges from that entry") The entry's `depends` names a missing section, entry, or file: the edge is unresolved, as for a section.
  - UC9.4 (induced, #726 Q39 O58 says where an annotation goes, not what a misplaced one does; the Oracle's reconcile finding F16: a tagged comment is ours, so dropping it unseen hides a misplaced `depends`; R41) A tagged comment follows nothing it can describe (R42, R58's placement): it is skipped from the model, and `instruction check` warns about it ([instruction-check](../instruction-check/README.md) R21).
  - UC9.5 (approved, the Council 2026-12-16, #726 Q59 O114 "Confirm the widening": an entry in a section with no id borrows the nearest ancestor with an id, or the file root, and two entries that would get the same address are a duplicate; first, R12, agent decision) The entry sits in a section with no id: its address is taken from the nearest ancestor with an id, or the file root, and it is a duplicate of any other entry with the same address.
  - UC9.6 (approved, the Council 2026-12-16, #726 Q57 O109 "Yes, with its range") A lookup names an entry: the entry's source range (the paragraph's lines, or the whole list item) and its text come back, as for a section.
  - UC9.7 (approved, the Council 2026-12-16, #726 Q57 O109: "an address that is ambiguous for an edge is ambiguous for find too") A lookup address matches more than one section or entry: nothing is found, the tool is told the address is ambiguous, and it gets the full address of each match, as for an edge.
  - UC9.8 (induced, R42, R58, the Oracle's reconcile finding F20; citation fixed, second-round finding F35) An annotation follows a table, a code block, or another block that is not a paragraph or a list item: it describes nothing, as UC9.4 says.

## Criteria

**Model** (UC1, UC2, UC5)

- R1 (directed, #657 "A file that does not opt in yields no model, and every tool behaves as it does today") A file that
  does not opt in yields no model, and every tool behaves as it does today. (UC1, UC2, UC5)
- R2 (directed, #657 "gets its sections, ids, and edges") The model of an opted-in skill holds each of its sections, the
  id of each section that declares one, and each of its edges. (UC1)
- R3 (retired, changed by the Council 2026-12-15, Q9 O21 "Run reads front matter"; replaced by R32 and R33) A
  reference file under a skill that opts in with the comment form gets a model of its own, separate from the skill's. (UC2)
- R32 (approved, the Council 2026-12-15, Q9 O21 "Run reads front matter", words as in R33) A reference file under a skill that opts in gets a model of its own, separate from the skill's. (UC2)
- R33 (approved, revised by the Council 2026-12-16, #726 Q45, Q48 O96, Q53 (overridden: "don't need to consider backward compatibility", the form that opts in is now the tagged one, and `metadata.instruction-lang` and the untagged comment are no longer read); first, the Council 2026-12-15, Q9 O21 "Run reads front matter": "A file with frontmatter declares it under `metadata`" holds for reference files too, and `skill test` is given the reference's composed front matter to read the opt-in from. The comment stops counting in a file with front matter; amended by the Council 2026-12-15, Q15 O33 "Record keys don't count" and Q17: "For those that should be in frontmatter, keep them in frontmatter": "If comment you refers to the html comment `<!-- ... -->`, then I mis-spoken. Those counts. So I guess O33 is the right answer?" Front matter holding only record keys is not front matter here.; revised by the Council 2026-12-17, #731 Q4 O8: "ok" (the recommended option); revised by the Council 2026-12-17, #738 Q13 O27: "Q13: O27." to the outcome, the literal syntax left to the design) A file with front matter opts in only through the language's opt-in key in that front matter, a reference file under a skill included. A file with no front matter, or with front matter holding only record keys (K11), opts in only through the version in the file annotation (K15). For a reference loaded by name, the front matter read is its composed front matter. The comment form in a file with any other front matter key does not opt it in. (UC2, UC2.2)
- R35 (induced, from the Council's Q8, which asked that `instruction explain` and `skill test` read a file the same way, and from the run's reading, skill-design/test R237; was assumed, relabelled 2026-12-17 on the cold judge's finding that it names its source; first an agent decision for #661: the run reads an empty composed front matter as no front matter (skill-design/test R237), and the Council's Q8 asked that `instruction explain` and `skill test` read a file the same way; the parser read an empty block as front matter, so the two disagreed; adjoins R33, whose words are unchanged; wording fixed 2026-12-17, the cold judge's finding: the two readers named in the criterion, evidence: this statement's own source, Q8) Front matter with no keys at all (an empty block, `---` then `---`) holds no key other than a record key (K11), so it counts as no front matter, and the comment form opts the file in, both for `instruction explain` and for a `skill test` run. (UC2, UC2.2)
- R36 (induced, from the Council's Q8, as R35, and from reference/resolve R105 and R175; was assumed, relabelled 2026-12-17 on the cold judge's finding that it names its source; first an agent decision for #661, beside R33 and R35; evidence: `---` then `a: [unclosed` then `---` then `<!-- ail 1.0 -->` makes `instruction explain` say not opted in while the run reads the file by sections, and the same for a block that is a list, a bare string, `metadata:` with no value, or `metadata: x`; the Council's Q8 asked that both readers read a file alike; reference/resolve R105 and R175 already ignore such front matter and such a `metadata`; wording fixed 2026-12-17, the cold judge's finding: the two readers named, evidence: R35's source, Q8; key name left to the design 2026-12-17 on the fourth cold judge's finding (V7), as R33 after #738 Q13 O27, meaning unchanged) `instruction explain` and a `skill test` run read the opt-in from the same effective front matter: front matter that is not valid YAML, or not a mapping, is ignored and so counts as no front matter, so the comment form opts the file in; a value that is not a map under the key that holds the opt-in (R33) contributes nothing, so it does not by itself make the front matter count; then the record-key rule of K11 and R33 applies to what is left. (UC2, UC2.2)
- R37 (induced, from the Council's Q8, as R35, and from the reference parser's reading of front matter; was assumed, relabelled 2026-12-17 on the cold judge's finding that it names its source; first an agent decision for #661, beside R33 and R35; evidence: `---`, `description: d`, `...`, then `<!-- ail 1.0 -->` makes `instruction explain` opt the file in while the run reads it whole; the reference parser closes front matter with `---` or `...`; wording fixed 2026-12-17, the cold judge's finding: the two readers named, evidence: R35's source, Q8) `instruction explain` and a `skill test` run accept the same front matter block: one that closes with `---` or with `...`. (UC2, UC2.2)
- R38 (induced, code, evidence: commit 16625887e; beside R36; key name left to the design 2026-12-17 on the fourth cold judge's finding (V7), as R33 after #738 Q13 O27, meaning unchanged) An empty map under the key that holds the opt-in (R33) is a map, so it makes the front matter count and blocks the comment form's opt-in; a value there that is not a map is dropped, as R36 says. (UC2, UC2.2)
- R34 (approved, revised by the Council 2026-12-16, #726 Q48 O96 and Q53: the key is `ail`; first, the Council 2026-12-15, Q16 O35 "Keep it": "consistent with Q9 and with explain reading each file alone. An author who layers front matter declares metadata.instruction-lang. No shipped reference opts in today. The docs say so."; revised by the Council 2026-12-17, #738 Q26 O58: "Q26: O58." to the outcome, the literal syntax left to the design) For a reference loaded by name, when a lower layer opts in with the comment form and has no front matter, and an upper layer adds front matter holding a key that is not a record key (K11), such as the `description` that `reference create` writes, the composed front matter is not empty, so the comment form no longer opts the composed reference in unless its composed front matter carries the language's opt-in key (R33). (UC2, UC2.2)
- R12 (approved, the Council: "an edge to the outer section also covers the subsection's text — yes; the section structure generally carries meaning"; design D7) The model gives, for each section with an id, what an edge to it reaches: its own text and every subsection under it, including subsections that declare their own id. Each piece of text still belongs to exactly one id, its nearest enclosing one. (UC1, UC3)

**Always-loaded profile** (UC2, UC6)

- R15 (directed, #668 "the always-loaded profile from the design: the comment opt-in, section ids"; the Council 2026-12-14, Q2 O5; widened by R39, which reads a front matter opt-in as always-loaded too) An `AGENTS.md` or `CLAUDE.md` with no frontmatter that opts in with the comment form before its first heading gets a model, and its sections declare ids as any opted-in file's do. (UC2, UC6)
- R16 (directed, #668 "a test finds a section by id in an opted-in AGENTS.md fixture after its heading is reworded"; the Council 2026-12-14, Q5 O14 "Export a library function that returns the section's heading, range and text by id") A library function returns, for an id declared in an opted-in file, the heading, the range, and the text of the section that declares it, the text being what R12 says an edge to it reaches. (UC6)
- R17 (directed, #668 as R16; design Section identifiers "Heading text is how a section is rendered, not its identity") The same id finds the same section after its heading text is reworded. (UC6)
- R18 (induced, UC6.2; revised by the Council 2026-12-14, P4) An address that no section of the file matches finds nothing, and the answer says so in a way that is reported differently from an empty section and from an ambiguous address. (UC6)
- R19 (approved, the Council 2026-12-14, Q6 O15: "Return the first section that declares the id, and keep reporting the duplicate."; narrowed by P4: "it returns the first section only for a true duplicate under one parent") An id declared twice under one parent finds the first section that declares it, and the duplicate stays reported in the model. (UC6.3)
- R62 (induced, the code: the parser reports the second declaration as a duplicate and gives that section no id; the Council 2026-12-17, #738 Q20: "the parser gives a second declaration under the same parent no id"; added 2026-12-17 on the cold judge's finding that R19 read against K9, R23, and R57) A section that declares an id already declared under the same parent does not take it: it has no id in the model, so an address matches only the first section, and the duplicate stays reported (R5). (UC6.3)
- R24 (approved, the Council 2026-12-14, P4) An address that matches sections under different parents finds nothing, and the answer says it is ambiguous and lists the full id path of each match. (UC6.4)
- R39 (approved, the Council 2026-12-16, #696 Q33 O32: "Widen D10 in #696"; its option text: "Treat an AGENTS.md/CLAUDE.md that opts in with the front-matter key as always-loaded too, so it takes plugin ids. enhance adds the key to its front matter. This changes the language design and parser in this PR."; widens R15, whose "with no frontmatter ... with the comment form" and G2's "opts in with the comment form" name the case first built, and the scope R29 gives such a file) An `AGENTS.md` or `CLAUDE.md` that opens with frontmatter and opts in with the language's key is read into the same model as one that opts in with the comment form, is in the always-loaded profile, and its plugin sections may carry a namespace (K10, R27). (UC2, UC6, UC7)
- R40 (induced, the Council 2026-12-16, #696 Q34 O30: "Fix in #696"; R16; the Oracle's finding on #696: buddy-agent-harness's managed region at the end of `AGENTS.md`; refined 2026-12-16 by code-controller's fixes of #696 (commits d5640fd46..9fbbea721), which widen it to any such region; revised 2026-12-16 by code-controller's fixes of #696 after the Oracle's second review (commits 7d6140d7b..77d42da95, findings N1 to N6); managed region defined 2026-12-17 on the cold judge's finding, evidence: the parser's managed-region match; literal form left out 2026-12-17 on the third cold judge's finding (V7), as the form is the other tool's; the last clause reworded 2026-12-17 on the fourth cold judge's finding, meaning unchanged, evidence: the parser's spec, a last section whose own body is such a region) A section's range ends before a trailing managed region instead of absorbing it, in the always-loaded profile only (an `AGENTS.md` or `CLAUDE.md` that opts in). A managed region is a begin comment and a later end comment of the same name, in the form another tool (buddy-agent-harness) writes around the text it manages; a begin comment with no matching end comment ends nothing. Only a region that begins after the last heading counts, so no heading is dropped, and a heading inside it is not a section. Every consecutive trailing region is excluded; when text lies between two regions, only the later one is trailing. The last section before such a region has the range and text it would have without it, and this holds even when the region is all of that section's body: the region is still cut. Each excluded region is reported as an informational problem that fails no check, so the cut is visible (instruction-check R16). (UC6)

**Problems reported in the model** (UC3)

- R4 (directed, #657 "an edge that names a missing section comes back unresolved, for a check to report") An edge that
  names a missing section comes back unresolved in the model, and the file still parses. (UC3)
- R5 (directed, #657 and design D3 "duplicate ids ... reported in the model, not parse failures"; scoped per parent by the Council 2026-12-14, P1: "Two sections with the same id under the same parent are still `duplicate-id`") An id declared on two sections under the same nearest ancestor with an id, or under the file root, is reported in the model as a duplicate, and the file still parses. (UC3)
- R6 (induced, design Dependency edges, UC3.1; revised by the Council 2026-12-14, P3) An edge to a section of another opted-in file is resolved against that file's declared sections by address (K9). (UC3)
- R14 (induced, design D8; revised by the Council 2026-12-14, P2; revised by the Council 2026-12-17, #738 Q13 O27: "Q13: O27." to the outcome, the literal syntax left to the design (D8); the no-lookup clause added 2026-12-17 on the third cold judge's finding, evidence: K6 and the edge resolver, which leaves a reference edge unchecked with no lookup) A `depends` item that names a reference (a name, with an address when it has one) is read as a reference edge:
  the model gives the reference name, and the address when there is one, never a file path, and the model does not resolve it
  against a file path; resolving it is left to a lookup by name that the caller supplies, as the lookup of a section in
  another file is, and without such a lookup the edge is neither resolved nor unresolved (K6, N7). An invalid address after `#` is still reported as an invalid target. (UC3)
- R22 (approved, the Council 2026-12-14, P3: "it names a section when it matches exactly one. No relative syntax.") An edge to `#address` or `path#address` is resolved when its address matches exactly one section of the target file, and is unresolved as missing when it matches none. (UC3)
- R23 (approved, the Council 2026-12-14, P4) An edge whose address matches more than one section is reported in the model as unresolved with the reason ambiguous, with the full id path of each match, and the file still parses. (UC3.4)
- R63 (induced, UC3.2 and UC3.3, which no criterion covered; added 2026-12-17 on the fourth cold judge's finding (C6), evidence: K6's file-edge rule and the edge resolver's missing-file outcome) An edge to a section of another file that did not opt in is unresolved, and an edge whose target file is missing, or is a folder and not a file, is unresolved as an edge to a missing file. (UC3.2, UC3.3)

**Leniency** (UC4)

- R7 (directed, #657 "an annotation with a key the parser does not know is kept in the model, and the file still
  parses") An annotation with a key the reader does not know is kept in the model, and the file still parses. (UC4)
- R8 (directed, design D3) A comment that is not an annotation is skipped, and the file still parses. (UC4)
- R9 (directed, design D4) Reserved syntax is read as plain text, and the file still parses. (UC4)

**Scoped ids** (UC1, UC3, UC6)

- R20 (approved, the Council 2026-12-14, P1) The same id declared on sections under different parents is not a duplicate, and each such section keeps its own id. (UC1, UC3)
- R21 (approved, the Council 2026-12-14, P2 and P5: "each section in the model gains its id path, and the JSON Schema gains it (additive)"; overridden in part by R53, which broke "a model valid before stays valid" (the Council 2026-12-17, #738 Q21 O46: "Q21: O46.")) Each section of the model with an id carries its id path (K8), which skips ancestors that have no id, and the published JSON Schema describes it as an addition: a model valid before stays valid. (UC1)
- R25 (retired, the Council 2026-12-17, #738 Q21 O46: "Q21: O46, and retire R25 (since R53 no file valid before opts in, so it cannot hold)"; was approved, the Council 2026-12-14, "every file and every edge that is valid today stays valid and resolves to the same section") Every file and every edge that was valid before ids were scoped stays valid and resolves to the same section. (UC1, UC3, UC6)
- R26 (induced, from the code of the #681 change: the edge's `id` field holds the address as written; Council 2026-12-14, P3) For each edge to a section, the model gives the address as the file wrote it, a bare id or a longer id path, so a caller can tell which section the author meant and report it back in the author's own words. (UC3)

**Namespaces in the always-loaded profile** (UC1, UC3, UC6, UC7, UC8)

- R27 (approved, the Council 2026-12-14, Q1: "In the AGENTS.md profile only, an id may carry a 'plugin:' prefix"; design D10) In the always-loaded profile, a section id may carry a namespace (K10), and it is unique with its namespace: the same bare id under different namespaces under one parent is not a duplicate. (UC7, UC3)
- R28 (approved, the Council 2026-12-14, Q1: "an address may leave it out when only one section matches"; amended by the Council 2026-12-14, Q1 O3, "Exact match wins": "An address that equals a section's full id path names that section, even when others match with the namespace left out. `delegation` names the owner's own section. Amends R28 for namespaces only; the D9 nesting case stays ambiguous."; design D10) In the always-loaded profile, an address that equals a section's full id path names that section, even when other sections match it with the namespace left out, so `delegation` names the owner's own section and not `buddy-agent-harness:delegation`. Otherwise an address that leaves out the namespace names a section when exactly one section matches, and finds nothing as ambiguous, as R24 says, when more than one matches. (UC6, UC6.5, UC6.6, UC6.7)
- R29 (approved, the Council 2026-12-14, Q1: "In the AGENTS.md profile only"; design D10 "The core and the skill profile keep D9: they have no namespaces") In a file of the core or the skill profile, an id with a namespace is not a valid id and stays reported as one. (UC1, UC3, UC7.2)
- R30 (approved, the Council 2026-12-14, Q1, with R25; overridden in part by R53, which broke "stays valid" (the Council 2026-12-17, #738 Q21 O46: "Q21: O46.")) Every file and every edge that was valid before namespaces stays valid and resolves to the same section, and the published JSON Schema describes a namespace as an addition. (UC1, UC3, UC6, UC7)
- R31 (directed, #688 "A tool reads the namespace to learn which plugin claims a section"; design D10) In the always-loaded profile, the model gives each section's namespace apart from its bare id, and the section the finder returns gives its namespace apart from its bare id; a section whose id has no namespace gives none. (UC8, UC8.1)

**Tagged annotations and entries** (UC2, UC4, UC5, UC9)

- R41 (directed, #726 Q40/Q50 O83/Q51 O89 "A comment without the tag is never an annotation, so another tool's comment such as `<!-- toc: false -->` never changes a file's model"; revised by the Council 2026-12-17, #738 Q13 O27: "Q13: O27." to the outcome, the literal syntax left to the design) A comment is an annotation only when it carries the language's tag; a comment without the tag, and the keys it holds, leaves the model as if the comment were absent. (UC4.1, UC4.3)
- R42 (directed, #726 Q39 O58 "An annotation goes after what it describes: on the line right after a heading or a paragraph, and for a list item on its own indented line at the end of the item"; heading placement amended 2026-12-17, the Council #660 Q70 O143 "Reopen Q38 and Q39 now. Change the parser's placement rule and format's blank-line rule in #660, before shipping."; override: the words "on the line right after a heading" no longer hold for a heading; evidence: Prettier 3.10.3 writes a blank line between a heading and the comment after it, after which the earlier rule read no annotation. A paragraph's and a list item's placement are unchanged; revised by the Council 2026-12-17, #731 Q4 O8: "ok" (the recommended option)) An annotation describes what it follows: the heading it comes after (R58 says where), the paragraph it comes right after, and for a list item the entry whose own indented line at its end it is. (UC9)
- R43 (induced, #726 Q39 O58 names where an annotation goes and not what a misplaced one does; the Oracle's reconcile finding F16: a tagged comment is ours, and dropping it unseen hides a misplaced `depends`; R41; wording fixed 2026-12-17, the cold judge's finding, meaning unchanged; the front matter sentence from second-round finding F31, evidence: R33 puts the opt-in in front matter, so such a comment is not the opt-in comment either; last clause reworded 2026-12-17 on the fourth cold judge's finding, to the outcome its first sentence gives, meaning unchanged) A tagged comment that follows none of these describes nothing: it is skipped from the model, since it describes no heading or entry, and the file still parses; `instruction check` reports it (instruction-check R21). This holds as well in a file that opts in through front matter (R33), for a tagged comment before the first heading: it follows no heading, so it describes nothing, is skipped from the model, and is reported by the check. (UC9.4)
- R44 (directed, #726 Q43 and Q47 O77 "A paragraph or list item (an entry) takes `id` and `depends` from its annotation") An entry takes `id` and `depends` from its annotation, and the model holds it with its id, its section, and its edges. (UC9)
- R45 (retired, changed by the Council 2026-12-16, #726 Q59 O114 "Confirm the widening": an entry id is unique among all entries that share an address prefix, not within its section; replaced by R56) An entry id is unique within its section, may contain `.`, and is found by the address `#<section path>/<entry id>` (K13). Two entries of one section with the same id are reported in the model as a duplicate, and the file still parses. (UC9, UC9.1)
- R46 (induced, #726 Q43 and Q47 O77 "like a nested section", R5; agent decision) An entry id equal to the id of a section nested under the same parent is reported in the model as a duplicate. (UC9.2)
- R47 (approved, K10, R29; #726 agent decision "entry ids take no namespace"; approved, the Council 2026-12-17, #738 Q23 O53: "Q23: O53, and relabel R47 too."; was induced) An entry id takes no namespace: the namespace goes only on the first id of an id path, as K10 says. An entry id with a namespace is not a valid id and is reported as one. (UC9)
- R48 (directed, #726 Q43 and Q47 O77 "An entry's `depends` makes edges from that entry") Each item of an entry's `depends` is an edge from that entry, resolved and reported as a section's edge is (R4, R22, R23): a missing target is unresolved, and an address that matches more than one section or entry is ambiguous. (UC9.3)
- R49 (approved, the Council 2026-12-16, #726 Q59 O114 "Confirm the widening": an entry in a section with no id borrows the nearest ancestor with an id, or the file root, and two entries that would get the same address are a duplicate; first assumed, UC9.5, agent decision) An entry in a section with no id takes its address from the nearest enclosing section with an id, or the file root, and two entries that would get the same address are a duplicate (R56). (UC9.5)
- R50 (directed, #726 Q46 O75 "Every bare key belongs to the language, now and later. Another tool prefixes its keys with its name, such as `sdd.state`.") The model keeps an annotation's bare key the reader does not know, as R7 says, and keeps a prefixed key (K14) as another tool's key that no check calls unknown. (UC4.4)
- R51 (directed, #726 Q45 "Before the first heading, the comment is `<!-- ail [version][; entries] -->`... The bare version is allowed only there. A file without front matter opts in only when the version is there."; "entries" there are keys, by the Council 2026-12-16, #726 Q58 O112; revised by the Council 2026-12-17, #731 Q4 O8: "ok" (the recommended option); revised by the Council 2026-12-17, #738 Q13 O27: "Q13: O27." to the outcome, the literal syntax left to the design) The annotation before the first heading may carry a version and keys (K16); a bare version anywhere else is not read, and a file with no front matter opts in as R33 says. (UC2, UC5)
- R52 (directed, #726 Q48 O96 "`metadata.ail: \"1.0\"` and `metadata.ail.depends: \"...\"`, as flat string keys, since the Agent Skills specification makes `metadata` a map from strings to strings"; revised by the Council 2026-12-17, #738 Q13 O27: "Q13: O27." to the outcome, the literal syntax left to the design; revised again by the Council 2026-12-17, #738 Q26 O58: "Q26: O58.", which leaves where in the front matter the keys go to the design) A file with front matter declares its opt-in and its file-wide edges in its front matter as flat string keys, at the place the design's D6 writes them, and the file-wide edges key replaces the earlier file-wide one. The rule that the comment form stops counting in a file with front matter stays (R33). (UC2, UC5)
- R53 (directed, #726 Q53 "don't need to consider backward compatibility", replacing the issue's Q41; revised by the Council 2026-12-17, #738 Q13 O27: "Q13: O27." to the outcome, the literal syntax left to the design; old forms named by reference 2026-12-17 on the cold judge's finding, meaning unchanged) The untagged opt-in forms that came before the tag, the untagged comment and the untagged front matter key that K2 and UC4.5 name, are not read at all: a file that declares only those does not opt in, and nothing warns that they are deprecated or falls back to them. (UC4.5)
- R56 (approved, the Council 2026-12-16, #726 Q59 O114 "Confirm the widening": "an entry id is unique among all entries that share an address prefix; an entry in a section with no id borrows the nearest ancestor with an id (or the file root), and two entries that would get the same address are a duplicate"; replaces R45; first, #726 Q43 and Q47 O77 "Ids may contain `.`, so `UC7.1` is valid."; revised by the Council 2026-12-17, #738 Q13 O27: "Q13: O27." to the outcome, the literal syntax left to the design) An entry id is unique among all the entries that share an address prefix, may contain a dot, and the entry is found by its entry address (K13). Two entries that would get the same address are reported in the model as a duplicate, and the file still parses. (UC9, UC9.1, UC9.5)
- R57 (approved, the Council 2026-12-16, #726 Q57 O109 "Yes, with its range": "`instruction find` and the library find call (`findInstructionSection`) return an entry like a section: its source range (the paragraph's lines, or the whole list item) and its text. The model gives each entry a source range. Find and edge resolution agree on what an address matches, so an address that is ambiguous for an edge is ambiguous for find too.") The library find call returns, for an address that names an entry, the entry's source range and text, as it does for a section, and the model gives each entry a source range. A lookup and an edge match the same set for an address: an address that is ambiguous for an edge, by R23, is ambiguous for the lookup, and an address no section or entry matches finds nothing. (UC9, UC9.6, UC9.7)
- R58 (induced, R42; the Oracle's reconcile finding F20: "R42 placement is exact"; amended 2026-12-17, R42's override; the list item's blank line from second-round finding F33, evidence: R42's two placements, one per kind of entry) A heading's annotation is on the first non-blank line after the heading, and a form with no blank line and a form with blank lines between read the same. An annotation describes a paragraph only when it follows a paragraph, not a table, a code block, or any other block; and a list item only when it is the item's own indented line at the item's end. A paragraph's annotation is the line right after the paragraph, with no blank line between; a list item's annotation is its own indented line at the item's end, and a blank line may come before it when the item is loose. An annotation anywhere else describes nothing, as R43 says. (UC9, UC9.4, UC9.8)
- R61 (induced, R42; the judge's finding, 2026-12-17, evidence: instruction-format R27 relies on it, split from R42, which it was appended to) Tagged comments on consecutive lines (no blank line between them) from where an element's annotation begins (R42, R58: a heading's first non-blank line, the line right after a paragraph, the line at the end of a list item) all annotate that same element, and a comment without the tag among them is skipped, not a stop. (UC9)
- R59 (induced, K13, R45 words "Ids may contain `.`, so `UC7.1` is valid"; the Oracle's reconcile finding F20: an entry id follows a grammar; evidence: the code (commit a703639e8) and this criterion's own examples; reworded 2026-12-17 on the cold judge's finding to cite the design's grammar, as the Council's #738 Q13 O27 and Q14 O29 leave syntax to the design) An entry id is valid when it follows the entry id grammar of the design's Section identifiers: `UC7.1` is valid; `UC.`, `.UC`, `a..b` and `7.1` are not. An entry id that is not valid is reported in the model as an id that is not valid, and the file still parses. (UC9)
- R60 (approved, the Council 2026-12-16, #726 Q58 O112 "entries + keys": "the model field is `entries` (type `InstructionEntry`). One `key: value` part of an annotation is a 'key' (model field `keys`, type `InstructionKey`)... This renames the model field published in 2.28.0 as `entries` (key-value parts) to `keys`, a breaking change the experimental status allows; the changeset states it."; revised by the Council 2026-12-17, #731 Q5 O9: "ok" (the recommended option)) The model and its published JSON Schema name an annotation's `key: value` parts `keys` and an annotated paragraph or list item `entries`; a consumer written for the field `entries` as key-value parts of 2.28.0 breaks, and the change says so. (UC1, UC4, UC9)
- R54 (retired, the Council 2026-12-17, #738 Q22 O50: "Q22: O50."; R13 holds the lasting outcome; was directed, the issue's done-when "Every example in the language design parses to the same model in the tagged form as in today's untagged form") Every example in the design parses, in its tagged form, to the same model that its untagged form gave before this change, and an entry's id is found by its address (R57). (UC1, UC4, UC9)
- R55 (induced, R21, R10; #726 Q43 and Q47 O77; revised for the Council 2026-12-16, #726 Q57 O109 (each entry has a source range) and Q58 O112 (R60 breaks a published field name); revised 2026-12-17 on the cold judge's finding, to agree with R21 and R30 after #738 Q21 O46; exception reworded as an outcome 2026-12-17 on the cold judge's finding, meaning unchanged) The published JSON Schema describes an entry, its id, its edges and its source range, and validates every model with entries; a model valid before stays valid, with two exceptions: a model written before the field rename of R60 no longer validates, and a file that opted in only through an untagged form (R53) no longer gives a model. (UC1, UC9)

**Schema and examples** (UC1, UC2, UC3, UC4)

- R10 (directed, #657 "The JSON Schema validates every resulting model") The published JSON Schema validates every model
  the reader returns, including those of the cases in R4, R5, and R7 to R9. (UC1, UC2, UC3, UC4)
- R11 (retired, the Council chose O2: the design shows no model for its examples, so "the model it shows" could not fail; replaced by R13, evidence: the Oracle's thin finding on R11) Every slice-1 example in the
  design document reads to the model it shows. (UC1, UC2, UC3, UC4)
- R13 (approved, the Council chose O2, "Every slice-1 example in the design parses, and the tests record the model it gives, reading the examples from the design document itself.") Every slice-1 example in the design parses, and the tests record the model it gives, reading the examples from the design document itself. (UC1, UC2, UC3, UC4)

## Open questions

None.

## References

- [Agent instruction language](../../../../../docs/agent-instruction-language.md): the grammar, opt-in forms, the
  intermediate model, decisions D1 to D10 (D9: scoped section ids, [#681](https://github.com/cyber-uni/cyber-agentkit/issues/681); D10: a plugin namespace in the always-loaded profile), and Delivery. This spec states outcomes and does not copy it.
- Issue [#726](https://github.com/cyber-uni/cyber-agentkit/issues/726) under epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654): the tag `ail`, entries, and prefixed keys (the Council 2026-12-16). Its syntax is held by the design (D4 and D6 are amended 2026-12-16), by the Council 2026-12-17, #738 Q14 O29: "Q14: O29.".
- Issue [#657](https://github.com/cyber-uni/cyber-agentkit/issues/657) under epic
  [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), which the Council approved.
- Research: skipped, the Council approved the design document (epic #654), which holds the prior art and decisions.
- [skill-design/test](../skill-design/test/README.md): its hashing is not changed here (N3,
  [#662](https://github.com/cyber-uni/cyber-agentkit/issues/662)).
