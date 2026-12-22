# reference/annotations — the record behind the composition criteria

The provenance, evidence, and revision history that the composition criteria of [README.md](./README.md) and their
use case extensions carried inline until 2026-12-17. Each statement keeps its state and a short source, and links
here for the rest (the cold spec judge's finding F6 for #732). This file holds no criteria; each entry quotes the
statement's record as it read before the move, then any change made with it.

## UC1.24

Record before 2026-12-17: induced, R179, R182, R183, R185, R186, R187; R182 cited 2026-12-17, evidence: the cold spec judge's finding F5 on this spec

For #732 (the second judge's finding J1): "a comment without the tag with no annotation after it" now reads "a comment without the tag that R183 makes text", since a comment right under the heading stays in the run with no annotation after it.

For #732 (the fourth judge's finding F7): reworded so a comment without the tag is text only when it does not belong to the heading (R183); a comment without the tag is never an annotation (R193).

## UC1.25

Record before 2026-12-17: induced, R171, R180, R182; 2026-12-17, within the Council's #732 Q1 O1 and Q2 O4, evidence: the cold spec judge's finding F5 on this spec, and the tests `R171, R173: an id comment over two lines is the section id, kept through a patch as the parser reads it (#732)` and `R171, R173: an id comment with text after it is the section id, kept through a patch as written (#732)`

## R171

Record before 2026-12-17: assumed, revised 2026-12-16 by the Oracle's reconcile finding F15 for #726, the examples and the form of an annotation comment are the tagged ones, instruction-model K3, R41; from the Council's Q10 O23 and the design document's D1 "an id and its `depends` go in an HTML comment on the line right after the heading; that is the only form"; reason: the reader of ids and edges keeps D1's one form, so composition has to keep each annotation where it reads it; revision 1, evidence: lower layer `## A\n<!-- ail id: a -->\n<!-- ail depends: #b -->` composes, with any override present, to `## A\n<!-- ail id: a -->\n\n<!-- ail depends: #b -->`, and the parser then reads no edge; revision 2, evidence: lower `## Tone\n<!-- ail owner: me -->\n<!-- ail id: tone -->` with any patch override loses both `owner` and the id; revision 3, 2026-12-17, evidence: the Council's #660 Q70 O143 "Reopen Q38 and Q39 now. Change the parser's placement rule and format's blank-line rule in #660, before shipping" and Q71 O146 (the fan-out goes in this PR), instruction-model R42, which now reads a heading's annotation on the first non-blank line after it, and a plugin layer `## Tone`, a blank line, `<!-- ail id: tone -->`, patched by a project layer, composed to a section with no id; the words "on the line right after the heading" of D1 no longer hold for a heading, and "with no blank line before it" is withdrawn; revision 4, 2026-12-17, override: the words "the composed output has no blank line between the heading and its annotation comments" (revision 3, assumed) no longer hold; evidence: the Council's #660 Q74 O153 "Yes, canonical. Composition writes a blank line between a heading and its annotation and one after, as format does. Composed output then reads the same as a formatted source and passes `format --check`; a few composition tests change.", instruction-format R5 and R22; revision 5, 2026-12-17, override: the words "any one-line tagged comment" no longer hold; evidence: the Council's #732 Q1 O1 "ok" (composition reads a heading's comments as the parser does) and Q2 O4 "ok" (an annotation with text after its `-->` is kept as written), and a plugin layer `## Tone`, a blank line, `<!-- ail id:` and `tone -->` on two lines, patched by a project layer, composed to a section with no id while the parser reads id `tone`; revision 6, 2026-12-17, within the Council's #732 Q1 O1 and Q2 O4, evidence: the cold spec judge's findings F3 and F4 on this spec: the words "When one of the section's annotations has text after its `-->`, its annotations are written as they were" read as covering a lower `id` carried alone under an upper layer's annotation, which composition writes in canonical form (test `R171, R173: an upper layer with an annotation of its own keeps only the id of a two-line or trailing-text lower one (#732)`); the words "and the parser still warns about that text" state the parser's outcome, not composition's, and no composition test checks them; and "as the parser reads it" repeated "that the instruction parser reads as an annotation"

Split for #732 (the cold spec judge's findings F2 and F7, 2026-12-17): the definition of a section's heading run and annotation stays R171; the composed form moved to R190; the text-after-`-->` rule moved to R191; the sentence "a comment that comes after body text of the section is body text and stays where it is, so composition never gives a section an id or an edge its file does not declare" is left to R179, which already states it. The rule of which comments form a heading's run, restated before in R171, R172, R182, R183, R184, R186, and R187, is now stated once, in R171, and read as the shared run reader reads it: comments on consecutive lines from the first non-blank line after the heading.

Split again for #732 (the second cold spec judge's finding J5, 2026-12-17): the definition of the heading run moved to R192, the definition of an annotation comment to R193, and when a comment without the tag stays in the run to R183; R171 keeps the rule that composition takes a section's annotation comments and merge marker only from its heading run. R191 was reworded (finding J3) so its condition reads one way: the layer whose annotation keys the composed section carries.

Third pass for #732 (the third judge's finding F1): says "belong to the heading" for comments without the tag, as R183 does. R192 adds a comment that never closes to what ends the run (the third judge's finding F8), as the parser's run reader does.

## R172

Record before 2026-12-17: induced, from the code, evidence: `src/references/reference-document.ts` `annotationPattern` and the section parser, which read annotation comments before or after a merge marker, and the tests that rely on it, commit c4599ca4b; revised from assumed, which gave only the id-comment-then-marker order, reason: it is the only order that keeps D1 in the contribution file itself, and the code reads both; revision 2, 2026-12-17, evidence: the Council's #660 Q70 O143 and Q71 O146, instruction-model R42: blank lines between the heading and the first annotation line are allowed; revision 3, 2026-12-17, within the Council's #732 Q1 O1, evidence: the cold spec judge's finding F1 on this spec: R182, R183, and R186 let a comment without the tag stand between the heading and the first annotation or marker, and the test `R172, R182: blank lines before a marker or another tool's comment still let the annotation after them be read` shows composition reads such a run

For #732 (the third judge's finding F1): comments without the tag among the annotations are those that belong to the heading (R183).

For #732 (the fourth judge's finding F8): the sentence "A marker after text applies nothing (R186)" is removed; R186 states it.

## R178

Record before 2026-12-17: induced, from the code, evidence: `src/references/reference-document.ts`, commit 208350b20

## R179

Record before 2026-12-17: induced, from the code, evidence: `src/references/reference-document.ts`, commit 208350b20; revision 1, from the Oracle's finding that composition moved a comment after a blank line under the heading and gave the section an id its file does not declare; revision 2, 2026-12-17, evidence: the Council's #660 Q70 O143 and Q71 O146, instruction-model R42: a blank line between the heading and the comment no longer makes the comment body text; revision 3, 2026-12-17, override: the words "a comment that spans more than one line" no longer hold; evidence: the Council's #732 Q1 O1 "ok" (composition reads a heading's comments as the parser does) and Q2 O4 "ok" (an annotation with text after its `-->` is kept as written)

## R180

Record before 2026-12-17: induced, the Council 2026-12-15, Q18 O40 via R173; revision 1, evidence: the Council's answer replaced the key-by-key merge and its duplicate-key rule; code `mergeNotes` in `src/references/reference-document.ts`, commit 16625887e, still merges by key and no longer agrees; revision 2, 2026-12-17, override: the words "carries the upper layer's annotation lines as written" (two comment lines when the lower layer has the id and the upper layer writes a `depends`) no longer hold; evidence: Council's #660 Q74 O153 "Yes, canonical. Composition writes a blank line between a heading and its annotation and one after, as format does. Composed output then reads the same as a formatted source and passes `format --check`", R171 revision 4, instruction-format R1 and R5, format merges consecutive annotation comments into one; revision 3, 2026-12-17, reconcile of R171 revision 5 for #732, evidence: R171 now keeps a section's annotations as written when one has text after its `-->` (instruction-format R26), and `canonicalNotes` in `src/references/reference-document.ts`, commit ae893f894, returns such annotations as written, in both the upper-layer and the kept-lower-set case, and `mergeNotes` writes a carried lower `id` alone, as the test `R171, R173: an upper layer with an annotation of its own keeps only the id of a two-line or trailing-text lower one (#732)` shows

For #732 (finding F2): the key order and the passing of `instruction format --check` moved to R190, and the text-after-`-->` rule to R191; R180 refers to both.

For #732 (the second judge's finding J3): says where a carried lower `id` goes when R191 writes the upper layer's comments as they were: as its own `ail` comment before them, as the composer writes it.

## R181

Record before 2026-12-17: induced, code, evidence: commit 16625887e; revised 2026-12-16 by the Oracle's reconcile finding F15 for #726, evidence: the instruction parser now reads only a tagged comment as an annotation, instruction-model R41, so the earlier statement that `<!-- note: x -->` counts is false

## R182

Record before 2026-12-17: induced, R173 "id stays"; the Oracle's reconcile finding F14: R173 requires the id to survive composition, and a comment without the tag sits between the heading and the tagged id comment in real files; revised 2026-12-17, evidence: the Council's #660 Q70 O143 and Q71 O146, instruction-model R42, which lets blank lines stand between the heading and its annotation; revision 2, 2026-12-17, evidence: the Council's #732 Q1 O1 "ok" (composition reads a heading's comments as the parser does) and Q2 O4 "ok" (an annotation with text after its `-->` is kept as written): a comment without the tag over several lines no longer makes the run text

For #732 (finding F2): the run rule and the composed layout are left to R171 (R192 since the second split) and R190, which R182 now cites.

For #732 (the second judge's finding J6): the quote of R173's "the first non-blank line after its heading" is replaced by where R192 starts the run.

For #732 (the third judge's finding F1): names the comment without the tag as one that belongs to the heading (R183).

For #732 (the fourth judge's finding F3): says where R190's one `ail` comment stands when comments without the tag stand between annotation comments: where the run's first annotation comment stood, as the composer and the shared run reader write it.

For cyber-agentkit#743 (2026-12-22, with main merged): adds that the run is written with no blank line between its comments. Blank lines between comments ended the run before, so the case could not arise.

## R183

Record before 2026-12-17: induced, from the code, evidence: `src/references/reference-document.ts` `parseSections`, commit 9d2adc3f0; R179, R181

For #732 (finding F2): the marker's run rule is left to R171 (R192 since the second split) and R186.

For #732 (the second judge's findings J2 and J5): states when a comment without the tag stays in the heading run, moved from R171, and no longer calls such a comment the section's "own", a word R179 keeps for annotation comments.

For #732 (the third judge's finding F1): a comment without the tag "belongs to the heading" in place of "stays in the run", since R192's run holds every comment in a row, and "no blank line stands between the heading and the run" in place of "starts on the line right after the heading", since R192 passes over blank lines first.

## R184

Record before 2026-12-17: induced, from the code, evidence: `src/references/reference-document.ts` `pickSections`, commit 9d2adc3f0; R171, R172, R173, R182

For #732 (finding F2): the composed layout is left to R190.

## R185

Record before 2026-12-17: induced, from the code, evidence: the shared reader `src/instruction-language/heading-annotation-run.ts` that composition uses since commit e9bfe6eeb, and its `heading-annotation-run.spec.md`; R171, R179; instruction-model R61

## R186

Record before 2026-12-17: induced, the Oracle's reconcile finding F15 for #660, 2026-12-17, evidence: before commit d3c0567d3, for `## A`, a blank line, `<!-- toc: false -->`, `<!-- merge: replace -->`, composition applied `replace` and kept the toc comment, which contradicted this rule, and with one more blank line between the two comments the marker was not applied and appeared in the composed output; commit d3c0567d3 changed `src/references/reference-document.ts` so that both cases apply nothing and the marker is dropped, including an unused marker before the file's first heading; R172, R183; instruction-model R42, R61

For #732 (finding F2): where a marker may stand is left to R171 (R192 since the second split) and R172.

For #732 (the second judge's finding J2): "a comment without the tag that is not the section's own" now reads "that R183 makes text".

For #732 (the third judge's finding F1): "that R183 makes text" now reads "that does not belong to the heading (R183)".

## R187

Record before 2026-12-17: induced, 2026-12-17, evidence: before commit d3c0567d3, `src/references/reference-document.ts` applied a merge marker indented four spaces or more, while R185 says such a comment is text; the code now follows R185; revision 1, 2026-12-17, evidence: the shared reader `src/instruction-language/heading-annotation-run.ts` and its run spec E1 end the heading's annotation run at an indented marker as at any text, commit c37a04afc; instruction-model R61, instruction-format R5

For #732 (findings F2 and F8): that an indented marker ends the run is left to R171 (R192 since the second split); R188 folded in.

For #732 (the second judge's finding J4): its blank line is the one exception besides R190's layout, which also sets blank lines.

## R188

Record before 2026-12-17: induced, from the code, evidence: `hasBody` in `src/references/reference-document.ts`, commit c37a04afc; R187

Retired for #732 (finding F8): folded into R187, whose text now says that such a marker counts as the section's body and prints.

## R189

Record before 2026-12-17: induced, known limit, from the code, evidence: commit c37a04afc; R180; instruction-format R5

Retired for #732 (finding F8): folded into R190, the composed form, whose goal is that composed output passes `instruction format --check`.

## R192

Record before the split: see [R171](#r171).

For cyber-agentkit#743 (2026-12-22, with main merged): the words "the comments on consecutive lines from the first non-blank line" and "a blank line … ends it" no longer hold. The Council chose O92 for Q39 on the cyber-agentkit#735 thread, that a heading's comments continue across blank lines, and main's parser and run reader follow it (heading-comments R1, R4). So `## A`, `<!-- toc: false -->`, a blank line, `<!-- ail id: a -->` now gives the section the id `a`. R179, R183, and R199 rest on this definition and keep their words: none of them says that a blank line between comments ends the run.

## R201

For cyber-agentkit#742 (2026-12-22, with main merged): main's `instruction format` reads and keeps the spacing after a heading run (heading-block R2), so the condition R201 names is met. The statement is left as the Council approved it.
