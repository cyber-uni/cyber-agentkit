<!-- ail 1.0 -->

# Realization: reference

The realization of the [reference](README.md) design criteria the Council decided for #661 (2026-12-15): the composed
front matter of a name and the section ids that survive composition. The pieces are in `src/references/`: the section
composer (`reference-document.ts`) and the front matter composer (`reference-compose.ts`), which `resolve-reference.ts`
drives. They have no piece spec yet, so each edge ends in an integration test of the resolver, in
`src/references/reference-composed-front.test.ts`. The section composer tells an annotation comment by the instruction
parser's own annotation reader (`src/instruction-language/annotations.ts`), and reads the run of comments under a heading by
the parser's own rule (`src/instruction-language/heading-annotation-run.ts`), so composition and the parser agree (R171). R177 has no edge: the waiver is not built, and R173 no longer names it.

The `where` criteria R203 to R213 and the package plugin criteria R214 to R217 (#747) end in tests of `where` (`reference-where.ts`), its command, and the project sections reader (`reference-project-sections.ts`), which have no piece spec yet either.

## reference#R170

- **R170-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R171: a layered reference keeps a section id after its heading, one blank line between`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R170-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170: a section only a higher layer holds, and a replaced one, carry their own id`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R170-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R173: a section nested under a matched parent keeps its id when an override patches its text`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R170-E4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R173: a section two levels under a matched parent keeps its id, through a plugin-tier override too`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R170-E5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: an override that writes only depends keeps the lower id, and the instruction parser reads both`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R171

- **R171-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R171: a layered reference keeps a section id after its heading, one blank line between`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R171-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: a section with an id and no text renders its id after the heading in the canonical form of format`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R171-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173, R180: a depends-only comment and an id comment stay after the heading, as one comment`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R171-E4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: an open annotation key under the heading is kept through a patch, after the id as format writes it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R171-E5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: a one-line comment the parser does not read as an annotation, and a merge marker, are not annotation comments`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R171-E6** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an annotation after a blank line under its heading is the section's own, and its id stays through a patch`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R171-E7** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a canonical file composed under a project patch layer stays canonical and keeps every section id`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R171-E8** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment over two lines is the section id, kept through a patch as the parser reads it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R171-E9** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment with text after it is the section id, kept through a patch as written`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R171-E10** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an upper layer with an annotation of its own keeps only the id of a two-line or trailing-text lower one`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R171-E11** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment over more than one line in the run as the parser does, and the run after it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R171-E12** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment with text after it in the run as the parser does, and the run after it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R172

- **R172-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172, R173: an id comment then a merge marker reads both, and combine yields exactly one id comment`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R172-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172: a marker then an id comment is read as well, and the id still follows the heading`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R172-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172: a depends-only comment then a merge marker reads both, and the marker is no part of the result`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R172-E4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172, R182: blank lines before a marker or another tool's comment still let the annotation after them be read`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R173

- **R173-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: a patch with text and no id of its own keeps the lower id; an id of its own wins`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172, R173: an id comment then a merge marker reads both, and combine yields exactly one id comment`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: the joined-text notice stands before the section, never between a heading and its id`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R173: a section nested under a matched parent keeps its id when an override patches its text`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a depends-only comment is kept through a patch, and an own depends replaces it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E6** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: a nested section whose override carries its own id takes it, and a replace marker drops the lower id (R178)`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E7** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: an override that writes only depends keeps the lower id, and the instruction parser reads both`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E8** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes any annotation replaces the lower set, and the lower id stays`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E9** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: combine sets the annotations as patch does, written as one comment`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E10** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: a nested section an override patches keeps the lower id beside its own annotations`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E11** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes no annotation keeps the lower set, as one comment in canonical form`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E12** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an annotation after a blank line under its heading is the section's own, and its id stays through a patch`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E13** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a canonical file composed under a project patch layer stays canonical and keeps every section id`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E14** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment over two lines is the section id, kept through a patch as the parser reads it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E15** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment with text after it is the section id, kept through a patch as written`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R173-E16** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an upper layer with an annotation of its own keeps only the id of a two-line or trailing-text lower one`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R180

- **R180-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes any annotation replaces the lower set, and the lower id stays`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R180-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: where the lower id shares a line with other keys, only the id is carried`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R180-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: a lower id under an upper depends and open key composes to one canonical comment, the upper values winning`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R180-E4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes no annotation keeps the lower set, as one comment in canonical form`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R180-E5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173, R180: a depends-only comment and an id comment stay after the heading, as one comment`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R180-E6** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: an upper layer's annotation with text after it is kept as written, the lower id carried alone in canonical form`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R180-E7** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment with text after it is the section id, kept through a patch as written`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R180-E8** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an upper layer with an annotation of its own keeps only the id of a two-line or trailing-text lower one`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R180-E9** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: an upper patch with annotation comments and no text replaces the lower set, the lower id and text kept`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R174

- **R174-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R174: metadata merges one level deep, so an override keeps the opt-in it does not set`.
  <!-- ail sdd.from: src/references/reference-compose.ts -->
- **R174-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R174: an override that sets the opt-in replaces it`.
  <!-- ail sdd.from: src/references/reference-compose.ts -->

## reference#R175

- **R175-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R175, UC1.23: a layer whose metadata is not a map contributes no keys and warns, and the rest is used`.
  <!-- ail sdd.from: src/references/reference-compose.ts -->

## reference#R176

- **R176-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R176: a layer with merge: replace composes over nothing, so the lower layers metadata is dropped`.
  <!-- ail sdd.from: src/references/reference-compose.ts -->
- **R176-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R176: a layer with merge: remove drops the metadata below it, and a layer above it still adds its own`.
  <!-- ail sdd.from: src/references/reference-compose.ts -->

## reference#R178

- **R178-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R178: a replace marker takes only the id of its own layer, none from the layer below`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R178-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170: a section only a higher layer holds, and a replaced one, carry their own id`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R178-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: a nested section whose override carries its own id takes it, and a replace marker drops the lower id (R178)`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R178-E4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R178: a replace marker drops every lower annotation, open keys included, and keeps its own`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R178-E5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R178: an id comment that spans lines is kept alone and dropped under a replace marker, as a one-line one is`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R179

- **R179-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R179: a comment after body text is body text: composition gives no section an id or an edge`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R181

- **R181-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes no annotation keeps the lower set, as one comment in canonical form`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R181-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes any annotation replaces the lower set, and the lower id stays`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R181-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R181: a comment without the tag, such as a note, is plain section text and stays where it is`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R181-E4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R181: another tool's comment after a blank line, with no annotation after it, stays body text as written`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R181-E5** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R182

- **R182-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182: another tool's comment between the heading and the tagged annotation does not stop it being the section's own`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R182-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182: another tool's comment stays between the heading and the annotation, in a section a layer never touched`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R182-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172, R182: blank lines before a marker or another tool's comment still let the annotation after them be read`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R182-E4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182: another tool's comment over more than one line before an annotation does not stop it being the section's own`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R182-E5** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`, `src/instruction-language/heading-annotation-run.test.ts#E2`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R182-E6** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment over more than one line in the run as the parser does, and the run after it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R182-E7** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment with text after it in the run as the parser does, and the run after it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R182-E8** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182, R195: a comment without the tag in the run stays where it stood, and no blank line is added after the run`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R182-E9** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R192, R182: a blank line after another tool's comment over two lines does not end the run, and the run is written without it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R183

- **R183-E5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R183: a tool comment that opens the text of one layer joins the run another layer annotates`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R183-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R181: another tool's comment after a blank line, with no annotation after it, stays body text as written`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R183-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R183: another tool's comment over more than one line after a blank line, with no annotation after it, stays body text as written`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R183-E3** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R181, R183: keeps another tool's comment after a blank line, with no annotation after it, as text with the lines as written`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R183-E4** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R184

- **R184-E1** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R171, R172, R184: writes an annotation that follows blank lines one blank line under the heading, the marker after it, and the source's spacing before the text`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R184-E2** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R182: moves another tool's comment before the annotation up with it, after a blank line too`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R184-E3** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R183: leaves another tool's comment after a blank line, with no annotation after it, as text after the marker`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R184-E4** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184: the step's marker takes the place of a marker the section holds among its annotation comments`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R184-E5** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R184-E6** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R184-E7** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R195, R200: a chosen section keeps no blank line after its run when its source has none, through a step`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R184-E8** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R192: a blank line between two comments of a chosen section adds none before its text`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R185

- **R185-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R185: a comment indented four spaces under a heading is text: no id is read from it, and nothing moves`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R185-E2** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R186

- **R186-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: a marker after another tool's first comment with no annotation after it, on the next line, applies to nothing and is dropped`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R186-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: a marker after another tool's first comment with no annotation after it, after a blank line, applies to nothing and is dropped`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R186-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: a marker after body text applies to nothing and is dropped`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R186-E4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: no merge marker appears in the composed output, of one layer or of several`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R186-E5** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R172, R186: reads the first merge marker as the marker; a second one applies to nothing and is dropped, the run after it text`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R186-E6** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R186-E7** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: an unused marker before the first heading applies to nothing and is dropped`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R186-E8** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186, R187: an indented marker after a section's annotation is text that prints, and the annotation stays the section's own`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R187

- **R187-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R187: a merge marker indented four spaces or by a tab is text: it applies nothing and stays where it is`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R187-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186, R187: an indented marker after a section's annotation is text that prints, and the annotation stays the section's own`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R187-E3** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R187-E4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R187, R195: an indented merge marker right after the run stays on the line after it, and prints`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R187-E5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R187: a section that holds only an indented marker is not empty: its text prints`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R190

- **R190-E15** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R190: a key repeated within one layer is written twice in the composed comment`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R190-E16** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: a lower id under an upper depends and open key composes to one canonical comment, the upper values winning`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R190-E17** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes no annotation keeps the lower set, as one comment in canonical form`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R190-E18** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R194: a lone file with no merge marker is returned as written, its blank lines around the run included`.
  <!-- ail sdd.from: src/references/resolve-reference.ts -->

## reference#R191

- **R191-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: an upper layer's annotation with text after it is kept as written, the lower id carried alone in canonical form`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R191-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment with text after it is the section id, kept through a patch as written`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R191-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R191, R195: an upper annotation with text after it is still the run's layer, and its spacing after the run is kept`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R191-E4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R192, R191: an annotation with text after it and one after a blank line are both kept as written through a patch`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R192

- **R192-E1** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R192-E2** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R192, R199: reads the run the same with or without blank lines around it, and records whether a blank line follows it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R192-E3** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment over more than one line in the run as the parser does, and the run after it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R192-E4** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171: stops reading the run of a heading at its end, so a comment further down is read as text`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R192-E5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R185: a comment indented four spaces under a heading is text: no id is read from it, and nothing moves`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R192-E6** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a depends comment after a blank line below an annotation is kept through a patch, as the parser reads it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R192-E7** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R192, R182: a blank line after another tool's comment over two lines does not end the run, and the run is written without it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R192-E8** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R192, R191: an annotation with text after it and one after a blank line are both kept as written through a patch`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R192-E9** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R192: a blank line between two comments of a chosen section adds none before its text`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R193

- **R193-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: a one-line comment the parser does not read as an annotation, and a merge marker, are not annotation comments`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R193-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173, R180: a depends-only comment and an id comment stay after the heading, as one comment`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R193-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: a comment without the tag is no annotation, so an upper layer that writes only one keeps the lower set`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R193-E4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: an open annotation key under the heading is kept through a patch, after the id as format writes it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R193-E5** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E2`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R194

- **R194-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R194: a lone file with no merge marker is returned as written, its blank lines around the run included`.
  <!-- ail sdd.from: src/references/resolve-reference.ts -->
- **R194-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R194: a lone file with front matter is returned as its body wrote it, the front matter left out`.
  <!-- ail sdd.from: src/references/resolve-reference.ts -->

## reference#R195

- **R195-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195: under combine, an upper layer with an annotation and text keeps its own spacing after the run, before the lower layer's text`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R195-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195, R200: a section one layer holds gets one blank line after its heading, and none after its run when it had none`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R195-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195: a blank line after the run is kept, and two or more become exactly one`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R195-E4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182, R195: a comment without the tag in the run stays where it stood, and no blank line is added after the run`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R195-E5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195: an upper layer that writes an annotation is the run's layer, so its spacing after the run is kept`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R195-E6** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195: an upper layer that writes no annotation keeps the lower run and the lower layer's spacing after it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R195-E7** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R191, R195: an upper annotation with text after it is still the run's layer, and its spacing after the run is kept`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R195-E8** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R187, R195: an indented merge marker right after the run stays on the line after it, and prints`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R195-E9** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186, R187: an indented marker after a section's annotation is text that prints, and the annotation stays the section's own`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R195-E10** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R195, R200: a chosen section keeps no blank line after its run when its source has none, through a step`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R195-E11** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R196

- **R196-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R196: the spacing after a run whose layer has no text comes from the layer whose text follows, under patch and combine`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R196-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R196: an upper run with no text takes what the lower layer had after its own run, or one blank line when it has no run`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R196-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R196: an upper run followed only by blank lines, then the next heading or the end of the file, counts as no text`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R197

- **R197-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R197: a run with no annotation right under the heading stays there, and keeps the spacing its source had`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R199

- **R199-E1** (induced) resolver -> composer: integration test `src/references/reference-document.test.ts` `R192, R199: reads the run the same with or without blank lines around it, and records whether a blank line follows it`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R199-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195, R200: a section one layer holds gets one blank line after its heading, and none after its run when it had none`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R199-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R199-E4** (induced) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R200

- **R200-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195, R200: a section one layer holds gets one blank line after its heading, and none after its run when it had none`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R200-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R200-E3** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R195, R200: a chosen section keeps no blank line after its run when its source has none, through a step`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R200-E4** (induced) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R171, R172, R184: writes an annotation that follows blank lines one blank line under the heading, the marker after it, and the source's spacing before the text`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R201

- **R201-E6** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R201: a layered file is canonical however its own comment, its list items, and its opt-in are written`.
  <!-- ail sdd.from: src/references/canonical-composed-text.ts -->
- **R201-E4** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R201: every pair of comment and text shapes composes to what format writes`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R201-E5** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R201: the notice of a combined section stands before the file comment`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R201-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a canonical file composed under a project patch layer stays canonical and keeps every section id`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R201-E2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R201-E3** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: a lower id under an upper depends and open key composes to one canonical comment, the upper values winning`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R218

- **R218-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R218: two sections the layers give one id both keep it, with no warning, and format refuses the result`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R221

- **R221-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R221: an opt-in only a middle layer holds puts the composed text in canonical form`.
  <!-- ail sdd.from: src/references/resolve-reference.ts -->
- **R221-E2** (induced) resolver -> projects: integration test `src/references/reference-project-sections.test.ts` `R221: a managed opt-in alone leaves a project section spaced as written`.
  <!-- ail sdd.from: src/references/reference-project-sections.ts -->
- **R221-E3** (induced) resolver -> projects: integration test `src/references/reference-project-sections.test.ts` `R221: a project section that opts in itself is canonical once managed changes it`.
  <!-- ail sdd.from: src/references/reference-project-sections.ts -->

## reference#R222

- **R222-E1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R222: a text format refuses is given as composed, with the notice after the opt-in comment`.
  <!-- ail sdd.from: src/references/reference-document.ts -->

## reference#R219

- **R219-E1** (induced) resolver -> legacy: integration test `src/references/reference-legacy.test.ts` `R219: reads merge-sections as patch, warning reference-legacy-format with its 2.0 form and the fix`.
  <!-- ail sdd.from: src/references/reference-codes.ts -->
- **R219-E2** (induced) resolver -> aliases: integration test `src/references/reference-aliases.test.ts` `R219: resolves an older name as the name listing it, with reference-renamed, and names the alias in the trace (R96, R98)`.
  <!-- ail sdd.from: src/references/reference-codes.ts -->

## reference#R203

- **R203-E1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R203-E2** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: gives the path of the file that answers in another form`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R203-E3** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R207: gives the files a write creates, and no heading paths, for a missing name`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R203-E4** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R203-E5** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a file like %s, and loading reads each one once written`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R203-E6** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a file like the one that answers now, not like the one below it`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R203-E7** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a Markdown selection for an ambiguous name, and loading reads it`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R203-E8** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: keeps giving a Markdown selection that loading reads, after it settles an ambiguous data name`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R203-E9** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: gives the file under the new name when asked for an older name`.
  <!-- ail sdd.from: src/references/reference-where.ts -->

## reference#R204

- **R204-E1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R205: gives the --in folder’s project section file, and refuses a folder not below the root`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R204-E2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R204-E3** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder, which has no project section`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R204-E4** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder git ignores, there or not, its file tracked or not`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R204-E5** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204: gives the Markdown file of a project folder that holds only a data file, which is never read`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R204-E6** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder of an ambiguous name, whose selection a folder cannot hold`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R204-E7** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out a folder in another repository (root in git: %s)`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R204-E8** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: judges a linked --in folder by where it leads`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R204-E9** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204: gives the README.md loading reads when git ignores only the <name>.md beside it`.
  <!-- ail sdd.from: src/references/reference-where.ts -->

## reference#R205

- **R205-E1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R205: gives the --in folder’s project section file, and refuses a folder not below the root`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R205-E2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R205: refuses an --in that is not below the root as a usage error`.
  <!-- ail sdd.from: src/references/reference-where.ts -->

## reference#R206

- **R206-E1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R206-E2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: src/references/reference-where.ts -->

## reference#R207

- **R207-E1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R207-E2** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R207: gives the files a write creates, and no heading paths, for a missing name`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R207-E3** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R207: gives no heading paths for a name whose main document is not Markdown`.
  <!-- ail sdd.from: src/references/reference-where.ts -->

## reference#R208

- **R208-E1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R208, R210: gives the options and the files a selection goes to on an ambiguous name, never the plugins`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R208-E2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: src/references/reference-where.ts -->

## reference#R209

- **R209-E1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R209-E2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: src/references/reference-where.ts -->

## reference#R210

- **R210-E1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R208, R210: gives the options and the files a selection goes to on an ambiguous name, never the plugins`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R210-E2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R210: exits 0 on an ambiguous name, giving the options a selection chooses between`.
  <!-- ail sdd.from: src/references/reference-where.ts -->

## reference#R211

- **R211-E1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R211: gives no files for an invalid name`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R211-E2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R211: exits 0 on an invalid name, answering its status (J1, E12)`.
  <!-- ail sdd.from: src/references/reference-where.ts -->

## reference#R212

- **R212-E1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: marks a file hidden by a replace above it, file there or not, naming the contribution`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R212-E2** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: does not mark a file hidden by a replace with no body`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R212-E3** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R212-E4** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: marks a Markdown file a data file above it hides, and does not leave it out`.
  <!-- ail sdd.from: src/references/reference-where.ts -->

## reference#R213

- **R213-E1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R213: does not mark a project section file hidden by a repo replace, only a managed one`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R213-E2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.
  <!-- ail sdd.from: src/references/reference-where.ts -->

## reference#R220

- **R220-E1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R220: leaves out a place where a Markdown file answers first, with why`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R220-E2** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder, which has no project section`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R220-E3** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder git ignores, there or not, its file tracked or not`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R220-E4** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R220: gives each place left out with why`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R220-E5** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R220: leaves out every place above the document of an interface, and any project folder`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R220-E6** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder of an ambiguous name, whose selection a folder cannot hold`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R220-E7** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out a folder in another repository (root in git: %s)`.
  <!-- ail sdd.from: src/references/reference-where.ts -->
- **R220-E8** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: judges a linked --in folder by where it leads`.
  <!-- ail sdd.from: src/references/reference-where.ts -->

## reference#R214

- **R214-E1** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R214, R215: orders several plugins of one package so each follows the plugins its own extends names, else by name`.
  <!-- ail sdd.from: src/references/reference-project-sections.ts -->

## reference#R215

- **R215-E1** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R214, R215: orders several plugins of one package so each follows the plugins its own extends names, else by name`.
  <!-- ail sdd.from: src/references/reference-project-sections.ts -->
- **R215-E2** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R215: keeps name order, and loads, when the plugins of one package extend each other`.
  <!-- ail sdd.from: src/references/reference-project-sections.ts -->

## reference#R216

- **R216-E1** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R216: adds nothing, with no warning, for a plugin that ships only a data file of the name`.
  <!-- ail sdd.from: src/references/reference-project-sections.ts -->
- **R216-E2** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R216: adds nothing for a declared package that is not a plugin, or a plugin without the name`.
  <!-- ail sdd.from: src/references/reference-project-sections.ts -->

## reference#R217

- **R217-E1** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R217: records the package plugin in a folder inside its package, and not in a folder outside it`.
  <!-- ail sdd.from: src/references/reference-project-sections.ts -->

## reference#R223

- **R223-E1** (induced) resolver -> document: integration test `src/references/reference-line-endings.test.ts` `R223: composes the same whichever files have Windows line endings`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R223-E2** (induced) resolver -> document: integration test `src/references/reference-line-endings.test.ts` `R223, R201: a file with Windows line endings that opts in composes to canonical form`.
  <!-- ail sdd.from: src/references/reference-document.ts -->
- **R223-E3** (induced) resolver -> customizer: integration test `src/references/reference-line-endings.test.ts` `R223: a write to a file with Windows line endings leaves its body as it was`.
  <!-- ail sdd.from: src/references/reference-customize.ts -->

## reference#R224

- **R224-E1** (induced) resolver -> document: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a reference reads the same with and without the mark`.
  <!-- ail sdd.from: src/references/reference-document.ts, src/references/reference-contribution.ts -->
- **R224-E2** (induced) resolver -> writer: integration test `src/references/reference-byte-order-mark.test.ts` `R224: an edit changes the front matter that is there, and keeps the mark first`.
  <!-- ail sdd.from: src/references/create-reference.ts -->
- **R224-E3** (induced) resolver -> customizer: integration test `src/references/reference-byte-order-mark.test.ts` `R224: customize picks into a file with the mark, and loading reads the pick`.
  <!-- ail sdd.from: src/references/reference-customize.ts -->
- **R224-E4** (induced) resolver -> bundler: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a bundled copy is the same with and without the mark`.
  <!-- ail sdd.from: src/references/reference-bundle.ts -->
- **R224-E5** (induced) resolver -> loads: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a skill's declared loads are read with the mark`.
  <!-- ail sdd.from: src/references/reference-loads.ts -->

## reference#R225

- **R225-E1** (induced) commands -> validator: integration test `src/references/reference-create.command.test.ts` `R225: refuses a folder in a repository of its own, which load does not read, writing nothing`.
  <!-- ail sdd.from: src/references/reference-write-checks.ts -->
- **R225-E2** (induced) commands -> validator: integration test `src/references/reference-create.command.test.ts` `R225: judges a linked folder by where it leads`.
  <!-- ail sdd.from: src/references/reference-write-checks.ts -->
- **R225-E3** (induced) commands -> validator: integration test `src/references/reference-customize.command.test.ts` `R225: refuses --in a folder in a repository of its own, which load does not read, writing nothing`.
  <!-- ail sdd.from: src/references/reference-write-checks.ts -->
- **R225-E4** (induced) commands -> validator: integration test `src/references/reference-delete.command.test.ts` `R225: deletes a file left in a folder in a repository of its own, which load does not read`.
  <!-- ail sdd.from: src/references/reference-write-checks.ts -->
