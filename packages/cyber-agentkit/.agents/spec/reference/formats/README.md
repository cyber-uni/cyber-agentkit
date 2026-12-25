---
spec-type: behavioral
metadata:
  ail: "1.0"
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

- **N10** (induced) Merging inside a TOML or text file. Only JSON and YAML files merge, key by key.
  <!-- ail sdd.from: ../../../../src/references/reference-data-merge.ts -->
- **N11** (approved) Creating or editing a non-Markdown reference through `create`; an author writes the file by hand, and a
  customizer generates one with `customize` (UC18).
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N12** (induced) Validating the content against a schema. A JSON or YAML file is parsed only to merge it; the answer is text.
  <!-- ail sdd.from: ../../../../src/references/reference-data-merge.ts -->

**Key terms:**

- **K29** (assumed) **format**: the kind of a reference file: `markdown`, `json`, `yaml`, `toml`, or `txt`.
  <!-- ail -->
- **K31** (assumed) **metadata file**: a file beside a non-Markdown contribution that carries its description and picks, and a
  generated document's record of its sources and request. It has no body. It is never a reference itself.
  <!-- ail -->

## Use Cases

### **UC13** (induced) — Load a reference that is not Markdown (A1.1, A5.1, A6.1)

<!-- ail sdd.from: reference-load -->

- **Trigger:** a consumer names a reference that a tier holds as a non-Markdown file, such as `<name>.json`.
- **Entry points:** Skill: Load mode. Code: `reference load <name>`; `loadReference`; the same for `where`, `list`,
  `search`, `check`.
- **Inputs:** a name, as for any reference.
- **Outcome:** the highest tier holding the name answers with its file as written, status `found`, format reported.
  Markdown behavior is unchanged.
- **Success:** the highest tier holding the name answers with the file as written, status `found`, and the format reported.
- **Extensions:**
  - **UC13.1** (assumed) One folder holds several formats of a name: one answers; each other is ignored with a warning.
    <!-- ail -->
  - **UC13.2** (assumed) Contributions differ in format across tiers: a non-Markdown contribution replaces everything below it. A
    Markdown contribution above it is ignored with a warning, except a `merge: remove`, which turns the name off.
    <!-- ail -->
  - **UC13.3** (assumed) Several non-Markdown contributions: the highest answers whole; those below are shadowed.
    <!-- ail -->
  - **UC13.5** (assumed) A non-Markdown file has no frontmatter: its description comes from a companion metadata file (K31). With
    none, it lists with an empty description.
    <!-- ail -->
  - **UC13.6** (assumed) The skill's default may be non-Markdown: `references/<name>.default.json`.
    <!-- ail -->
  - **UC13.7** (assumed) A customizer customizes a non-Markdown name (UC18): the generator writes a whole document in the format of
    the one it was generated from, never a delta. Its picks, sources, and
    request go in its metadata file (K31), and it goes stale as K26 says.
    <!-- ail -->
  - **UC13.8** (assumed) A non-Markdown name has no project sections (UC1.17): a Markdown project section found for it is not
    delivered, and neither is a non-Markdown file in a project folder; each is warned about.
    <!-- ail -->
  - **UC13.9** (assumed) A customizer picks for a non-Markdown name (UC9): the pick is recorded in a metadata file. Nothing merges,
    so the top step's file answers whole.
    <!-- ail -->

## Criteria

- **R65** (induced) A non-Markdown name is answered in every tier but `project`, whose sections are Markdown only (R99); the
  content is the file's text unchanged. A metadata file (K31) never answers a name.
  <!-- ail sdd.from: UC13 -->
- **R66** (induced) A result reports its `format` (K29).
  <!-- ail sdd.from: UC13 -->
- **R67** (induced) Two files for a name in one folder: one answers, the other is warned about.
  <!-- ail sdd.from: resolve#UC1.6, UC13.1 -->
- **R68** (induced) The highest non-Markdown contribution replaces all below it. A Markdown contribution above it
  is not used and is warned about, unless it is `merge: remove`.
  <!-- ail sdd.from: UC13.2, UC13.3 -->
- **R92** (induced) `customize` with a request for a non-Markdown name writes the whole document, never a delta, and
  records its picks, sources with installed versions, and request in the metadata file. It goes stale as usual (K26).
  <!-- ail sdd.from: UC13.7 -->
- **R95** (induced) `delete` on a non-Markdown name leaves no orphan metadata file behind.
  <!-- ail sdd.from: UC13, write#UC11 -->
- **R71** (induced) Markdown output is unchanged for every name that no non-Markdown file answers.
  <!-- ail sdd.from: UC13 -->
- **R72** (induced) No reference command reads an `assets/` folder or accepts a path.
  <!-- ail sdd.from: UC13 -->

## Open questions

None.
