---
metadata:
  ail: "0.1"
  ail.implements.annotations: ./README.md
  ail.imports.reference-document: ../../../../src/references/reference-document.ts
  ail.imports.resolve-reference: ../../../../src/references/resolve-reference.ts
  ail.imports.canonical-composed-text: ../../../../src/references/canonical-composed-text.ts
  ail.imports.reference-project-sections: ../../../../src/references/reference-project-sections.ts
  ail.imports.reference-statements: ../../../../src/references/reference-statements.ts
---

# Realization: reference annotations

The realization of the [annotations](README.md) design criteria the Council decided for #661 (2026-12-15): the composed
front matter of a name and the section ids that survive composition. The pieces are in `src/references/`: the section
composer (`reference-document.ts`) and the front matter composer (`reference-compose.ts`), which `resolve-reference.ts`
drives. They have no piece spec yet, so each edge ends in an integration test of the resolver, in
`src/references/reference-composed-front.test.ts`. The section composer tells an annotation comment by the instruction
parser's own annotation reader (`src/instruction-language/annotations.ts`), and reads the run of comments under a heading by
the parser's own rule (`src/instruction-language/heading-annotation-run.ts`), so composition and the parser agree (R171). R177 has no edge: the waiver is not built, and R173 no longer names it.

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
- **R181.5** (induced) composer -> run: [run intent](../../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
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
- **R182.5** (induced) composer -> run: [run intent](../../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`, `src/instruction-language/heading-annotation-run.test.ts#E2`.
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
- **R183.4** (induced) composer -> run: [run intent](../../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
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
- **R184.5** (induced) composer -> run: [run intent](../../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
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
- **R185.2** (induced) composer -> run: [run intent](../../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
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
- **R186.6** (induced) composer -> run: [run intent](../../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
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
- **R187.3** (induced) composer -> run: [run intent](../../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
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

- **R192.1** (induced) composer -> run: [run intent](../../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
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
- **R193.5** (induced) composer -> run: [run intent](../../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E2`.
  <!-- ail sdd.from: reference-document -->
- **R193.6** (induced) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R193: a remove under a heading is no annotation, so the section keeps the comment of the one below`.
  <!-- ail sdd.from: reference-statements -->
- **R193.7** (induced) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R193: a comment that holds a remove and another key is an annotation of the other key`.
  <!-- ail sdd.from: reference-statements -->

## R194

- **R194.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R194: a lone file with no merge marker is returned as written, its blank lines around the run included`.
  <!-- ail sdd.from: resolve-reference -->
- **R194.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R194: a lone file with front matter is returned as its body wrote it, the front matter left out`.
  <!-- ail sdd.from: resolve-reference -->
- **R194.3** (induced) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R256, R194: an override that alone supplies the guide holds none of the three keys`.
  <!-- ail sdd.from: reference-statements -->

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
- **R199.4** (induced) composer -> run: [run intent](../../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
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
