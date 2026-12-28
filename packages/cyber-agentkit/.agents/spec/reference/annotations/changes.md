# Changes

The record of the statements of `README.md` and `realization.md` (parent R292).

## UC1.24

Record before 2026-12-23: (induced, R179, R182, R183, R185, R186, R187)

Record before 2026-12-17: induced, R179, R182, R183, R185, R186, R187; R182 cited 2026-12-17, evidence: the cold spec judge's finding F5 on this spec

For #732 (the second judge's finding J1): "a comment without the tag with no annotation after it" now reads "a comment without the tag that R183 makes text", since a comment right under the heading stays in the run with no annotation after it.

For #732 (the fourth judge's finding F7): reworded so a comment without the tag is text only when it does not belong to the heading (R183); a comment without the tag is never an annotation (R193).

## UC1.25

Record before 2026-12-23: (induced, R171, R180, R182, R191, R192, within the Council's cyber-agentkit#732 Q1 O1 and Q2 O4)

Record before 2026-12-17: induced, R171, R180, R182; 2026-12-17, within the Council's #732 Q1 O1 and Q2 O4, evidence: the cold spec judge's finding F5 on this spec, and the tests `R171, R173: an id comment over two lines is the section id, kept through a patch as the parser reads it (#732)` and `R171, R173: an id comment with text after it is the section id, kept through a patch as written (#732)`

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#732 Q1 O1; added sdd.decided-by cyber-agentkit#732 Q1; added sdd.decided-by cyber-agentkit#732 O1.

## R170

Record before 2026-12-23: (directed, the Council 2026-12-15, Q10 O23 "Fix it in this pull request": "Keep section ids through composition in the same pull request, so a layered reference is read by its sections.")

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R171

Record before 2026-12-23: (directed, relabelled by the Council 2026-12-17, "pod Q7 (Council Q26) O107": "o107", approving the directions and not the exact words; from the Council's Q10 O23 and ../../docs/agent-instruction-language.md D1, revised within the Council's cyber-agentkit#660 Q70 O143, Q71 O146, and Q74 O153 and cyber-agentkit#732 Q1 O1 and Q2 O4, split for cyber-agentkit#732 into "R171", R190, R191, R192, and R193)

Record before 2026-12-17: assumed, revised 2026-12-16 by the Oracle's reconcile finding F15 for #726, the examples and the form of an annotation comment are the tagged ones, instruction-model K3, R41; from the Council's Q10 O23 and the design document's D1 "an id and its `depends` go in an HTML comment on the line right after the heading; that is the only form"; reason: the reader of ids and edges keeps D1's one form, so composition has to keep each annotation where it reads it; revision 1, evidence: lower layer `## A\n<!-- ail id: a -->\n<!-- ail depends: #b -->` composes, with any override present, to `## A\n<!-- ail id: a -->\n\n<!-- ail depends: #b -->`, and the parser then reads no edge; revision 2, evidence: lower `## Tone\n<!-- ail owner: me -->\n<!-- ail id: tone -->` with any patch override loses both `owner` and the id; revision 3, 2026-12-17, evidence: the Council's #660 Q70 O143 "Reopen Q38 and Q39 now. Change the parser's placement rule and format's blank-line rule in #660, before shipping" and Q71 O146 (the fan-out goes in this PR), instruction-model R42, which now reads a heading's annotation on the first non-blank line after it, and a plugin layer `## Tone`, a blank line, `<!-- ail id: tone -->`, patched by a project layer, composed to a section with no id; the words "on the line right after the heading" of D1 no longer hold for a heading, and "with no blank line before it" is withdrawn; revision 4, 2026-12-17, override: the words "the composed output has no blank line between the heading and its annotation comments" (revision 3, assumed) no longer hold; evidence: the Council's #660 Q74 O153 "Yes, canonical. Composition writes a blank line between a heading and its annotation and one after, as format does. Composed output then reads the same as a formatted source and passes `format --check`; a few composition tests change.", instruction-format R5 and R22; revision 5, 2026-12-17, override: the words "any one-line tagged comment" no longer hold; evidence: the Council's #732 Q1 O1 "ok" (composition reads a heading's comments as the parser does) and Q2 O4 "ok" (an annotation with text after its `-->` is kept as written), and a plugin layer `## Tone`, a blank line, `<!-- ail id:` and `tone -->` on two lines, patched by a project layer, composed to a section with no id while the parser reads id `tone`; revision 6, 2026-12-17, within the Council's #732 Q1 O1 and Q2 O4, evidence: the cold spec judge's findings F3 and F4 on this spec: the words "When one of the section's annotations has text after its `-->`, its annotations are written as they were" read as covering a lower `id` carried alone under an upper layer's annotation, which composition writes in canonical form (test `R171, R173: an upper layer with an annotation of its own keeps only the id of a two-line or trailing-text lower one (#732)`); the words "and the parser still warns about that text" state the parser's outcome, not composition's, and no composition test checks them; and "as the parser reads it" repeated "that the instruction parser reads as an annotation"

Split for #732 (the cold spec judge's findings F2 and F7, 2026-12-17): the definition of a section's heading run and annotation stays R171; the composed form moved to R190; the text-after-`-->` rule moved to R191; the sentence "a comment that comes after body text of the section is body text and stays where it is, so composition never gives a section an id or an edge its file does not declare" is left to R179, which already states it. The rule of which comments form a heading's run, restated before in R171, R172, R182, R183, R184, R186, and R187, is now stated once, in R171, and read as the shared run reader reads it: comments on consecutive lines from the first non-blank line after the heading.

Split again for #732 (the second cold spec judge's finding J5, 2026-12-17): the definition of the heading run moved to R192, the definition of an annotation comment to R193, and when a comment without the tag stays in the run to R183; R171 keeps the rule that composition takes a section's annotation comments and merge marker only from its heading run. R191 was reworded (finding J3) so its condition reads one way: the layer whose annotation keys the composed section carries.

Third pass for #732 (the third judge's finding F1): says "belong to the heading" for comments without the tag, as R183 does. R192 adds a comment that never closes to what ends the run (the third judge's finding F8), as the parser's run reader does.

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from Council 2026-12-17; removed sdd.from cyber-agentkit#660 Q70 O143; removed sdd.from cyber-agentkit#732 Q1 O1; removed sdd.from cyber-agentkit#732; added sdd.decided-by Council 2026-12-17; added sdd.decided-by cyber-agentkit#660 Q70; added sdd.decided-by cyber-agentkit#660 O143; added sdd.decided-by cyber-agentkit#732 Q1; added sdd.decided-by cyber-agentkit#732 O1; added sdd.decided-by cyber-agentkit#732.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from agent-instruction-language#D1; removed sdd.from ../../docs/agent-instruction-language.md D1; imports entry agent-instruction-language.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R190

Record before 2026-12-23: (directed, the one `ail` comment from the Council's cyber-agentkit#660 Q74 O153 "Yes, canonical", whose "passes `format --check`" the Council's 2026-12-17 answers override; scope from the Council 2026-12-17, "pod Q13 O29", "Q12, Q13: ok.", choosing "leave it; R190 covers composed output only, and its wording says so"; split for the Council 2026-12-17, "pod Q16", Council Q47: "q47: 'the spacing after the comments' - this is dropped.", then "o118.", choosing O118: "R190 says nothing about the spacing after the comments. Keeping the source's spacing stays a rule, stated only in R195 and R196 per Q10 O23. The rest of R190's behaviors are split into one directed statement each, with the Council's words."; split from R171 for cyber-agentkit#732)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#660 Q74 O153; removed sdd.from Council 2026-12-17; removed sdd.from cyber-agentkit#732; added sdd.decided-by cyber-agentkit#660 Q74; added sdd.decided-by cyber-agentkit#660 O153; added sdd.decided-by Council 2026-12-17; added sdd.decided-by cyber-agentkit#732.

The record of R189, which was retired into this statement and whose ID is not reused:

Record before 2026-12-17: induced, known limit, from the code, evidence: commit c37a04afc; R180; instruction-format R5

Retired for #732 (finding F8): folded into R190, the composed form, whose goal is that composed output passes `instruction format --check`.

The record of R198, which was retired (this statement, R195, R197, and R200 state the form) and whose ID is not reused:

Record before 2026-12-22: R198 (directed, the Council 2026-12-17, Council Q46, pod Q15, spec Q18: "q46: ok.", choosing O33: "place a directed statement naming V7 that the Council chose this exact form"; departs from check V7 by the Council's choice; re-pointed for R190's split by the Council's pod Q16 O118) The exact written form that R190, R195 to R197, and R200 give a composed section, one `ail` comment, its key order, and the blank lines around the run, is the Council's choice and part of what the consumer gets. Check V7 does not count that form as a pinned encoding. (UC1)

Retired: the form is stated by R190, R195 to R197, and R200, each with its own tests, so removing this rule changes no behavior.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R191

Record before 2026-12-23: (directed, relabelled by the Council 2026-12-17, "pod Q7 (Council Q26) O107": "o107", approving the directions and not the exact words; split from R171 for cyber-agentkit#732, from the Council's cyber-agentkit#732 Q2 O4)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from Council 2026-12-17; removed sdd.from cyber-agentkit#732; removed sdd.from cyber-agentkit#732 Q2 O4; added sdd.decided-by Council 2026-12-17; added sdd.decided-by cyber-agentkit#732; added sdd.decided-by cyber-agentkit#732 Q2; added sdd.decided-by cyber-agentkit#732 O4.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R192

Record before 2026-12-23: (directed, relabelled by the Council 2026-12-17, "pod Q7 (Council Q26) O107": "o107", approving the directions and not the exact words; split from R171 for cyber-agentkit#732, from the Council's cyber-agentkit#660 Q70 O143 and cyber-agentkit#732 Q1 O1; revised 2026-12-22 for cyber-agentkit#743, the Council's Q39 O92 on cyber-agentkit#735, which changed that a blank line ends the run)

Record before the split: see [R171](#r171).

For cyber-agentkit#743 (2026-12-22, with main merged): the words "the comments on consecutive lines from the first non-blank line" and "a blank line … ends it" no longer hold. The Council chose O92 for Q39 on the cyber-agentkit#735 thread, that a heading's comments continue across blank lines, and main's parser and run reader follow it (heading-comments R1, R4). So `## A`, `<!-- toc: false -->`, a blank line, `<!-- ail id: a -->` now gives the section the id `a`. R179, R183, and R199 rest on this definition and keep their words: none of them says that a blank line between comments ends the run.

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from Council 2026-12-17; removed sdd.from cyber-agentkit#732; removed sdd.from cyber-agentkit#660 Q70 O143; removed sdd.from cyber-agentkit#732 Q1 O1; removed sdd.from cyber-agentkit#743; removed sdd.from cyber-agentkit#735; added sdd.decided-by Council 2026-12-17; added sdd.decided-by cyber-agentkit#732; added sdd.decided-by cyber-agentkit#660 Q70; added sdd.decided-by cyber-agentkit#660 O143; added sdd.decided-by cyber-agentkit#732 Q1; added sdd.decided-by cyber-agentkit#732 O1; added sdd.decided-by cyber-agentkit#743; added sdd.decided-by cyber-agentkit#735.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R193

Record before 2026-12-23: (induced, relabelled by the Council 2026-12-17, "pod Q7 (Council Q26) O107": "o107"; split from R171 for cyber-agentkit#732, from .agents/spec/instruction-model/README.md K3, .agents/spec/instruction-model/README.md K16, .agents/spec/instruction-model/README.md R41)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from Council 2026-12-17; removed sdd.from cyber-agentkit#732; added sdd.decided-by Council 2026-12-17; added sdd.decided-by cyber-agentkit#732.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#K3; added sdd.from instruction-model#K16; added sdd.from instruction-model#R41; removed sdd.from .agents/spec/instruction-model/README.md K3; removed sdd.from .agents/spec/instruction-model/README.md K16; removed sdd.from .agents/spec/instruction-model/README.md R41; imports entry instruction-model.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

cyber-agentkit#942 (statement-override): without this, writing `remove` under a heading would drop the author's `depends` of that section, since R173 replaces the lower set when the upper layer writes any annotation. R173 itself is unchanged.

Ready round 1, commit c66ee07e6: C7 with R191 and R194, which write text as it was.

## R194

Record before 2026-12-23: (induced, src/references/resolve-reference.ts, from the code: the resolver returns a lone contribution's body as written, evidence — the resolver at a39a97dc1; placed 2026-12-17 so R190's scope can cite it, the Council's "pod Q13 O29"; R201 added to what does not apply 2026-12-22)

For #732 (2026-12-22, the cold spec judge's finding F4 on cyber-agentkit#735): R201 joins the statements that do not apply to a name returned as its file wrote it. A lone contribution whose file is not in canonical form is returned as written, so R201 read as contradicting this statement. Evidence: a lone opted-in contribution with three blank lines after its heading's annotation is returned with them, and `instruction format` would change it.

For cyber-agentkit#781 (2026-12-22): a file with Windows line endings is returned with plain ones, since every contribution is now read that way (resolve R223).

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from resolve-reference; removed sdd.from src/references/resolve-reference.ts; imports entry resolve-reference.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

Ready round 1, commit c66ee07e6: C7 with statement-override R256: a guide the override alone supplies printed the keys.

## R195

Record before 2026-12-23: (directed, the Council 2026-12-17, Q27 relayed as "pod Q8", O94: "Q8, where 'adding blank line as default' applies: O94: only after the heading. When composition writes, it adds a blank line between the heading and the comments; after the comments, it keeps whatever the source had (a blank line if one was there, none if not)."; and the Council 2026-12-17, "pod Q16", Council Q47: "q47: 'the spacing after the comments' - this is dropped.", then "o118.", choosing O118: "R190 says nothing about the spacing after the comments. Keeping the source's spacing stays a rule, stated only in R195 and R196 per Q10 O23. The rest of R190's behaviors are split into one directed statement each, with the Council's words."; which layer is the run's layer as R190 stated it, and the `combine` case from the code, "code-controller's finding D4" for cyber-agentkit#732; R5, R180)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#732; added sdd.decided-by cyber-agentkit#732.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R196

Record before 2026-12-23: (directed, the Council 2026-12-17, "pod Q10 O23", "spec Q17": "Q10: O23.", and the same choice as Council Q41 O97, asked "Do you choose O97 for Q41?": "yes", choosing "whatever the layer whose text follows had after its own run, or one blank line if that layer has no run"; reason: it needs no look-forward or HTML exception, and a mermaid or Marp code block may need its annotation right before it; and the Council 2026-12-17, "pod Q16", Council Q47: "q47: 'the spacing after the comments' - this is dropped.", then "o118.", choosing O118: "R190 says nothing about the spacing after the comments. Keeping the source's spacing stays a rule, stated only in R195 and R196 per Q10 O23. The rest of R190's behaviors are split into one directed statement each, with the Council's words."; which layer's text follows from the code, "code-controller's finding D4" for cyber-agentkit#732, and the no-text case from "Ready judge's finding F8"; R6, R195)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#732; added sdd.decided-by cyber-agentkit#732.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R197

Record before 2026-12-23: (directed, [heading-block](../../instruction-model/heading-block/README.md) R2 and R5, the Council 2026-12-22, which replace the Council's 2026-12-17 choice of a blank line always)

Record before 2026-12-22: R197 (directed, the Council 2026-12-17, pod Q14 O32: "Q14: O32.", choosing "leave as today (always a blank line after such comments)", and the same choice as Council Q45 O106: "q45: why? I expect no change. explain to me", then "o106"; reason: the Council expects no change; O31, keep the source's spacing, was not chosen; R183, R190) In a section composition writes, a heading run (R192) that holds no annotation comment and belongs to the heading (R183) is written right under the heading, with no blank line between, and one blank line always stands between it and the text that follows, whatever the source had there. (UC1)

The Council's later rules on cyber-agentkit#742 keep the source's spacing "whatever the last comment is" (heading-block R2) and give composition the same spacing (heading-block R5). Composition on main already did so.

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from Council 2026-12-22; removed sdd.from Council 2026-12-17; added sdd.decided-by Council 2026-12-22; added sdd.decided-by Council 2026-12-17.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from heading-block#R2; removed sdd.from `.agents/spec/instruction-model/heading-block/README.md` R2; imports entry heading-block.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R199

Record before 2026-12-23: (directed, the Council 2026-12-17, Q27 relayed as "pod Q8": "Since the html case requires look forward, and that's just one known case, let's simplify the rule by removing the blank line after part. We don't even require the blank line after heading. We just support with or without blank line, with adding blank line as default."; trimmed 2026-12-17 to what it adds to R192, the Council's "pod Q21 O45": "ok, to these: … Q21: O45."; split from R190 for the Council 2026-12-17, "pod Q16", Council Q47: "q47: 'the spacing after the comments' - this is dropped.", then "o118.", choosing O118: "R190 says nothing about the spacing after the comments. Keeping the source's spacing stays a rule, stated only in R195 and R196 per Q10 O23. The rest of R190's behaviors are split into one directed statement each, with the Council's words.")

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R200

Record before 2026-12-23: (directed, the Council 2026-12-17, Q27 relayed as "pod Q8", O94: "Q8, where 'adding blank line as default' applies: O94: only after the heading. When composition writes, it adds a blank line between the heading and the comments; after the comments, it keeps whatever the source had (a blank line if one was there, none if not)."; split from R190 for the Council 2026-12-17, "pod Q16", Council Q47: "q47: 'the spacing after the comments' - this is dropped.", then "o118.", choosing O118: "R190 says nothing about the spacing after the comments. Keeping the source's spacing stays a rule, stated only in R195 and R196 per Q10 O23. The rest of R190's behaviors are split into one directed statement each, with the Council's words.")

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R201

Record before 2026-12-23: (directed, the Council 2026-12-22, on "pod Q27": "do what a good engineer should do. generalize and identify pattern to see if it can be validated, and challenge if the rule make sense"; from the Council 2026-12-17, "pod Q20 O43")

For cyber-agentkit#742 (2026-12-22, with main merged): main's `instruction format` reads and keeps the spacing after a heading run (heading-block R2), so the condition R201 names is met. The statement is left as the Council approved it.

Record before 2026-12-22: R201 (directed, the Council 2026-12-17, pod Q20 O43: "ok, to these: … Q20: O43.", from the Council's pod Q11 O25: "Q11: O25.", choosing "change instruction-format R5 and R22 the same way (read with or without, keep the source's spacing after the run)", tracked in cyber-agentkit#742) Composed output passes `instruction format --check` once `instruction format` reads and keeps the spacing after a heading run as R195 and R196 do (cyber-agentkit#742). Until then, a failing `instruction format --check` on composed output whose only cause is that spacing is not a defect of composition. (UC1)

Reworded as a property for every input, since the condition is met. Its test composes every pair of 12 comment shapes and 3 texts under each merge marker, 5,184 in all. It found two defects, both fixed for #732: the notice of a combined section stood after the file's own comment, and a blank line stood between one layer's annotation and another tool's comment from the other layer.

The operator 166554, 2026-12-22, pod Q33 O74: a link to instruction-model R33, which defines opting in, is added after "a file that opts in"; no word of the statement changed.

For #732 (2026-12-22, the pod's finding Q35 on cyber-agentkit#735): a file's own comment over several lines, and list items' comments in the layers' text, still left the composed text out of canonical form. Composition now passes the composed text of a file that opts in, by comment or by its composed front matter, through the same function `instruction format` uses, so the rule holds for every input format accepts.

For cyber-agentkit#766 (2026-12-22): the example of a refused text was "such as one where two layers declare the same id". It also described two layers giving one section the same id, which R218 writes once, so it now reads "such as one where two sections carry the same id (R218)". The Council approved the wording: "q2: ok". The link to R221 is added for cyber-agentkit#768. The meaning is unchanged.

The record of the closed question Q23, whose ID is not reused:

The operator 166554, 2026-12-22, pod Q31: the question stays open; only its sentence that said R201 states the gap is corrected, since R201 was reworded as a property for every input.

Closed by the Council 2026-12-22, Q14 O12 ("approve"): `instruction format` keeps the source's spacing after a heading's comments since cyber-agentkit#742, as R195 and R196 do, so the gap the question named is gone.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R218

Record before 2026-12-23: (induced, from the code, 2026-12-22, for the cold spec judge's finding F8 on cyber-agentkit#735)

Added 2026-12-22 for the cold spec judge's finding F8 on cyber-agentkit#735: R201 leaves a text where two layers declare the same id outside its rule, and no statement said what composition does then. Evidence: an upper `## C`, `<!-- ail id: b -->` over a lower file whose `## B` declares `b` composes to both sections with `b` and no warning, and `instruction format` refuses it with `duplicate-id`; the same holds when the upper layer annotates `## A` with `b`, and under `combine`; an upper `## A`, `<!-- ail id: a -->` over a lower `## A` with `a` gives one `a`.

For cyber-agentkit#766 (2026-12-22): "or annotates another, with an id a lower section already declares" did not say whether "another" was a layer or a section. It now says a lower section, with an id another lower section declares. The meaning is unchanged.

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#735; added sdd.decided-by cyber-agentkit#735.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R221

Record before 2026-12-23: (approved, the Council 2026-12-22, cyber-agentkit#768 Q1 O2: "q1: ok.", choosing "only when the project section opts in itself")

Added 2026-12-22 for cyber-agentkit#768, which asked whether a managed opt-in reaches a project section. The Council chose O2, today's behavior: a team's text is not reformatted because of a file its author may never see. Windows line endings, which that issue also names, are left to cyber-agentkit#781: composition does not read their headings yet.

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#768 Q1 O2; added sdd.decided-by cyber-agentkit#768 Q1; added sdd.decided-by cyber-agentkit#768 O2.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R222

Record before 2026-12-23: (induced, from the code, 2026-12-22, for cyber-agentkit#768)

Added 2026-12-22 for cyber-agentkit#768, which asked where the notice goes when `instruction format` refuses the composed text. Evidence: with two sections of one id, the composed text has the introduction, the opt-in comment, and then the notice. Composition writes that order, and `instruction format` moves the comment next to the heading only in a text it accepts.

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#768; added sdd.decided-by cyber-agentkit#768.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R179

Record before 2026-12-23: (induced, from the code, revised within the Council's cyber-agentkit#660 Q70 O143 and Q71 O146 and cyber-agentkit#732 Q1 O1 and Q2 O4)

Record before 2026-12-17: induced, from the code, evidence: `src/references/reference-document.ts`, commit 208350b20; revision 1, from the Oracle's finding that composition moved a comment after a blank line under the heading and gave the section an id its file does not declare; revision 2, 2026-12-17, evidence: the Council's #660 Q70 O143 and Q71 O146, instruction-model R42: a blank line between the heading and the comment no longer makes the comment body text; revision 3, 2026-12-17, override: the words "a comment that spans more than one line" no longer hold; evidence: the Council's #732 Q1 O1 "ok" (composition reads a heading's comments as the parser does) and Q2 O4 "ok" (an annotation with text after its `-->` is kept as written)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#660 Q70 O143; removed sdd.from cyber-agentkit#732 Q1 O1; added sdd.decided-by cyber-agentkit#660 Q70; added sdd.decided-by cyber-agentkit#660 O143; added sdd.decided-by cyber-agentkit#732 Q1; added sdd.decided-by cyber-agentkit#732 O1.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R172

Record before 2026-12-23: (induced, from the code, revised within the Council's cyber-agentkit#660 Q70 O143 and Q71 O146 and cyber-agentkit#732 Q1 O1)

Record before 2026-12-17: induced, from the code, evidence: `src/references/reference-document.ts` `annotationPattern` and the section parser, which read annotation comments before or after a merge marker, and the tests that rely on it, commit c4599ca4b; revised from assumed, which gave only the id-comment-then-marker order, reason: it is the only order that keeps D1 in the contribution file itself, and the code reads both; revision 2, 2026-12-17, evidence: the Council's #660 Q70 O143 and Q71 O146, instruction-model R42: blank lines between the heading and the first annotation line are allowed; revision 3, 2026-12-17, within the Council's #732 Q1 O1, evidence: the cold spec judge's finding F1 on this spec: R182, R183, and R186 let a comment without the tag stand between the heading and the first annotation or marker, and the test `R172, R182: blank lines before a marker or another tool's comment still let the annotation after them be read` shows composition reads such a run

For #732 (the third judge's finding F1): comments without the tag among the annotations are those that belong to the heading (R183).

For #732 (the fourth judge's finding F8): the sentence "A marker after text applies nothing (R186)" is removed; R186 states it.

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#660 Q70 O143; removed sdd.from cyber-agentkit#732 Q1 O1; added sdd.decided-by cyber-agentkit#660 Q70; added sdd.decided-by cyber-agentkit#660 O143; added sdd.decided-by cyber-agentkit#732 Q1; added sdd.decided-by cyber-agentkit#732 O1.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R173

Record before 2026-12-23: (approved, the Council 2026-12-15, Q18 O40 "Own set replaces, id stays": "An upper layer that writes any annotation replaces the lower set, except `id`, which stays unless it writes its own. An upper layer that writes none keeps the lower set. Lower `depends` and notes can then be dropped by writing any annotation."; replaces the key-by-key rule of revision 3, reason: R170, directed by the Council in Q10, and the address keeps resolving through composition; amended 2026-12-17, cyber-agentkit#660 Q74 O153; citation re-pointed from R171 to R193 2026-12-17, the Council's "pod Q19 O41": "ok, to these: Q19: O41.")

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#660 Q74 O153; added sdd.decided-by cyber-agentkit#660 Q74; added sdd.decided-by cyber-agentkit#660 O153.

For cyber-agentkit#744: no longer cites `R171 to R193`, which names no place to look it up.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R180

Record before 2026-12-23: (induced, from the Council's Q18 O40 through R173, revised within the Council's cyber-agentkit#660 Q74 O153 and reconciled with R171 for cyber-agentkit#732, revised 2026-12-17 for "Ready judge's finding F4" on cyber-agentkit#732 so the form has one home in R190, and for the last two judges' findings F1 and F2 on cyber-agentkit#732 from the code, which replaces the lower set under an annotation-only `patch`)

Record before 2026-12-17: induced, the Council 2026-12-15, Q18 O40 via R173; revision 1, evidence: the Council's answer replaced the key-by-key merge and its duplicate-key rule; code `mergeNotes` in `src/references/reference-document.ts`, commit 16625887e, still merges by key and no longer agrees; revision 2, 2026-12-17, override: the words "carries the upper layer's annotation lines as written" (two comment lines when the lower layer has the id and the upper layer writes a `depends`) no longer hold; evidence: Council's #660 Q74 O153 "Yes, canonical. Composition writes a blank line between a heading and its annotation and one after, as format does. Composed output then reads the same as a formatted source and passes `format --check`", R171 revision 4, instruction-format R1 and R5, format merges consecutive annotation comments into one; revision 3, 2026-12-17, reconcile of R171 revision 5 for #732, evidence: R171 now keeps a section's annotations as written when one has text after its `-->` (instruction-format R26), and `canonicalNotes` in `src/references/reference-document.ts`, commit ae893f894, returns such annotations as written, in both the upper-layer and the kept-lower-set case, and `mergeNotes` writes a carried lower `id` alone, as the test `R171, R173: an upper layer with an annotation of its own keeps only the id of a two-line or trailing-text lower one (#732)` shows

For #732 (finding F2): the key order and the passing of `instruction format --check` moved to R190, and the text-after-`-->` rule to R191; R180 refers to both.

For #732 (the second judge's finding J3): says where a carried lower `id` goes when R191 writes the upper layer's comments as they were: as its own `ail` comment before them, as the composer writes it.

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#660 Q74 O153; removed sdd.from cyber-agentkit#732; added sdd.decided-by cyber-agentkit#660 Q74; added sdd.decided-by cyber-agentkit#660 O153; added sdd.decided-by cyber-agentkit#732.

For cyber-agentkit#744: no longer cites `Q18 O40`, which names no place to look it up.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R181

Record before 2026-12-23: (induced, from the code and .agents/spec/instruction-model/README.md R41, revised 2026-12-17 for "Ready judge's finding F6" on cyber-agentkit#732, and cut to links for the final judge's finding F3 on cyber-agentkit#732)

Record before 2026-12-17: induced, code, evidence: commit 16625887e; revised 2026-12-16 by the Oracle's reconcile finding F15 for #726, evidence: the instruction parser now reads only a tagged comment as an annotation, instruction-model R41, so the earlier statement that `<!-- note: x -->` counts is false

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#732; added sdd.decided-by cyber-agentkit#732.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#R41; removed sdd.from .agents/spec/instruction-model/README.md R41.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R182

Record before 2026-12-23: (induced, from R173's "id stays" and the Oracle's reconcile finding F14, revised within the Council's cyber-agentkit#660 Q70 O143 and Q71 O146 and cyber-agentkit#732 Q1 O1 and Q2 O4, and 2026-12-22 for cyber-agentkit#743)

Record before 2026-12-17: induced, R173 "id stays"; the Oracle's reconcile finding F14: R173 requires the id to survive composition, and a comment without the tag sits between the heading and the tagged id comment in real files; revised 2026-12-17, evidence: the Council's #660 Q70 O143 and Q71 O146, instruction-model R42, which lets blank lines stand between the heading and its annotation; revision 2, 2026-12-17, evidence: the Council's #732 Q1 O1 "ok" (composition reads a heading's comments as the parser does) and Q2 O4 "ok" (an annotation with text after its `-->` is kept as written): a comment without the tag over several lines no longer makes the run text

For #732 (finding F2): the run rule and the composed layout are left to R171 (R192 since the second split) and R190, which R182 now cites.

For #732 (the second judge's finding J6): the quote of R173's "the first non-blank line after its heading" is replaced by where R192 starts the run.

For #732 (the third judge's finding F1): names the comment without the tag as one that belongs to the heading (R183).

For #732 (the fourth judge's finding F3): says where R190's one `ail` comment stands when comments without the tag stand between annotation comments: where the run's first annotation comment stood, as the composer and the shared run reader write it.

For cyber-agentkit#743 (2026-12-22, with main merged): adds that the run is written with no blank line between its comments. Blank lines between comments ended the run before, so the case could not arise.

For #732 (2026-12-22, the cold spec judge's finding F5 on cyber-agentkit#735): says that comments R191 writes as they were also stand with no blank line between them, and stand where R190's one comment would, so R191 and this statement do not read as two rules (worded as full clauses for the second round's finding F3). Evidence: an upper layer `## A`, `<!-- ail id: a --> note`, a blank line, `<!-- ail depends: #b -->` composes to the two comments on consecutive lines, which `instruction format` leaves as it is.

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#660 Q70 O143; removed sdd.from cyber-agentkit#732 Q1 O1; removed sdd.from cyber-agentkit#743; added sdd.decided-by cyber-agentkit#660 Q70; added sdd.decided-by cyber-agentkit#660 O143; added sdd.decided-by cyber-agentkit#732 Q1; added sdd.decided-by cyber-agentkit#732 O1; added sdd.decided-by cyber-agentkit#743.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R183

Record before 2026-12-23: (induced, from the code, R179, and R181; its exception to R195 and R196 kept here and R196's text left as it is, the operator 166554, 2026-12-22, "pod Q30 O68")

Record before 2026-12-17: induced, from the code, evidence: `src/references/reference-document.ts` `parseSections`, commit 9d2adc3f0; R179, R181

For #732 (finding F2): the marker's run rule is left to R171 (R192 since the second split) and R186.

For #732 (the second judge's findings J2 and J5): states when a comment without the tag stays in the heading run, moved from R171, and no longer calls such a comment the section's "own", a word R179 keeps for annotation comments.

For #732 (the third judge's finding F1): a comment without the tag "belongs to the heading" in place of "stays in the run", since R192's run holds every comment in a row, and "no blank line stands between the heading and the run" in place of "starts on the line right after the heading", since R192 passes over blank lines first.

For #732 (2026-12-22, evidence: the property test of R201): says where such a comment is written when another layer annotates the section. Before, a blank line stood between the two, which `instruction format` removes.

For #732 (2026-12-22, the cold spec judge's finding F6 on cyber-agentkit#735): the last sentence named no layer and cited R201 for a position R201 does not state. It now names the case by the run's layer and the layer whose text follows (R196), says that the comment joins the run and keeps its own layer's spacing after it in place of R195 and R196, and cites R192 for the run and heading-block R4 for the spacing (the second round's findings F1 and F2). Evidence: a lower `## A`, a blank line, `<!-- toc: false -->`, `base` under an upper `## A`, `<!-- ail id: a -->` composes to `## A`, a blank line, `<!-- ail id: a -->`, `<!-- toc: false -->`, `base`; with a blank line between the comment and `base` in the lower layer, that blank line is kept; and an upper `## A`, a blank line, `<!-- toc: false -->`, `mine` over a lower `## A`, `<!-- ail id: a -->` composes to `## A`, a blank line, `<!-- ail id: a -->`, `<!-- toc: false -->`, `mine`. Each is canonical.

The operator 166554, 2026-12-22, pod Q30 O68: R196's text stays as the Council directed it, and the exception for a comment that joins the run lives in this statement.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R184

Record before 2026-12-23: (induced, from the code, R171, R172, R173, and R182, revised within the Council's cyber-agentkit#660 Q74 O153, and 2026-12-17 for the Council's Q27 O94 on R190, and 2026-12-17 from the code, "code-controller's finding D4" for cyber-agentkit#732: a run with no blank line before it is handled the same, and re-pointed to R195 and R200 for the Council's "pod Q16 O118", and cut to links for the confirming judge's finding F4 on cyber-agentkit#732)

Record before 2026-12-17: induced, from the code, evidence: `src/references/reference-document.ts` `pickSections`, commit 9d2adc3f0; R171, R172, R173, R182

For #732 (finding F2): the composed layout is left to R190.

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#660 Q74 O153; removed sdd.from cyber-agentkit#732; added sdd.decided-by cyber-agentkit#660 Q74; added sdd.decided-by cyber-agentkit#660 O153; added sdd.decided-by cyber-agentkit#732.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R185

Record before 2026-12-23: (induced, from the code and .agents/spec/instruction-model/README.md R61)

Record before 2026-12-17: induced, from the code, evidence: the shared reader `src/instruction-language/heading-annotation-run.ts` that composition uses since commit e9bfe6eeb, and its `heading-annotation-run.spec.md`; R171, R179; instruction-model R61

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#R61; removed sdd.from .agents/spec/instruction-model/README.md R61.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R186

Record before 2026-12-23: (induced, from the Oracle's reconcile finding F15 for cyber-agentkit#660, the code, R172, R183, and .agents/spec/instruction-model/README.md R42, .agents/spec/instruction-model/README.md R61)

Record before 2026-12-17: induced, the Oracle's reconcile finding F15 for #660, 2026-12-17, evidence: before commit d3c0567d3, for `## A`, a blank line, `<!-- toc: false -->`, `<!-- merge: replace -->`, composition applied `replace` and kept the toc comment, which contradicted this rule, and with one more blank line between the two comments the marker was not applied and appeared in the composed output; commit d3c0567d3 changed `src/references/reference-document.ts` so that both cases apply nothing and the marker is dropped, including an unused marker before the file's first heading; R172, R183; instruction-model R42, R61

For #732 (finding F2): where a marker may stand is left to R171 (R192 since the second split) and R172.

For #732 (the second judge's finding J2): "a comment without the tag that is not the section's own" now reads "that R183 makes text".

For #732 (the third judge's finding F1): "that R183 makes text" now reads "that does not belong to the heading (R183)".

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#660; added sdd.decided-by cyber-agentkit#660.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#R42; added sdd.from instruction-model#R61; removed sdd.from .agents/spec/instruction-model/README.md R42; removed sdd.from .agents/spec/instruction-model/README.md R61.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R187

Record before 2026-12-23: (induced, from the code, R185, .agents/spec/instruction-model/README.md R61, and .agents/spec/instruction-format/README.md R5, .agents/spec/instruction-format/README.md R188 folded in for cyber-agentkit#732, revised 2026-12-17 for the Council's Q27 O94 on R190: the one blank line it wrote before an indented marker is now what the source had, re-pointed to R195 for the Council's "pod Q16 O118", and cut to a link for the confirming judge's finding F4 on cyber-agentkit#732)

Record before 2026-12-17: induced, 2026-12-17, evidence: before commit d3c0567d3, `src/references/reference-document.ts` applied a merge marker indented four spaces or more, while R185 says such a comment is text; the code now follows R185; revision 1, 2026-12-17, evidence: the shared reader `src/instruction-language/heading-annotation-run.ts` and its run spec E1 end the heading's annotation run at an indented marker as at any text, commit c37a04afc; instruction-model R61, instruction-format R5

For #732 (findings F2 and F8): that an indented marker ends the run is left to R171 (R192 since the second split); R188 folded in.

For #732 (the second judge's finding J4): its blank line is the one exception besides R190's layout, which also sets blank lines.

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#732; added sdd.decided-by cyber-agentkit#732.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#R61; added sdd.from instruction-format#R5; removed sdd.from .agents/spec/instruction-model/README.md R61; removed sdd.from .agents/spec/instruction-format/README.md R5; imports entry instruction-format.

The record of R188, which was retired into this statement and whose ID is not reused:

Record before 2026-12-17: induced, from the code, evidence: `hasBody` in `src/references/reference-document.ts`, commit c37a04afc; R187

Retired for #732 (finding F8): folded into R187, whose text now says that such a marker counts as the section's body and prints.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R178

Record before 2026-12-23: (induced, from the code, revised 2026-12-17 for "Ready judge's finding F1" on cyber-agentkit#732, and for the final judge's finding F1)

Record before 2026-12-17: induced, from the code, evidence: `src/references/reference-document.ts`, commit 208350b20

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#732; added sdd.decided-by cyber-agentkit#732.

For cyber-agentkit#867: the use case cited is resolve's UC1, which another spec declares; the citation is now the annotation's `resolve#UC1`, which the graph checks, and the words are unchanged. Updated through the command: text; added sdd.serves resolve#UC1.

## R170.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts; imports entry reference-document.

## R170.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R170.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R170.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R170.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R171.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R171.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R171.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R171.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R171.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R171.6

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R171.7

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R171.8

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R171.9

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R171.10

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R171.11

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R171.12

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R172.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R172.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R172.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R172.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.6

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.7

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.8

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.9

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.10

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.11

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.12

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.13

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.14

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.15

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R173.16

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R180.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R180.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R180.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R180.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R180.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R180.6

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R180.7

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R180.8

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R180.9

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R178.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R178.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R178.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R178.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R178.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R179.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R181.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R181.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R181.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R181.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R181.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R182.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R182.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R182.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R182.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R182.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R182.6

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R182.7

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R182.8

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R182.9

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R183.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R183.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R183.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R183.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R183.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R184.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R184.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R184.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R184.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R184.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R184.6

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R184.7

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R184.8

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R185.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R185.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R186.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R186.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R186.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R186.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R186.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R186.6

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R186.7

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R186.8

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R187.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R187.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R187.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R187.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R187.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R190.15

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R190.16

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R190.17

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R190.18

Record before 2026-12-23: (induced, from src/references/resolve-reference.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from resolve-reference; removed sdd.from src/references/resolve-reference.ts; imports entry resolve-reference.

## R191.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R191.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R191.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R191.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R192.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R192.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R192.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R192.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R192.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R192.6

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R192.7

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R192.8

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R192.9

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R193.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R193.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R193.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R193.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R193.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R194.1

Record before 2026-12-23: (induced, from src/references/resolve-reference.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from resolve-reference; removed sdd.from src/references/resolve-reference.ts.

## R194.2

Record before 2026-12-23: (induced, from src/references/resolve-reference.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from resolve-reference; removed sdd.from src/references/resolve-reference.ts.

## R195.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R195.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R195.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R195.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R195.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R195.6

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R195.7

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R195.8

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R195.9

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R195.10

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R195.11

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R196.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R196.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R196.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R197.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R199.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R199.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R199.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R199.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R200.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R200.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R200.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R200.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R201.6

Record before 2026-12-23: (induced, from src/references/canonical-composed-text.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from canonical-composed-text; removed sdd.from src/references/canonical-composed-text.ts; imports entry canonical-composed-text.

## R201.4

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R201.5

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R201.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R201.2

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R201.3

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R218.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.

## R221.1

Record before 2026-12-23: (induced, from src/references/resolve-reference.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from resolve-reference; removed sdd.from src/references/resolve-reference.ts.

## R221.2

Record before 2026-12-23: (induced, from src/references/reference-project-sections.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-project-sections; removed sdd.from src/references/reference-project-sections.ts; imports entry reference-project-sections.

## R221.3

Record before 2026-12-23: (induced, from src/references/reference-project-sections.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-project-sections; removed sdd.from src/references/reference-project-sections.ts.

## R222.1

Record before 2026-12-23: (induced, from src/references/reference-document.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from reference-document; removed sdd.from src/references/reference-document.ts.
