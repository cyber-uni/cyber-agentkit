# Realization: reference

The realization of the [reference](README.md) design criteria the Council decided for #661 (2026-12-15): the composed
front matter of a name and the section ids that survive composition. The pieces are in `src/references/`: the section
composer (`reference-document.ts`) and the front matter composer (`reference-compose.ts`), which `resolve-reference.ts`
drives. They have no piece spec yet, so each edge ends in an integration test of the resolver, in
`src/references/reference-composed-front.test.ts`. R177 has no edge: the waiver is not built, and R173 no longer names it.

## reference#R170

- R170-E1 (induced, from reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R171: a layered reference keeps a section id on the line right after its heading`.
- R170-E2 (induced, from reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170: a section only a higher layer holds, and a replaced one, carry their own id`.

## reference#R171

- R171-E1 (induced, from reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170, R171: a layered reference keeps a section id on the line right after its heading`.
- R171-E2 (induced, from reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R171: a section with an id and no text renders its id directly after the heading`.

## reference#R172

- R172-E1 (induced, from reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172, R173: an id comment then a merge marker reads both, and combine yields exactly one id comment`.
- R172-E2 (induced, from reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172: a marker then an id comment is read as well, and the id still follows the heading`.

## reference#R173

- R173-E1 (induced, from reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: a patch with text and no id of its own keeps the lower id; an id of its own wins`.
- R173-E2 (induced, from reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R172, R173: an id comment then a merge marker reads both, and combine yields exactly one id comment`.
- R173-E3 (induced, from reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R173: the joined-text notice stands before the section, never between a heading and its id`.

## reference#R174

- R174-E1 (induced, from reference-compose.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R174: metadata merges one level deep, so an override keeps the opt-in it does not set`.
- R174-E2 (induced, from reference-compose.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R174: an override that sets the opt-in replaces it`.

## reference#R175

- R175-E1 (induced, from reference-compose.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R175, UC1.23: a layer whose metadata is not a map contributes no keys and warns, and the rest is used`.

## reference#R176

- R176-E1 (induced, from reference-compose.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R176: a layer with merge: replace composes over nothing, so the lower layers metadata is dropped`.
- R176-E2 (induced, from reference-compose.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R176: a layer with merge: remove drops the metadata below it, and a layer above it still adds its own`.

## reference#R178

- R178-E1 (induced, from reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R178: a replace marker takes only the id of its own layer, none from the layer below`.
- R178-E2 (induced, from reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R170: a section only a higher layer holds, and a replaced one, carry their own id`.

## reference#R179

- R179-E1 (induced, from reference-document.ts) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R179: a comment that spans lines is plain text of the section, not moved after the heading nor kept across layers`.
