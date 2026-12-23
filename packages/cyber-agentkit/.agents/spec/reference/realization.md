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

- R170-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R171: a layered reference keeps a section id after its heading, one blank line between`.
- R170-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170: a section only a higher layer holds, and a replaced one, carry their own id`.
- R170-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R173: a section nested under a matched parent keeps its id when an override patches its text`.
- R170-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R173: a section two levels under a matched parent keeps its id, through a plugin-tier override too`.
- R170-E5 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: an override that writes only depends keeps the lower id, and the instruction parser reads both`.

## reference#R171

- R171-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R171: a layered reference keeps a section id after its heading, one blank line between`.
- R171-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: a section with an id and no text renders its id after the heading in the canonical form of format`.
- R171-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173, R180: a depends-only comment and an id comment stay after the heading, as one comment`.
- R171-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: an open annotation key under the heading is kept through a patch, after the id as format writes it`.
- R171-E5 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: a one-line comment the parser does not read as an annotation, and a merge marker, are not annotation comments`.
- R171-E6 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an annotation after a blank line under its heading is the section's own, and its id stays through a patch`.
- R171-E7 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a canonical file composed under a project patch layer stays canonical and keeps every section id`.
- R171-E8 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment over two lines is the section id, kept through a patch as the parser reads it`.
- R171-E9 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment with text after it is the section id, kept through a patch as written`.
- R171-E10 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an upper layer with an annotation of its own keeps only the id of a two-line or trailing-text lower one`.
- R171-E11 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment over more than one line in the run as the parser does, and the run after it`.
- R171-E12 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment with text after it in the run as the parser does, and the run after it`.

## reference#R172

- R172-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172, R173: an id comment then a merge marker reads both, and combine yields exactly one id comment`.
- R172-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172: a marker then an id comment is read as well, and the id still follows the heading`.
- R172-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172: a depends-only comment then a merge marker reads both, and the marker is no part of the result`.
- R172-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172, R182: blank lines before a marker or another tool's comment still let the annotation after them be read`.

## reference#R173

- R173-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: a patch with text and no id of its own keeps the lower id; an id of its own wins`.
- R173-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172, R173: an id comment then a merge marker reads both, and combine yields exactly one id comment`.
- R173-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: the joined-text notice stands before the section, never between a heading and its id`.
- R173-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R173: a section nested under a matched parent keeps its id when an override patches its text`.
- R173-E5 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a depends-only comment is kept through a patch, and an own depends replaces it`.
- R173-E6 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: a nested section whose override carries its own id takes it, and a replace marker drops the lower id (R178)`.
- R173-E7 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: an override that writes only depends keeps the lower id, and the instruction parser reads both`.
- R173-E8 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes any annotation replaces the lower set, and the lower id stays`.
- R173-E9 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: combine sets the annotations as patch does, written as one comment`.
- R173-E10 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: a nested section an override patches keeps the lower id beside its own annotations`.
- R173-E11 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes no annotation keeps the lower set, as one comment in canonical form`.
- R173-E12 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an annotation after a blank line under its heading is the section's own, and its id stays through a patch`.
- R173-E13 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a canonical file composed under a project patch layer stays canonical and keeps every section id`.
- R173-E14 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment over two lines is the section id, kept through a patch as the parser reads it`.
- R173-E15 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment with text after it is the section id, kept through a patch as written`.
- R173-E16 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an upper layer with an annotation of its own keeps only the id of a two-line or trailing-text lower one`.

## reference#R180

- R180-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes any annotation replaces the lower set, and the lower id stays`.
- R180-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: where the lower id shares a line with other keys, only the id is carried`.
- R180-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: a lower id under an upper depends and open key composes to one canonical comment, the upper values winning`.
- R180-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes no annotation keeps the lower set, as one comment in canonical form`.
- R180-E5 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173, R180: a depends-only comment and an id comment stay after the heading, as one comment`.
- R180-E6 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: an upper layer's annotation with text after it is kept as written, the lower id carried alone in canonical form`.
- R180-E7 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment with text after it is the section id, kept through a patch as written`.
- R180-E8 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an upper layer with an annotation of its own keeps only the id of a two-line or trailing-text lower one`.
- R180-E9 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: an upper patch with annotation comments and no text replaces the lower set, the lower id and text kept`.

## reference#R174

- R174-E1 (induced, from src/references/reference-compose.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R174: metadata merges one level deep, so an override keeps the opt-in it does not set`.
- R174-E2 (induced, from src/references/reference-compose.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R174: an override that sets the opt-in replaces it`.

## reference#R175

- R175-E1 (induced, from src/references/reference-compose.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R175, UC1.23: a layer whose metadata is not a map contributes no keys and warns, and the rest is used`.

## reference#R176

- R176-E1 (induced, from src/references/reference-compose.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R176: a layer with merge: replace composes over nothing, so the lower layers metadata is dropped`.
- R176-E2 (induced, from src/references/reference-compose.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R176: a layer with merge: remove drops the metadata below it, and a layer above it still adds its own`.

## reference#R178

- R178-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R178: a replace marker takes only the id of its own layer, none from the layer below`.
- R178-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170: a section only a higher layer holds, and a replaced one, carry their own id`.
- R178-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: a nested section whose override carries its own id takes it, and a replace marker drops the lower id (R178)`.
- R178-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R178: a replace marker drops every lower annotation, open keys included, and keeps its own`.
- R178-E5 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R178: an id comment that spans lines is kept alone and dropped under a replace marker, as a one-line one is`.

## reference#R179

- R179-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R179: a comment after body text is body text: composition gives no section an id or an edge`.

## reference#R181

- R181-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes no annotation keeps the lower set, as one comment in canonical form`.
- R181-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes any annotation replaces the lower set, and the lower id stays`.
- R181-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R181: a comment without the tag, such as a note, is plain section text and stays where it is`.
- R181-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R181: another tool's comment after a blank line, with no annotation after it, stays body text as written`.
- R181-E5 (induced, from src/references/reference-document.ts) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.

## reference#R182

- R182-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182: another tool's comment between the heading and the tagged annotation does not stop it being the section's own`.
- R182-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182: another tool's comment stays between the heading and the annotation, in a section a layer never touched`.
- R182-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172, R182: blank lines before a marker or another tool's comment still let the annotation after them be read`.
- R182-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182: another tool's comment over more than one line before an annotation does not stop it being the section's own`.
- R182-E5 (induced, from src/references/reference-document.ts) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`, `src/instruction-language/heading-annotation-run.test.ts#E2`.
- R182-E6 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment over more than one line in the run as the parser does, and the run after it`.
- R182-E7 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment with text after it in the run as the parser does, and the run after it`.
- R182-E8 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182, R195: a comment without the tag in the run stays where it stood, and no blank line is added after the run`.
- R182-E9 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R192, R182: a blank line after another tool's comment over two lines does not end the run, and the run is written without it`.

## reference#R183

- R183-E5 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R183: a tool comment that opens the text of one layer joins the run another layer annotates`.
- R183-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R181: another tool's comment after a blank line, with no annotation after it, stays body text as written`.
- R183-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R183: another tool's comment over more than one line after a blank line, with no annotation after it, stays body text as written`.
- R183-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-document.test.ts` `R181, R183: keeps another tool's comment after a blank line, with no annotation after it, as text with the lines as written`.
- R183-E4 (induced, from src/references/reference-document.ts) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.

## reference#R184

- R184-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R171, R172, R184: writes an annotation that follows blank lines one blank line under the heading, the marker after it, and the source's spacing before the text`.
- R184-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R182: moves another tool's comment before the annotation up with it, after a blank line too`.
- R184-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R183: leaves another tool's comment after a blank line, with no annotation after it, as text after the marker`.
- R184-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184: the step's marker takes the place of a marker the section holds among its annotation comments`.
- R184-E5 (induced, from src/references/reference-document.ts) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
- R184-E6 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.
- R184-E7 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R195, R200: a chosen section keeps no blank line after its run when its source has none, through a step`.
- R184-E8 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R192: a blank line between two comments of a chosen section adds none before its text`.

## reference#R185

- R185-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R185: a comment indented four spaces under a heading is text: no id is read from it, and nothing moves`.
- R185-E2 (induced, from src/references/reference-document.ts) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.

## reference#R186

- R186-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: a marker after another tool's first comment with no annotation after it, on the next line, applies to nothing and is dropped`.
- R186-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: a marker after another tool's first comment with no annotation after it, after a blank line, applies to nothing and is dropped`.
- R186-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: a marker after body text applies to nothing and is dropped`.
- R186-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: no merge marker appears in the composed output, of one layer or of several`.
- R186-E5 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-document.test.ts` `R172, R186: reads the first merge marker as the marker; a second one applies to nothing and is dropped, the run after it text`.
- R186-E6 (induced, from src/references/reference-document.ts) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
- R186-E7 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186: an unused marker before the first heading applies to nothing and is dropped`.
- R186-E8 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186, R187: an indented marker after a section's annotation is text that prints, and the annotation stays the section's own`.

## reference#R187

- R187-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R187: a merge marker indented four spaces or by a tab is text: it applies nothing and stays where it is`.
- R187-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186, R187: an indented marker after a section's annotation is text that prints, and the annotation stays the section's own`.
- R187-E3 (induced, from src/references/reference-document.ts) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
- R187-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R187, R195: an indented merge marker right after the run stays on the line after it, and prints`.
- R187-E5 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R187: a section that holds only an indented marker is not empty: its text prints`.

## reference#R190

- R190-E15 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R190: a key repeated within one layer is written twice in the composed comment`.
- R190-E16 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: a lower id under an upper depends and open key composes to one canonical comment, the upper values winning`.
- R190-E17 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173, R180: an upper layer that writes no annotation keeps the lower set, as one comment in canonical form`.
- R190-E18 (induced, from src/references/resolve-reference.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R194: a lone file with no merge marker is returned as written, its blank lines around the run included`.

## reference#R191

- R191-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: an upper layer's annotation with text after it is kept as written, the lower id carried alone in canonical form`.
- R191-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: an id comment with text after it is the section id, kept through a patch as written`.
- R191-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R191, R195: an upper annotation with text after it is still the run's layer, and its spacing after the run is kept`.
- R191-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R192, R191: an annotation with text after it and one after a blank line are both kept as written through a patch`.

## reference#R192

- R192-E1 (induced, from src/references/reference-document.ts) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
- R192-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-document.test.ts` `R192, R199: reads the run the same with or without blank lines around it, and records whether a blank line follows it`.
- R192-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171, R182: reads a comment over more than one line in the run as the parser does, and the run after it`.
- R192-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-document.test.ts` `R171: stops reading the run of a heading at its end, so a comment further down is read as text`.
- R192-E5 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R185: a comment indented four spaces under a heading is text: no id is read from it, and nothing moves`.
- R192-E6 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a depends comment after a blank line below an annotation is kept through a patch, as the parser reads it`.
- R192-E7 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R192, R182: a blank line after another tool's comment over two lines does not end the run, and the run is written without it`.
- R192-E8 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R192, R191: an annotation with text after it and one after a blank line are both kept as written through a patch`.
- R192-E9 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R192: a blank line between two comments of a chosen section adds none before its text`.

## reference#R193

- R193-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: a one-line comment the parser does not read as an annotation, and a merge marker, are not annotation comments`.
- R193-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173, R180: a depends-only comment and an id comment stay after the heading, as one comment`.
- R193-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: a comment without the tag is no annotation, so an upper layer that writes only one keeps the lower set`.
- R193-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: an open annotation key under the heading is kept through a patch, after the id as format writes it`.
- R193-E5 (induced, from src/references/reference-document.ts) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E2`.

## reference#R194

- R194-E1 (induced, from src/references/resolve-reference.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R194: a lone file with no merge marker is returned as written, its blank lines around the run included`.
- R194-E2 (induced, from src/references/resolve-reference.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R194: a lone file with front matter is returned as its body wrote it, the front matter left out`.

## reference#R195

- R195-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195: under combine, an upper layer with an annotation and text keeps its own spacing after the run, before the lower layer's text`.
- R195-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195, R200: a section one layer holds gets one blank line after its heading, and none after its run when it had none`.
- R195-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195: a blank line after the run is kept, and two or more become exactly one`.
- R195-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R182, R195: a comment without the tag in the run stays where it stood, and no blank line is added after the run`.
- R195-E5 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195: an upper layer that writes an annotation is the run's layer, so its spacing after the run is kept`.
- R195-E6 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195: an upper layer that writes no annotation keeps the lower run and the lower layer's spacing after it`.
- R195-E7 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R191, R195: an upper annotation with text after it is still the run's layer, and its spacing after the run is kept`.
- R195-E8 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R187, R195: an indented merge marker right after the run stays on the line after it, and prints`.
- R195-E9 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R186, R187: an indented marker after a section's annotation is text that prints, and the annotation stays the section's own`.
- R195-E10 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R195, R200: a chosen section keeps no blank line after its run when its source has none, through a step`.
- R195-E11 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.

## reference#R196

- R196-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R196: the spacing after a run whose layer has no text comes from the layer whose text follows, under patch and combine`.
- R196-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R196: an upper run with no text takes what the lower layer had after its own run, or one blank line when it has no run`.
- R196-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R196: an upper run followed only by blank lines, then the next heading or the end of the file, counts as no text`.

## reference#R197

- R197-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R197: a run with no annotation right under the heading stays there, and keeps the spacing its source had`.

## reference#R199

- R199-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-document.test.ts` `R192, R199: reads the run the same with or without blank lines around it, and records whether a blank line follows it`.
- R199-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195, R200: a section one layer holds gets one blank line after its heading, and none after its run when it had none`.
- R199-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.
- R199-E4 (induced, from src/references/reference-document.ts) composer -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.

## reference#R200

- R200-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R195, R200: a section one layer holds gets one blank line after its heading, and none after its run when it had none`.
- R200-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.
- R200-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R184, R195, R200: a chosen section keeps no blank line after its run when its source has none, through a step`.
- R200-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-step-sections.test.ts` `R171, R172, R184: writes an annotation that follows blank lines one blank line under the heading, the marker after it, and the source's spacing before the text`.

## reference#R201

- R201-E6 (induced, from src/references/canonical-composed-text.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R201: a layered file is canonical however its own comment, its list items, and its opt-in are written`.
- R201-E4 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R201: every pair of comment and text shapes composes to what format writes`.
- R201-E5 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R201: the notice of a combined section stands before the file comment`.
- R201-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171, R173: a canonical file composed under a project patch layer stays canonical and keeps every section id`.
- R201-E2 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R184, R195, R200: a chosen section composed through a step keeps its id and its source's spacing after the run, canonical when the source is`.
- R201-E3 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R180: a lower id under an upper depends and open key composes to one canonical comment, the upper values winning`.

## reference#R218

- R218-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R218: two sections the layers give one id both keep it, with no warning, and format refuses the result`.

## reference#R221

- R221-E1 (induced, from src/references/resolve-reference.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R221: an opt-in only a middle layer holds puts the composed text in canonical form`.
- R221-E2 (induced, from src/references/reference-project-sections.ts) resolver -> projects: integration test `src/references/reference-project-sections.test.ts` `R221: a managed opt-in alone leaves a project section spaced as written`.
- R221-E3 (induced, from src/references/reference-project-sections.ts) resolver -> projects: integration test `src/references/reference-project-sections.test.ts` `R221: a project section that opts in itself is canonical once managed changes it`.

## reference#R222

- R222-E1 (induced, from src/references/reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R222: a text format refuses is given as composed, with the notice after the opt-in comment`.

## reference#R219

- R219-E1 (induced, from src/references/reference-codes.ts) resolver -> legacy: integration test `src/references/reference-legacy.test.ts` `R219: reads merge-sections as patch, warning reference-legacy-format with its 2.0 form and the fix`.
- R219-E2 (induced, from src/references/reference-codes.ts) resolver -> aliases: integration test `src/references/reference-aliases.test.ts` `R219: resolves an older name as the name listing it, with reference-renamed, and names the alias in the trace (R96, R98)`.

## reference#R203

- R203-E1 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
- R203-E2 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: gives the path of the file that answers in another form`.
- R203-E3 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R207: gives the files a write creates, and no heading paths, for a missing name`.
- R203-E4 (induced, from src/references/reference-where.ts) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
- R203-E5 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a file like %s, and loading reads each one once written`.
- R203-E6 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a file like the one that answers now, not like the one below it`.
- R203-E7 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a Markdown selection for an ambiguous name, and loading reads it`.
- R203-E8 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: keeps giving a Markdown selection that loading reads, after it settles an ambiguous data name`.
- R203-E9 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: gives the file under the new name when asked for an older name`.

## reference#R204

- R204-E1 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R205: gives the --in folder’s project section file, and refuses a folder not below the root`.
- R204-E2 (induced, from src/references/reference-where.ts) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.
- R204-E3 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder, which has no project section`.
- R204-E4 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder git ignores, there or not, its file tracked or not`.
- R204-E5 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R204: gives the Markdown file of a project folder that holds only a data file, which is never read`.
- R204-E6 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder of an ambiguous name, whose selection a folder cannot hold`.
- R204-E7 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out a folder in another repository (root in git: %s)`.
- R204-E8 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: judges a linked --in folder by where it leads`.
- R204-E9 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R204: gives the README.md loading reads when git ignores only the <name>.md beside it`.

## reference#R205

- R205-E1 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R205: gives the --in folder’s project section file, and refuses a folder not below the root`.
- R205-E2 (induced, from src/references/reference-where.ts) command -> where: integration test `src/references/reference-where.command.test.ts` `R205: refuses an --in that is not below the root as a usage error`.

## reference#R206

- R206-E1 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
- R206-E2 (induced, from src/references/reference-where.ts) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.

## reference#R207

- R207-E1 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
- R207-E2 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R207: gives the files a write creates, and no heading paths, for a missing name`.
- R207-E3 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R207: gives no heading paths for a name whose main document is not Markdown`.

## reference#R208

- R208-E1 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R208, R210: gives the options and the files a selection goes to on an ambiguous name, never the plugins`.
- R208-E2 (induced, from src/references/reference-where.ts) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.

## reference#R209

- R209-E1 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
- R209-E2 (induced, from src/references/reference-where.ts) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.

## reference#R210

- R210-E1 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R208, R210: gives the options and the files a selection goes to on an ambiguous name, never the plugins`.
- R210-E2 (induced, from src/references/reference-where.ts) command -> where: integration test `src/references/reference-where.command.test.ts` `R210: exits 0 on an ambiguous name, giving the options a selection chooses between`.

## reference#R211

- R211-E1 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R211: gives no files for an invalid name`.
- R211-E2 (induced, from src/references/reference-where.ts) command -> where: integration test `src/references/reference-where.command.test.ts` `R211: exits 0 on an invalid name, answering its status (J1, E12)`.

## reference#R212

- R212-E1 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: marks a file hidden by a replace above it, file there or not, naming the contribution`.
- R212-E2 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: does not mark a file hidden by a replace with no body`.
- R212-E3 (induced, from src/references/reference-where.ts) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.
- R212-E4 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: marks a Markdown file a data file above it hides, and does not leave it out`.

## reference#R213

- R213-E1 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R213: does not mark a project section file hidden by a repo replace, only a managed one`.
- R213-E2 (induced, from src/references/reference-where.ts) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.

## reference#R220

- R220-E1 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R220: leaves out a place where a Markdown file answers first, with why`.
- R220-E2 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder, which has no project section`.
- R220-E3 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder git ignores, there or not, its file tracked or not`.
- R220-E4 (induced, from src/references/reference-where.ts) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R220: gives each place left out with why`.
- R220-E5 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R220: leaves out every place above the document of an interface, and any project folder`.
- R220-E6 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder of an ambiguous name, whose selection a folder cannot hold`.
- R220-E7 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out a folder in another repository (root in git: %s)`.
- R220-E8 (induced, from src/references/reference-where.ts) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: judges a linked --in folder by where it leads`.

## reference#R214

- R214-E1 (induced, from src/references/reference-project-sections.ts) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R214, R215: orders several plugins of one package so each follows the plugins its own extends names, else by name`.

## reference#R215

- R215-E1 (induced, from src/references/reference-project-sections.ts) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R214, R215: orders several plugins of one package so each follows the plugins its own extends names, else by name`.
- R215-E2 (induced, from src/references/reference-project-sections.ts) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R215: keeps name order, and loads, when the plugins of one package extend each other`.

## reference#R216

- R216-E1 (induced, from src/references/reference-project-sections.ts) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R216: adds nothing, with no warning, for a plugin that ships only a data file of the name`.
- R216-E2 (induced, from src/references/reference-project-sections.ts) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R216: adds nothing for a declared package that is not a plugin, or a plugin without the name`.

## reference#R217

- R217-E1 (induced, from src/references/reference-project-sections.ts) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R217: records the package plugin in a folder inside its package, and not in a folder outside it`.

## reference#R223

- R223-E1 (induced, from src/references/reference-document.ts) resolver -> document: integration test `src/references/reference-line-endings.test.ts` `R223: composes the same whichever files have Windows line endings`.
- R223-E2 (induced, from src/references/reference-document.ts) resolver -> document: integration test `src/references/reference-line-endings.test.ts` `R223, R201: a file with Windows line endings that opts in composes to canonical form`.
- R223-E3 (induced, from src/references/reference-customize.ts) resolver -> customizer: integration test `src/references/reference-line-endings.test.ts` `R223: a write to a file with Windows line endings leaves its body as it was`.

## reference#R224

- R224-E1 (induced, from src/references/reference-document.ts, src/references/reference-contribution.ts) resolver -> document: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a reference reads the same with and without the mark`.
- R224-E2 (induced, from src/references/create-reference.ts) resolver -> writer: integration test `src/references/reference-byte-order-mark.test.ts` `R224: an edit changes the front matter that is there, and keeps the mark first`.
- R224-E3 (induced, from src/references/reference-customize.ts) resolver -> customizer: integration test `src/references/reference-byte-order-mark.test.ts` `R224: customize picks into a file with the mark, and loading reads the pick`.
- R224-E4 (induced, from src/references/reference-bundle.ts) resolver -> bundler: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a bundled copy is the same with and without the mark`.
- R224-E5 (induced, from src/references/reference-loads.ts) resolver -> loads: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a skill's declared loads are read with the mark`.

## reference#R225

- R225-E1 (induced, from src/references/reference-write-checks.ts) commands -> validator: integration test `src/references/reference-create.command.test.ts` `R225: refuses a folder in a repository of its own, which load does not read, writing nothing`.
- R225-E2 (induced, from src/references/reference-write-checks.ts) commands -> validator: integration test `src/references/reference-create.command.test.ts` `R225: judges a linked folder by where it leads`.
- R225-E3 (induced, from src/references/reference-write-checks.ts) commands -> validator: integration test `src/references/reference-customize.command.test.ts` `R225: refuses --in a folder in a repository of its own, which load does not read, writing nothing`.
- R225-E4 (induced, from src/references/reference-write-checks.ts) commands -> validator: integration test `src/references/reference-delete.command.test.ts` `R225: deletes a file left in a folder in a repository of its own, which load does not read`.
