---
metadata:
  ail: "1.0"
  ail.implements.reference: ./README.md
  ail.imports.reference-document: ../../../src/references/reference-document.ts
  ail.imports.reference-compose: ../../../src/references/reference-compose.ts
  ail.imports.resolve-reference: ../../../src/references/resolve-reference.ts
  ail.imports.canonical-composed-text: ../../../src/references/canonical-composed-text.ts
  ail.imports.reference-project-sections: ../../../src/references/reference-project-sections.ts
  ail.imports.reference-codes: ../../../src/references/reference-codes.ts
  ail.imports.reference-where: ../../../src/references/reference-where.ts
  ail.imports.reference-customize: ../../../src/references/reference-customize.ts
  ail.imports.reference-contribution: ../../../src/references/reference-contribution.ts
  ail.imports.create-reference: ../../../src/references/create-reference.ts
  ail.imports.reference-bundle: ../../../src/references/reference-bundle.ts
  ail.imports.reference-loads: ../../../src/references/reference-loads.ts
  ail.imports.reference-write-checks: ../../../src/references/reference-write-checks.ts
  ail.imports.reference-write: ../../../src/references/reference-write.ts
  ail.imports.reference-migrate: ../../../src/references/reference-migrate.ts
  ail.imports.reference-write-location: ../../../src/references/reference-write-location.ts
---

# Realization: reference

The realization of the [reference](README.md) design criteria the Council decided for #661 (2026-12-15): the composed
front matter of a name and the section ids that survive composition. The pieces are in `src/references/`: the section
composer (`reference-document.ts`) and the front matter composer (`reference-compose.ts`), which `resolve-reference.ts`
drives. They have no piece spec yet, so each edge ends in an integration test of the resolver, in
`src/references/reference-composed-front.test.ts`. The section composer tells an annotation comment by the instruction
parser's own annotation reader (`src/instruction-language/annotations.ts`), and reads the run of comments under a heading by
the parser's own rule (`src/instruction-language/heading-annotation-run.ts`), so composition and the parser agree (R171). R177 has no edge: the waiver is not built, and R173 no longer names it.

The `where` criteria R203 to R213 and the package plugin criteria R214 to R217 (#747) end in tests of `where` (`reference-where.ts`), its command, and the project sections reader (`reference-project-sections.ts`), which have no piece spec yet either.

## R170

- **R170.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R171: a layered reference keeps a section id after its heading, one blank line between`.
  <!-- ail sdd.from: reference-document -->
- **R170.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170: a section only a higher layer holds, and a replaced one, carry their own id`.
  <!-- ail sdd.from: reference-document -->
- **R170.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R173: a section nested under a matched parent keeps its id when an override patches its text`.
  <!-- ail sdd.from: reference-document -->
- **R170.4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R173: a section two levels under a matched parent keeps its id, through a plugin-tier override too`.
  <!-- ail sdd.from: reference-document -->
- **R170.5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: an override that writes only depends keeps the lower id, and the instruction parser reads both`.
  <!-- ail sdd.from: reference-document -->

## R171

- **R171.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R171: a layered reference keeps a section id after its heading, one blank line between`.
  <!-- ail sdd.from: reference-document -->
- **R171.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: a section with an id and no text renders its id after the heading in the canonical form of format`.
  <!-- ail sdd.from: reference-document -->
- **R171.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173, R180: a depends-only comment and an id comment stay after the heading, as one comment`.
  <!-- ail sdd.from: reference-document -->
- **R171.4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: an open annotation key under the heading is kept through a patch, after the id as format writes it`.
  <!-- ail sdd.from: reference-document -->
- **R171.5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: a one-line comment the parser does not read as an annotation, and a merge marker, are not annotation comments`.
  <!-- ail sdd.from: reference-document -->
- **R171.6** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an annotation after a blank line under its heading is the section's own, and its id stays through a patch`.
  <!-- ail sdd.from: reference-document -->
- **R171.7** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a canonical file composed under a project patch layer stays canonical and keeps every section id`.
  <!-- ail sdd.from: reference-document -->
- **R171.8** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment over two lines is the section id, kept through a patch as the parser reads it`.
  <!-- ail sdd.from: reference-document -->
- **R171.9** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment with text after it is the section id, kept through a patch as written`.
  <!-- ail sdd.from: reference-document -->
- **R171.10** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an upper layer with an annotation of its own keeps only the id of a two-line or trailing-text lower one`.
  <!-- ail sdd.from: reference-document -->
- **R171.11** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment over more than one line in the run as the parser does, and the run after it`.
  <!-- ail sdd.from: reference-document -->
- **R171.12** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment with text after it in the run as the parser does, and the run after it`.
  <!-- ail sdd.from: reference-document -->

## R172

- **R172.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172, R173: an id comment then a merge marker reads both, and combine yields exactly one id comment`.
  <!-- ail sdd.from: reference-document -->
- **R172.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172: a marker then an id comment is read as well, and the id still follows the heading`.
  <!-- ail sdd.from: reference-document -->
- **R172.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172: a depends-only comment then a merge marker reads both, and the marker is no part of the result`.
  <!-- ail sdd.from: reference-document -->
- **R172.4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172, R182: blank lines before a marker or another tool's comment still let the annotation after them be read`.
  <!-- ail sdd.from: reference-document -->

## R173

- **R173.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: a patch with text and no id of its own keeps the lower id; an id of its own wins`.
  <!-- ail sdd.from: reference-document -->
- **R173.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172, R173: an id comment then a merge marker reads both, and combine yields exactly one id comment`.
  <!-- ail sdd.from: reference-document -->
- **R173.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: the joined-text notice stands before the section, never between a heading and its id`.
  <!-- ail sdd.from: reference-document -->
- **R173.4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R173: a section nested under a matched parent keeps its id when an override patches its text`.
  <!-- ail sdd.from: reference-document -->
- **R173.5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a depends-only comment is kept through a patch, and an own depends replaces it`.
  <!-- ail sdd.from: reference-document -->
- **R173.6** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: a nested section whose override carries its own id takes it, and a replace marker drops the lower id (R178)`.
  <!-- ail sdd.from: reference-document -->
- **R173.7** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: an override that writes only depends keeps the lower id, and the instruction parser reads both`.
  <!-- ail sdd.from: reference-document -->
- **R173.8** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes any annotation replaces the lower set, and the lower id stays`.
  <!-- ail sdd.from: reference-document -->
- **R173.9** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: combine sets the annotations as patch does, written as one comment`.
  <!-- ail sdd.from: reference-document -->
- **R173.10** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: a nested section an override patches keeps the lower id beside its own annotations`.
  <!-- ail sdd.from: reference-document -->
- **R173.11** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes no annotation keeps the lower set, as one comment in canonical form`.
  <!-- ail sdd.from: reference-document -->
- **R173.12** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an annotation after a blank line under its heading is the section's own, and its id stays through a patch`.
  <!-- ail sdd.from: reference-document -->
- **R173.13** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a canonical file composed under a project patch layer stays canonical and keeps every section id`.
  <!-- ail sdd.from: reference-document -->
- **R173.14** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment over two lines is the section id, kept through a patch as the parser reads it`.
  <!-- ail sdd.from: reference-document -->
- **R173.15** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment with text after it is the section id, kept through a patch as written`.
  <!-- ail sdd.from: reference-document -->
- **R173.16** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an upper layer with an annotation of its own keeps only the id of a two-line or trailing-text lower one`.
  <!-- ail sdd.from: reference-document -->

## R180

- **R180.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes any annotation replaces the lower set, and the lower id stays`.
  <!-- ail sdd.from: reference-document -->
- **R180.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: where the lower id shares a line with other keys, only the id is carried`.
  <!-- ail sdd.from: reference-document -->
- **R180.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: a lower id under an upper depends and open key composes to one canonical comment, the upper values winning`.
  <!-- ail sdd.from: reference-document -->
- **R180.4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes no annotation keeps the lower set, as one comment in canonical form`.
  <!-- ail sdd.from: reference-document -->
- **R180.5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173, R180: a depends-only comment and an id comment stay after the heading, as one comment`.
  <!-- ail sdd.from: reference-document -->
- **R180.6** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: an upper layer's annotation with text after it is kept as written, the lower id carried alone in canonical form`.
  <!-- ail sdd.from: reference-document -->
- **R180.7** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment with text after it is the section id, kept through a patch as written`.
  <!-- ail sdd.from: reference-document -->
- **R180.8** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an upper layer with an annotation of its own keeps only the id of a two-line or trailing-text lower one`.
  <!-- ail sdd.from: reference-document -->
- **R180.9** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: an upper patch with annotation comments and no text replaces the lower set, the lower id and text kept`.
  <!-- ail sdd.from: reference-document -->

## R174

- **R174.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R174: metadata merges one level deep, so an override keeps the opt-in it does not set`.
  <!-- ail sdd.from: reference-compose -->
- **R174.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R174: an override that sets the opt-in replaces it`.
  <!-- ail sdd.from: reference-compose -->

## R175

- **R175.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R175, UC1.23: a layer whose metadata is not a map contributes no keys and warns, and the rest is used`.
  <!-- ail sdd.from: reference-compose -->

## R176

- **R176.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R176: a layer with merge: replace composes over nothing, so the lower layers metadata is dropped`.
  <!-- ail sdd.from: reference-compose -->
- **R176.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R176: a layer with merge: remove drops the metadata below it, and a layer above it still adds its own`.
  <!-- ail sdd.from: reference-compose -->

## R178

- **R178.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R178: a replace marker takes only the id of its own layer, none from the layer below`.
  <!-- ail sdd.from: reference-document -->
- **R178.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170: a section only a higher layer holds, and a replaced one, carry their own id`.
  <!-- ail sdd.from: reference-document -->
- **R178.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: a nested section whose override carries its own id takes it, and a replace marker drops the lower id (R178)`.
  <!-- ail sdd.from: reference-document -->
- **R178.4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R178: a replace marker drops every lower annotation, open keys included, and keeps its own`.
  <!-- ail sdd.from: reference-document -->
- **R178.5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R178: an id comment that spans lines is kept alone and dropped under a replace marker, as a one-line one is`.
  <!-- ail sdd.from: reference-document -->

## R179

- **R179.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R179: a comment after body text is body text: composition gives no section an id or an edge`.
  <!-- ail sdd.from: reference-document -->

## R181

- **R181.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes no annotation keeps the lower set, as one comment in canonical form`.
  <!-- ail sdd.from: reference-document -->
- **R181.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes any annotation replaces the lower set, and the lower id stays`.
  <!-- ail sdd.from: reference-document -->
- **R181.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R181: a comment without the tag, such as a note, is plain section text and stays where it is`.
  <!-- ail sdd.from: reference-document -->
- **R181.4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R181: another tool's comment after a blank line, with no annotation after it, stays body text as written`.
  <!-- ail sdd.from: reference-document -->
- **R181.5** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
  <!-- ail sdd.from: reference-document -->

## R182

- **R182.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182: another tool's comment between the heading and the tagged annotation does not stop it being the section's own`.
  <!-- ail sdd.from: reference-document -->
- **R182.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182: another tool's comment stays between the heading and the annotation, in a section a layer never touched`.
  <!-- ail sdd.from: reference-document -->
- **R182.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172, R182: blank lines before a marker or another tool's comment still let the annotation after them be read`.
  <!-- ail sdd.from: reference-document -->
- **R182.4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182: another tool's comment over more than one line before an annotation does not stop it being the section's own`.
  <!-- ail sdd.from: reference-document -->
- **R182.5** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`, `src/instruction-language/heading-annotation-run.test.ts#E2`.
  <!-- ail sdd.from: reference-document -->
- **R182.6** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment over more than one line in the run as the parser does, and the run after it`.
  <!-- ail sdd.from: reference-document -->
- **R182.7** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment with text after it in the run as the parser does, and the run after it`.
  <!-- ail sdd.from: reference-document -->
- **R182.8** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182, R195: a comment without the tag in the run stays where it stood, and no blank line is added after the run`.
  <!-- ail sdd.from: reference-document -->
- **R182.9** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R192, R182: a blank line after another tool's comment over two lines does not end the run, and the run is written without it`.
  <!-- ail sdd.from: reference-document -->

## R183

- **R183.5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R183: a tool comment that opens the text of one layer joins the run another layer annotates`.
  <!-- ail sdd.from: reference-document -->
- **R183.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R181: another tool's comment after a blank line, with no annotation after it, stays body text as written`.
  <!-- ail sdd.from: reference-document -->
- **R183.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R183: another tool's comment over more than one line after a blank line, with no annotation after it, stays body text as written`.
  <!-- ail sdd.from: reference-document -->
- **R183.3** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R181, R183: keeps another tool's comment after a blank line, with no annotation after it, as text with the lines as written`.
  <!-- ail sdd.from: reference-document -->
- **R183.4** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
  <!-- ail sdd.from: reference-document -->

## R184

- **R184.1** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R171, R172, R184: writes an annotation that follows blank lines one blank line under the heading, the marker after it, and the source's spacing before the text`.
  <!-- ail sdd.from: reference-document -->
- **R184.2** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R182: moves another tool's comment before the annotation up with it, after a blank line too`.
  <!-- ail sdd.from: reference-document -->
- **R184.3** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R183: leaves another tool's comment after a blank line, with no annotation after it, as text after the marker`.
  <!-- ail sdd.from: reference-document -->
- **R184.4** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184: the step's marker takes the place of a marker the section holds among its annotation comments`.
  <!-- ail sdd.from: reference-document -->
- **R184.5** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
  <!-- ail sdd.from: reference-document -->
- **R184.6** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.
  <!-- ail sdd.from: reference-document -->
- **R184.7** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R195, R200: a chosen section keeps no blank line after its run when its source has none, through a step`.
  <!-- ail sdd.from: reference-document -->
- **R184.8** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R192: a blank line between two comments of a chosen section adds none before its text`.
  <!-- ail sdd.from: reference-document -->

## R185

- **R185.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R185: a comment indented four spaces under a heading is text: no id is read from it, and nothing moves`.
  <!-- ail sdd.from: reference-document -->
- **R185.2** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
  <!-- ail sdd.from: reference-document -->

## R186

- **R186.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: a marker after another tool's first comment with no annotation after it, on the next line, applies to nothing and is dropped`.
  <!-- ail sdd.from: reference-document -->
- **R186.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: a marker after another tool's first comment with no annotation after it, after a blank line, applies to nothing and is dropped`.
  <!-- ail sdd.from: reference-document -->
- **R186.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: a marker after body text applies to nothing and is dropped`.
  <!-- ail sdd.from: reference-document -->
- **R186.4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: no merge marker appears in the composed output, of one layer or of several`.
  <!-- ail sdd.from: reference-document -->
- **R186.5** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R172, R186: reads the first merge marker as the marker; a second one applies to nothing and is dropped, the run after it text`.
  <!-- ail sdd.from: reference-document -->
- **R186.6** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
  <!-- ail sdd.from: reference-document -->
- **R186.7** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: an unused marker before the first heading applies to nothing and is dropped`.
  <!-- ail sdd.from: reference-document -->
- **R186.8** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186, R187: an indented marker after a section's annotation is text that prints, and the annotation stays the section's own`.
  <!-- ail sdd.from: reference-document -->

## R187

- **R187.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R187: a merge marker indented four spaces or by a tab is text: it applies nothing and stays where it is`.
  <!-- ail sdd.from: reference-document -->
- **R187.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186, R187: an indented marker after a section's annotation is text that prints, and the annotation stays the section's own`.
  <!-- ail sdd.from: reference-document -->
- **R187.3** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
  <!-- ail sdd.from: reference-document -->
- **R187.4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R187, R195: an indented merge marker right after the run stays on the line after it, and prints`.
  <!-- ail sdd.from: reference-document -->
- **R187.5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R187: a section that holds only an indented marker is not empty: its text prints`.
  <!-- ail sdd.from: reference-document -->

## R190

- **R190.15** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R190: a key repeated within one layer is written twice in the composed comment`.
  <!-- ail sdd.from: reference-document -->
- **R190.16** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: a lower id under an upper depends and open key composes to one canonical comment, the upper values winning`.
  <!-- ail sdd.from: reference-document -->
- **R190.17** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes no annotation keeps the lower set, as one comment in canonical form`.
  <!-- ail sdd.from: reference-document -->
- **R190.18** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R194: a lone file with no merge marker is returned as written, its blank lines around the run included`.
  <!-- ail sdd.from: resolve-reference -->

## R191

- **R191.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: an upper layer's annotation with text after it is kept as written, the lower id carried alone in canonical form`.
  <!-- ail sdd.from: reference-document -->
- **R191.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment with text after it is the section id, kept through a patch as written`.
  <!-- ail sdd.from: reference-document -->
- **R191.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R191, R195: an upper annotation with text after it is still the run's layer, and its spacing after the run is kept`.
  <!-- ail sdd.from: reference-document -->
- **R191.4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R192, R191: an annotation with text after it and one after a blank line are both kept as written through a patch`.
  <!-- ail sdd.from: reference-document -->

## R192

- **R192.1** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
  <!-- ail sdd.from: reference-document -->
- **R192.2** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R192, R199: reads the run the same with or without blank lines around it, and records whether a blank line follows it`.
  <!-- ail sdd.from: reference-document -->
- **R192.3** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment over more than one line in the run as the parser does, and the run after it`.
  <!-- ail sdd.from: reference-document -->
- **R192.4** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171: stops reading the run of a heading at its end, so a comment further down is read as text`.
  <!-- ail sdd.from: reference-document -->
- **R192.5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R185: a comment indented four spaces under a heading is text: no id is read from it, and nothing moves`.
  <!-- ail sdd.from: reference-document -->
- **R192.6** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a depends comment after a blank line below an annotation is kept through a patch, as the parser reads it`.
  <!-- ail sdd.from: reference-document -->
- **R192.7** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R192, R182: a blank line after another tool's comment over two lines does not end the run, and the run is written without it`.
  <!-- ail sdd.from: reference-document -->
- **R192.8** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R192, R191: an annotation with text after it and one after a blank line are both kept as written through a patch`.
  <!-- ail sdd.from: reference-document -->
- **R192.9** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R192: a blank line between two comments of a chosen section adds none before its text`.
  <!-- ail sdd.from: reference-document -->

## R193

- **R193.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: a one-line comment the parser does not read as an annotation, and a merge marker, are not annotation comments`.
  <!-- ail sdd.from: reference-document -->
- **R193.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173, R180: a depends-only comment and an id comment stay after the heading, as one comment`.
  <!-- ail sdd.from: reference-document -->
- **R193.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: a comment without the tag is no annotation, so an upper layer that writes only one keeps the lower set`.
  <!-- ail sdd.from: reference-document -->
- **R193.4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: an open annotation key under the heading is kept through a patch, after the id as format writes it`.
  <!-- ail sdd.from: reference-document -->
- **R193.5** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E2`.
  <!-- ail sdd.from: reference-document -->

## R194

- **R194.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R194: a lone file with no merge marker is returned as written, its blank lines around the run included`.
  <!-- ail sdd.from: resolve-reference -->
- **R194.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R194: a lone file with front matter is returned as its body wrote it, the front matter left out`.
  <!-- ail sdd.from: resolve-reference -->

## R195

- **R195.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195: under combine, an upper layer with an annotation and text keeps its own spacing after the run, before the lower layer's text`.
  <!-- ail sdd.from: reference-document -->
- **R195.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195, R200: a section one layer holds gets one blank line after its heading, and none after its run when it had none`.
  <!-- ail sdd.from: reference-document -->
- **R195.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195: a blank line after the run is kept, and two or more become exactly one`.
  <!-- ail sdd.from: reference-document -->
- **R195.4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182, R195: a comment without the tag in the run stays where it stood, and no blank line is added after the run`.
  <!-- ail sdd.from: reference-document -->
- **R195.5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195: an upper layer that writes an annotation is the run's layer, so its spacing after the run is kept`.
  <!-- ail sdd.from: reference-document -->
- **R195.6** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195: an upper layer that writes no annotation keeps the lower run and the lower layer's spacing after it`.
  <!-- ail sdd.from: reference-document -->
- **R195.7** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R191, R195: an upper annotation with text after it is still the run's layer, and its spacing after the run is kept`.
  <!-- ail sdd.from: reference-document -->
- **R195.8** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R187, R195: an indented merge marker right after the run stays on the line after it, and prints`.
  <!-- ail sdd.from: reference-document -->
- **R195.9** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186, R187: an indented marker after a section's annotation is text that prints, and the annotation stays the section's own`.
  <!-- ail sdd.from: reference-document -->
- **R195.10** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R195, R200: a chosen section keeps no blank line after its run when its source has none, through a step`.
  <!-- ail sdd.from: reference-document -->
- **R195.11** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.
  <!-- ail sdd.from: reference-document -->

## R196

- **R196.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R196: the spacing after a run whose layer has no text comes from the layer whose text follows, under patch and combine`.
  <!-- ail sdd.from: reference-document -->
- **R196.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R196: an upper run with no text takes what the lower layer had after its own run, or one blank line when it has no run`.
  <!-- ail sdd.from: reference-document -->
- **R196.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R196: an upper run followed only by blank lines, then the next heading or the end of the file, counts as no text`.
  <!-- ail sdd.from: reference-document -->

## R197

- **R197.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R197: a run with no annotation right under the heading stays there, and keeps the spacing its source had`.
  <!-- ail sdd.from: reference-document -->

## R199

- **R199.1** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R192, R199: reads the run the same with or without blank lines around it, and records whether a blank line follows it`.
  <!-- ail sdd.from: reference-document -->
- **R199.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195, R200: a section one layer holds gets one blank line after its heading, and none after its run when it had none`.
  <!-- ail sdd.from: reference-document -->
- **R199.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.
  <!-- ail sdd.from: reference-document -->
- **R199.4** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
  <!-- ail sdd.from: reference-document -->

## R200

- **R200.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195, R200: a section one layer holds gets one blank line after its heading, and none after its run when it had none`.
  <!-- ail sdd.from: reference-document -->
- **R200.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.
  <!-- ail sdd.from: reference-document -->
- **R200.3** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R195, R200: a chosen section keeps no blank line after its run when its source has none, through a step`.
  <!-- ail sdd.from: reference-document -->
- **R200.4** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R171, R172, R184: writes an annotation that follows blank lines one blank line under the heading, the marker after it, and the source's spacing before the text`.
  <!-- ail sdd.from: reference-document -->

## R201

- **R201.6** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R201: a layered file is canonical however its own comment, its list items, and its opt-in are written`.
  <!-- ail sdd.from: canonical-composed-text -->
- **R201.4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R201: every pair of comment and text shapes composes to what format writes`.
  <!-- ail sdd.from: reference-document -->
- **R201.5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R201: the notice of a combined section stands before the file comment`.
  <!-- ail sdd.from: reference-document -->
- **R201.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a canonical file composed under a project patch layer stays canonical and keeps every section id`.
  <!-- ail sdd.from: reference-document -->
- **R201.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.
  <!-- ail sdd.from: reference-document -->
- **R201.3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: a lower id under an upper depends and open key composes to one canonical comment, the upper values winning`.
  <!-- ail sdd.from: reference-document -->

## R218

- **R218.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R218: two sections the layers give one id both keep it, with no warning, and format refuses the result`.
  <!-- ail sdd.from: reference-document -->

## R221

- **R221.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R221: an opt-in only a middle layer holds puts the composed text in canonical form`.
  <!-- ail sdd.from: resolve-reference -->
- **R221.2** (induced) resolver -> projects: integration test `src/references/reference-project-sections.test.ts` `R221: a managed opt-in alone leaves a project section spaced as written`.
  <!-- ail sdd.from: reference-project-sections -->
- **R221.3** (induced) resolver -> projects: integration test `src/references/reference-project-sections.test.ts` `R221: a project section that opts in itself is canonical once managed changes it`.
  <!-- ail sdd.from: reference-project-sections -->

## R222

- **R222.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R222: a text format refuses is given as composed, with the notice after the opt-in comment`.
  <!-- ail sdd.from: reference-document -->

## R219

- **R219.1** (induced) resolver -> legacy: integration test `src/references/reference-legacy.test.ts` `R219: reads merge-sections as patch, warning reference-legacy-format with its 2.0 form and the fix`.
  <!-- ail sdd.from: reference-codes -->
- **R219.2** (induced) resolver -> aliases: integration test `src/references/reference-aliases.test.ts` `R219: resolves an older name as the name listing it, with reference-renamed, and names the alias in the trace (R96, R98)`.
  <!-- ail sdd.from: reference-codes -->

## R203

- **R203.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: reference-where -->
- **R203.2** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: gives the path of the file that answers in another form`.
  <!-- ail sdd.from: reference-where -->
- **R203.3** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R207: gives the files a write creates, and no heading paths, for a missing name`.
  <!-- ail sdd.from: reference-where -->
- **R203.4** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: reference-where -->
- **R203.5** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a file like %s, and loading reads each one once written`.
  <!-- ail sdd.from: reference-where -->
- **R203.6** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a file like the one that answers now, not like the one below it`.
  <!-- ail sdd.from: reference-where -->
- **R203.7** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a Markdown selection for an ambiguous name, and loading reads it`.
  <!-- ail sdd.from: reference-where -->
- **R203.8** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: keeps giving a Markdown selection that loading reads, after it settles an ambiguous data name`.
  <!-- ail sdd.from: reference-where -->
- **R203.9** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: gives the file under the new name when asked for an older name`.
  <!-- ail sdd.from: reference-where -->

## R204

- **R204.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R205: gives the --in folder’s project section file, and refuses a folder not below the root`.
  <!-- ail sdd.from: reference-where -->
- **R204.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.
  <!-- ail sdd.from: reference-where -->
- **R204.3** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder, which has no project section`.
  <!-- ail sdd.from: reference-where -->
- **R204.4** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder git ignores, there or not, its file tracked or not`.
  <!-- ail sdd.from: reference-where -->
- **R204.5** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204: gives the Markdown file of a project folder that holds only a data file, which is never read`.
  <!-- ail sdd.from: reference-where -->
- **R204.6** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder of an ambiguous name, whose selection a folder cannot hold`.
  <!-- ail sdd.from: reference-where -->
- **R204.7** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out a folder in another repository (root in git: %s)`.
  <!-- ail sdd.from: reference-where -->
- **R204.8** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: judges a linked --in folder by where it leads`.
  <!-- ail sdd.from: reference-where -->
- **R204.9** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204: gives the README.md loading reads when git ignores only the <name>.md beside it`.
  <!-- ail sdd.from: reference-where -->

## R205

- **R205.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R205: gives the --in folder’s project section file, and refuses a folder not below the root`.
  <!-- ail sdd.from: reference-where -->
- **R205.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R205: refuses an --in that is not below the root as a usage error`.
  <!-- ail sdd.from: reference-where -->

## R206

- **R206.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: reference-where -->
- **R206.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: reference-where -->

## R207

- **R207.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: reference-where -->
- **R207.2** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R207: gives the files a write creates, and no heading paths, for a missing name`.
  <!-- ail sdd.from: reference-where -->
- **R207.3** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R207: gives no heading paths for a name whose main document is not Markdown`.
  <!-- ail sdd.from: reference-where -->

## R208

- **R208.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R208, R210: gives the options and the files a selection goes to on an ambiguous name, never the plugins`.
  <!-- ail sdd.from: reference-where -->
- **R208.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: reference-where -->

## R209

- **R209.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: reference-where -->
- **R209.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: reference-where -->

## R210

- **R210.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R208, R210: gives the options and the files a selection goes to on an ambiguous name, never the plugins`.
  <!-- ail sdd.from: reference-where -->
- **R210.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R210: exits 0 on an ambiguous name, giving the options a selection chooses between`.
  <!-- ail sdd.from: reference-where -->

## R211

- **R211.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R211: gives no files for an invalid name`.
  <!-- ail sdd.from: reference-where -->
- **R211.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R211: exits 0 on an invalid name, answering its status (J1, E12)`.
  <!-- ail sdd.from: reference-where -->

## R212

- **R212.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: marks a file hidden by a replace above it, file there or not, naming the contribution`.
  <!-- ail sdd.from: reference-where -->
- **R212.2** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: does not mark a file hidden by a replace with no body`.
  <!-- ail sdd.from: reference-where -->
- **R212.3** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.
  <!-- ail sdd.from: reference-where -->
- **R212.4** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: marks a Markdown file a data file above it hides, and does not leave it out`.
  <!-- ail sdd.from: reference-where -->

## R213

- **R213.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R213: does not mark a project section file hidden by a repo replace, only a managed one`.
  <!-- ail sdd.from: reference-where -->
- **R213.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.
  <!-- ail sdd.from: reference-where -->

## R220

- **R220.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R220: leaves out a place where a Markdown file answers first, with why`.
  <!-- ail sdd.from: reference-where -->
- **R220.2** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder, which has no project section`.
  <!-- ail sdd.from: reference-where -->
- **R220.3** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder git ignores, there or not, its file tracked or not`.
  <!-- ail sdd.from: reference-where -->
- **R220.4** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R220: gives each place left out with why`.
  <!-- ail sdd.from: reference-where -->
- **R220.5** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R220: leaves out every place above the document of an interface, and any project folder`.
  <!-- ail sdd.from: reference-where -->
- **R220.6** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder of an ambiguous name, whose selection a folder cannot hold`.
  <!-- ail sdd.from: reference-where -->
- **R220.7** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out a folder in another repository (root in git: %s)`.
  <!-- ail sdd.from: reference-where -->
- **R220.8** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: judges a linked --in folder by where it leads`.
  <!-- ail sdd.from: reference-where -->

## R214

- **R214.1** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R214, R215: orders several plugins of one package so each follows the plugins its own extends names, else by name`.
  <!-- ail sdd.from: reference-project-sections -->

## R215

- **R215.1** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R214, R215: orders several plugins of one package so each follows the plugins its own extends names, else by name`.
  <!-- ail sdd.from: reference-project-sections -->
- **R215.2** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R215: keeps name order, and loads, when the plugins of one package extend each other`.
  <!-- ail sdd.from: reference-project-sections -->

## R216

- **R216.1** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R216: adds nothing, with no warning, for a plugin that ships only a data file of the name`.
  <!-- ail sdd.from: reference-project-sections -->
- **R216.2** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R216: adds nothing for a declared package that is not a plugin, or a plugin without the name`.
  <!-- ail sdd.from: reference-project-sections -->

## R217

- **R217.1** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R217: records the package plugin in a folder inside its package, and not in a folder outside it`.
  <!-- ail sdd.from: reference-project-sections -->

## R223

- **R223.1** (induced) resolver -> document: integration test `src/references/reference-line-endings.test.ts` `R223: composes the same whichever files have Windows line endings`.
  <!-- ail sdd.from: reference-document -->
- **R223.2** (induced) resolver -> document: integration test `src/references/reference-line-endings.test.ts` `R223, R201: a file with Windows line endings that opts in composes to canonical form`.
  <!-- ail sdd.from: reference-document -->
- **R223.3** (induced) resolver -> customizer: integration test `src/references/reference-line-endings.test.ts` `R223: a write to a file with Windows line endings leaves its body as it was`.
  <!-- ail sdd.from: reference-customize -->

## R224

- **R224.1** (induced) resolver -> document: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a reference reads the same with and without the mark`.
  <!-- ail sdd.from: reference-document, reference-contribution -->
- **R224.2** (induced) resolver -> writer: integration test `src/references/reference-byte-order-mark.test.ts` `R224: an edit changes the front matter that is there, and keeps the mark first`.
  <!-- ail sdd.from: create-reference -->
- **R224.3** (induced) resolver -> customizer: integration test `src/references/reference-byte-order-mark.test.ts` `R224: customize picks into a file with the mark, and loading reads the pick`.
  <!-- ail sdd.from: reference-customize -->
- **R224.4** (induced) resolver -> bundler: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a bundled copy is the same with and without the mark`.
  <!-- ail sdd.from: reference-bundle -->
- **R224.5** (induced) resolver -> loads: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a skill's declared loads are read with the mark`.
  <!-- ail sdd.from: reference-loads -->

## R225

- **R225.1** (induced) commands -> validator: integration test `src/references/reference-create.command.test.ts` `R225: refuses a folder in a repository of its own, which load does not read, writing nothing`.
  <!-- ail sdd.from: reference-write-checks -->
- **R225.2** (induced) commands -> validator: integration test `src/references/reference-create.command.test.ts` `R225: judges a linked folder by where it leads`.
  <!-- ail sdd.from: reference-write-checks -->
- **R225.3** (induced) commands -> validator: integration test `src/references/reference-customize.command.test.ts` `R225: refuses --in a folder in a repository of its own, which load does not read, writing nothing`.
  <!-- ail sdd.from: reference-write-checks -->
- **R225.4** (induced) commands -> validator: integration test `src/references/reference-delete.command.test.ts` `R225: deletes a file left in a folder in a repository of its own, which load does not read`.
  <!-- ail sdd.from: reference-write-checks -->

## R226

- **R226.1** (induced) commands -> validator: integration test `src/references/reference-write-links.test.ts` `customize refuses to delete a file whose picks were all it held`.
  <!-- ail sdd.from: reference-write-location -->
- **R226.2** (induced) commands -> writer: integration test `src/references/reference-write-links.test.ts` `delete refuses a metadata file linked outside, and keeps the data file`.
  <!-- ail sdd.from: reference-write -->
- **R226.3** (induced) commands -> validator: integration test `src/references/reference-write-links.test.ts` `--in: customize refuses a file linked outside`.
  <!-- ail sdd.from: reference-write-location -->
- **R226.4** (induced) commands -> bundler: integration test `src/references/reference-write-links.test.ts` `writes nothing into a references folder linked outside`.
  <!-- ail sdd.from: reference-bundle -->
- **R226.5** (induced) commands -> writer: integration test `src/references/reference-write-links.test.ts` `are written through, and deleted as the link`.
  <!-- ail sdd.from: reference-write -->
- **R226.6** (induced) commands -> validator: integration test `src/references/reference-write-links.test.ts` `covers the repo scope when the home folder is the project folder, given as itself or as a link`.
  <!-- ail sdd.from: reference-write-location -->

## R227

- **R227.1** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `still changes the other files of the plan`.
  <!-- ail sdd.from: reference-migrate -->
- **R227.2** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `moves neither a data file nor its metadata file when one is linked outside`.
  <!-- ail sdd.from: reference-migrate -->
- **R227.3** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `does not move a file onto a link to nothing`.
  <!-- ail sdd.from: reference-migrate -->
- **R227.4** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `moves a file to a name that a file linked outside does not take`.
  <!-- ail sdd.from: reference-migrate -->
- **R227.5** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `reads once a folder that two places lead to`.
  <!-- ail sdd.from: reference-migrate -->
- **R227.6** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `reads as the user’s own a folder the repository only links to`.
  <!-- ail sdd.from: reference-migrate -->
- **R227.7** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `gives the new name to another file when the one a link to a moved file holds stays`.
  <!-- ail sdd.from: reference-migrate -->
- **R227.8** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `keeps a file’s own change when a sibling linked out keeps its name from moving`.
  <!-- ail sdd.from: reference-migrate -->

## R228

- **R228.1** (induced) commands -> bundler: integration test `src/references/reference-write-links.test.ts` `writes nothing when a link in the repository leads the folder into node_modules`.
  <!-- ail sdd.from: reference-bundle -->
- **R228.2** (induced) commands -> bundler: integration test `src/references/reference-write-links.test.ts` `writes through a bridge to the skill folder inside the repository`.
  <!-- ail sdd.from: reference-bundle -->
- **R228.3** (induced) commands -> bundler: integration test `src/references/reference-write-links.test.ts` `with no .git, keeps the plugin root as the boundary of a folder below it`.
  <!-- ail sdd.from: reference-bundle -->
- **R228.4** (induced) commands -> bundler: integration test `src/references/reference-write-links.test.ts` `refuses a link out of a clone below a home folder that is a repository`.
  <!-- ail sdd.from: reference-bundle -->
