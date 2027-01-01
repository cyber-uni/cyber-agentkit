---
spec-type: behavioral
metadata:
  ail: "0.1"
  ail.imports.resolve: ../resolve/README.md
  ail.imports.write: ../write/README.md
  ail.imports.skill-design: ../../skill-design/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
  ail.imports.reference-load: ../../../../skills/reference/references/load.md
---

# reference/formats — a name can be answered by a file that is not Markdown

Part of [reference](../README.md). Its What, key terms, actors, adapters, names, and output contract apply here;
IDs are shared across the parent and its children.

Some instructions are data, not prose: a JSON map of checks, a YAML table of labels. A skill that loads one should get
the file as written, from the same tiers, by the same name.

**Boundary.** A reference is a document fetched by name and layered across tiers. The open Agent Skills specification
names `scripts/`, `references/`, and `assets/` as skill folders (agentskills.io/specification): it calls `references/`
additional documentation an agent reads when needed, with no format restriction, and `assets/` static resources a skill
points to by path, data files such as lookup tables and schemas among them. This capability reads only the `references/`
folder and the tiers. It never reads `assets/`; [asset](../../asset/README.md) manages those files and resolves them by
name.

**Non-goals (this child):**

- **N10** (derived) Merging inside a TOML or text file. Only JSON and YAML files merge, key by key.
  <!-- ail from: ../../../../src/references/reference-data-merge.ts -->
- **N11** (approved) Creating or editing a non-Markdown reference through `create`; an author writes the file by hand, and a
  customizer generates one with `customize` (UC18).
  <!-- ail from: cyber-agentkit#744; sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N12** (derived) Validating the content against a schema. A JSON or YAML file is parsed only to merge it; the answer is text.
  <!-- ail from: ../../../../src/references/reference-data-merge.ts -->

**Key terms:**

- **K29** (assumed) **format**: the kind of a reference file: `markdown`, `json`, `yaml`, `toml`, or `txt`.
  <!-- ail -->
- **K31** (assumed) **metadata file**: a file beside a non-Markdown contribution that carries its description and picks, and a
  generated document's record of its sources and request. It has no body. It is never a reference itself.
  <!-- ail -->

## Use Cases

### **UC13** — Load a reference that is not Markdown (A1.1, A5.1, A6.1)

<!-- ail from: reference-load -->

(derived)

- **Trigger:** a consumer names a reference that a tier holds as a non-Markdown file, such as `<name>.json`.
- **Entry points:** Skill: Load mode. Code: `reference load <name>`; `loadReference`; the same for `where`, `list`,
  `search`, `check`.
- **Inputs:** a name, as for any reference.
- **Outcome:** the highest tier holding the name answers with its file as written, or, where R305 says so, with its data
  merged over what is below it; status `found`, format reported.
  Markdown behavior is unchanged.
- **Success:** the highest tier holding the name answers, status `found`, with the format reported.
- **Extensions:**
  - **UC13.1** (assumed) One folder holds several formats of a name: one answers; each other is ignored with a warning.
    <!-- ail -->
  - **UC13.2** (assumed) Contributions differ in format across tiers: a non-Markdown contribution replaces everything below it, unless R305 merges it. A
    Markdown contribution above it is ignored with a warning, except a `merge: remove`, which turns the name off.
    <!-- ail -->
  - **UC13.3** (assumed) Several non-Markdown contributions: the highest answers whole and those below are shadowed, unless R305 merges them.
    <!-- ail -->
  - **UC13.5** (assumed) A non-Markdown file has no frontmatter: its description comes from a companion metadata file (K31). With
    none, it lists with an empty description.
    <!-- ail -->
  - **UC13.6** (assumed) The skill's default may be non-Markdown: `references/<name>.default.json`.
    <!-- ail -->
  - **UC13.7** (assumed) A customizer customizes a non-Markdown name (UC18): the generator writes a document in the format of
    the one it was generated from: a whole one, or, for a JSON or YAML name that R305 merges, only the keys that change. Its picks, sources, and
    request go in its metadata file (K31), and it goes stale as K26 says.
    <!-- ail -->
  - **UC13.8** (assumed) A non-Markdown name has no project sections (UC1.17): a Markdown project section found for it is not
    delivered, and neither is a non-Markdown file in a project folder; each is warned about.
    <!-- ail -->
  - **UC13.9** (assumed) A customizer picks for a non-Markdown name (UC9): the pick is recorded in a metadata file. The steps' JSON
    or YAML files merge as R305 says; otherwise the top step's file answers whole.
    <!-- ail -->

## Criteria

**Loading**

- **R65** (derived) A non-Markdown name is answered in every tier but `project`, whose sections are Markdown only (R99); the
  content is the file's text unchanged, except where R305 merges it. A metadata file (K31) never answers a name.
  <!-- ail from: UC13 -->
- **R66** (derived) A result reports its `format` (K29).
  <!-- ail from: UC13 -->
- **R67** (derived) Several files for a name in one folder: the first in this order answers, and each other one is ignored with a warning: Markdown, JSON, YAML, TOML, text.
  <!-- ail from: resolve#UC1.6, UC13.1 -->
- **R68** (derived) The highest non-Markdown contribution replaces all below it, unless R305 merges it. A Markdown contribution above it
  is not used and is warned about, unless it is `merge: remove`.
  <!-- ail from: UC13.2, UC13.3 -->
- **R71** (derived) Markdown output is unchanged for every name that no non-Markdown file answers.
  <!-- ail from: UC13 -->
- **R72** (derived) No reference command takes a path in place of a reference's name, and none answers a name from an `assets/` folder.
  <!-- ail from: UC13 -->
- **R306** (derived) A non-Markdown name's description comes from its metadata file (K31); with none, it is listed with an empty one.
  <!-- ail from: UC13.5 -->

**Merging**

- **R305** (derived) A JSON or YAML contribution is laid over the one right below it, key by key, when it says it builds on something, with an `extends` in its
  metadata file, or when a written `extends` lists it above that one, and both have the same format. A mapping merges into a
  mapping, any other value replaces the one below it, and an empty value (`null`) takes the key out. Comments in the files
  do not survive. Where one of the two cannot be read as a mapping, the upper one answers whole, with a warning. A TOML or text file
  that builds on something answers whole, with a warning.
  <!-- ail from: UC13.2, UC13.3, UC13.9 -->
- **R307** (derived) A pick for a non-Markdown name can be a metadata file alone. It orders the stack and adds no content of its own.
  <!-- ail from: UC13.9 -->

**Writing**

- **R92** (derived) `customize` with a request for a non-Markdown name writes the body it is given as the
  name's file, in the name's format: a whole document, or, for a JSON or YAML name that R305 merges, only the keys that change. It
  records its picks, sources with installed versions, and request in the metadata file. It goes stale as usual (K26).
  <!-- ail from: UC13.7 -->
- **R95** (derived) `delete` on a non-Markdown name leaves no orphan metadata file behind.
  <!-- ail from: UC13, write#UC11 -->

## Open questions

None.
