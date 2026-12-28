---
spec-type: behavioral
metadata:
  ail: "0.1"
  ail.imports.resolve: ../resolve/README.md
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.instruction-model: ../../instruction-model/README.md
  ail.imports.resolve-reference: ../../../../src/references/resolve-reference.ts
  ail.imports.heading-block: ../../instruction-model/heading-block/README.md
  ail.imports.instruction-format: ../../instruction-format/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# reference/annotations — composition carries each section's annotation comments through the layers

Part of [reference](../README.md). Its What, key terms, actors, adapters, names, and output contract apply here;
IDs are shared across the parent and its children.

[resolve](../resolve/README.md) says which contributions compose a name. This child says what composition does with a
section's annotation comments and merge marker, and with the blank lines around them. The record behind the statements
is in [changes](changes.md).

## Use Cases

These extend [resolve](../resolve/README.md) UC1, resolve names.

  - **UC1.24** (induced) A comment under a heading that follows body text, is indented four spaces or more, or is a comment without the tag that does not belong to the heading (R183), is text: it gives the section no id or edge, and a merge marker after text, or indented, applies nothing.
    <!-- ail sdd.from: R179, R182, R183, R185, R186, R187 -->
  - **UC1.25** (induced) An annotation under a heading written over several lines, or with text after its `-->`, is the section's own: its id stays through a patch, and with text after `-->` its annotations are written as they were.
    <!-- ail sdd.from: R171, R180, R182, R191, R192; sdd.decided-by: cyber-agentkit#732 {Q1, O1}, cyber-agentkit#732 {Q2, O4} -->

## Criteria

Edge IDs are in [realization](realization.md).

**Annotation composition**

- **R170** (directed) A section that declares an id in a contribution keeps it through composition, so a layered reference is read by its sections. (`UC1`)
  <!-- ail sdd.decided-by: Council 2026-12-15 {Q10, O23}; sdd.serves: resolve#UC1 -->
- **R171** (directed) Composition takes a section's annotation comments (R193) and its merge marker from its heading run (R192) and from nowhere else; which comments without the tag belong to the heading is as R183 says. (`UC1`)
  <!-- ail sdd.from: R190, R191, R192, R193, agent-instruction-language#D1; sdd.decided-by: Council 2026-12-17, cyber-agentkit#660 {Q70, O143}, cyber-agentkit#732 {Q1, O1}, cyber-agentkit#732, Council 2026-12-17 {Q10, O23}, cyber-agentkit#660 {Q71, O146}, cyber-agentkit#660 {Q74, O153}, cyber-agentkit#732 {Q2, O4}; sdd.serves: resolve#UC1 -->
- **R190** (directed) In a section composition writes, not a name returned as its file wrote it (R194), a heading run (R192) that holds annotation comments in a contribution has them written as one `ail` comment, as format merges consecutive annotations (instruction-format R1; R180): `id` first, then `depends`, then the other keys in the order written, a key a layer's annotations repeat written each time it appears. Where that comment stands among comments without the tag is as R182 says. (`UC1`)
  <!-- ail sdd.from: R171; sdd.decided-by: cyber-agentkit#660 {Q74, O153}, Council 2026-12-17, cyber-agentkit#732, Council 2026-12-17 Q47; sdd.serves: resolve#UC1 -->
- **R191** (directed) When an annotation comment of the layer whose annotation keys the composed section carries has text after its `-->`, that layer's annotation comments are written as they were, in place of R190's one `ail` comment, as format keeps them (instruction-format R26). (`UC1`)
  <!-- ail sdd.from: R171; sdd.decided-by: Council 2026-12-17, cyber-agentkit#732, cyber-agentkit#732 {Q2, O4}; sdd.serves: resolve#UC1 -->
- **R192** (directed) A section's **heading run** is the comments under its heading as the instruction parser reads them (instruction-model R42, R61; [heading-comments](../../instruction-model/heading-comments/README.md) R1, R4): blank lines after the heading are passed over, and the comments from the first non-blank line, a comment over several lines included, form the run; blank lines between those comments do not end it. Any other line, a comment that never closes, or a comment indented as R185 says ends it. This is the one definition of the heading run in this spec. (`UC1`)
  <!-- ail sdd.from: R171; sdd.decided-by: Council 2026-12-17, cyber-agentkit#732, cyber-agentkit#660 {Q70, O143}, cyber-agentkit#732 {Q1, O1}, cyber-agentkit#743, cyber-agentkit#735, cyber-agentkit#743 {Q39, O92}; sdd.serves: resolve#UC1 -->
- **R193** (derived) A section's **annotation comment** is a tagged comment `<!-- ail … -->` of its heading run (R192) that the instruction parser reads as an annotation (open `key: value` pairs, such as `id`, `depends`, or `owner`, instruction-model K3, K16); a `depends`-only comment counts. The keys `remove` and `over` ([statement-override](../statement-override/spec.md) K53, K54) are no part of an annotation: they are taken out before the criteria of this spec read the text, so none of them, R191 and R194 included, writes one, and a comment that holds nothing else is not an annotation. A merge marker is not one, and neither is a comment without the tag (instruction-model R41); in these criteria a comment without the tag is one that is neither tagged nor a merge marker, such as `<!-- toc: false -->`. This is the one definition of a section's annotation in this spec. (`UC1`)
  <!-- ail from: R171, instruction-model#K3, instruction-model#K16, instruction-model#R41, cyber-agentkit#942, Council 2026-12-17, cyber-agentkit#732 -->
  <!-- ail sdd.from: R171, instruction-model#K3, instruction-model#K16, instruction-model#R41, cyber-agentkit#942; sdd.decided-by: Council 2026-12-17, cyber-agentkit#732; sdd.serves: resolve#UC1; sdd.why: “o107” -->
- **R194** (derived) A Markdown name whose main document only one contribution supplies, with no merge marker in it and nothing removed, is returned as that file's body wrote it, blank lines included, its line endings read as [resolve](../resolve/README.md) R223 says, and its front matter and what [statement-override](../statement-override/spec.md) R256 keeps from the agent left out: composition writes none of its sections, so R190, R195 to R197, R200, and R201 do not apply to it. (`UC1`)
  <!-- ail from: R201, resolve-reference, cyber-agentkit#942 -->
  <!-- ail sdd.from: R201, resolve-reference, cyber-agentkit#942; sdd.serves: resolve#UC1; sdd.why: the resolver returns a lone contribution's body as written, evidence — the resolver at a39a97dc1 -->
- **R195** (directed) In a section composition writes, not a name returned as its file wrote it (R194), between a heading run (R192) that holds annotation comments (R193) and the text that follows it, composition keeps what the run's layer had between its run and its own text: one blank line when that layer had one or more, none when it had none. The run's layer is the layer whose annotation comments the composed section carries (R180): the upper layer when it writes any, under `patch` or `combine`, otherwise the lower layer whose set is kept. So under `combine`, when the upper layer writes an annotation comment and has text, the upper layer's spacing stands before the lower layer's text that then follows the run. (`UC1`)
  <!-- ail sdd.from: R190, resolve#R5, R180; sdd.decided-by: cyber-agentkit#732, Council 2026-12-17 Q27, Council 2026-12-17 O94, Council 2026-12-17 Q47; sdd.serves: resolve#UC1 -->
- **R196** (directed) When the run's layer of R195 has no text after its run, such as an upper layer that writes only annotation comments, so `patch` keeps the lower layer's text (R6), composition keeps instead what the layer whose text follows had between its own run and its text, and writes one blank line when that layer has no run. The layer whose text follows the run is the layer whose text comes first after it: under `patch`, the upper layer when it has text, otherwise the lower layer whose text is kept; under `combine`, the lowest layer that has text. When no layer has text after the run, the composed section ends with its run, and neither this nor R195 applies. (`UC1`)
  <!-- ail sdd.from: resolve#R6, R195; sdd.decided-by: cyber-agentkit#732, Council 2026-12-17 Q47; sdd.serves: resolve#UC1 -->
- **R197** (directed) In a section composition writes, a heading run (R192) that holds no annotation comment and belongs to the heading (R183) is written right under the heading, with no blank line between. Between it and the text that follows, composition keeps what the layer whose text follows had after its own run: one blank line when that layer had one or more, none when it had none, and one when that layer has no run. (`UC1`)
  <!-- ail sdd.from: heading-block#R5, heading-block#R2; sdd.decided-by: Council 2026-12-22, Council 2026-12-17; sdd.serves: resolve#UC1 -->
- **R199** (directed) Composition reads a section's heading run (R192) the same with or without a blank line between the run and the text after it. (`UC1`)
  <!-- ail sdd.from: R192, R190; sdd.decided-by: Council 2026-12-17 Q27, Council 2026-12-17 Q47; sdd.serves: resolve#UC1 -->
- **R200** (directed) In a section composition writes, not a name returned as its file wrote it (R194), one blank line stands between the heading and a heading run (R192) that holds annotation comments (R193), whatever the source had there. (`UC1`)
  <!-- ail sdd.from: R190; sdd.decided-by: Council 2026-12-17 Q27, Council 2026-12-17 O94, Council 2026-12-17 Q47; sdd.serves: resolve#UC1 -->
- **R201** (directed) Whatever comments and spacing the layers hold, the composed text of a file that opts in ([instruction-model](../../instruction-model/README.md) R33) is in canonical form: `instruction format` leaves it as it is, and `instruction format --check` passes. A text `instruction format` refuses, such as one where two sections carry the same id (R218), is outside this rule. Which texts opt in is as R221 says. (`UC1`)
  <!-- ail sdd.serves: resolve#UC1 -->
- **R218** (induced) When the layers give two sections under one parent the same id, such as an upper layer that adds a section with an id a lower section already declares, or annotates a lower section with an id another lower section declares, composition writes each section's id as R173 says, drops neither, and gives no warning, so the composed text declares the id twice and is a text R201 leaves outside its rule. When two layers declare the same id on one section, it is written once, as R173 says. (`UC1`)
  <!-- ail sdd.decided-by: cyber-agentkit#735; sdd.serves: resolve#UC1 -->
- **R221** (approved) The main document opts in when its composed result does, whichever layer holds the opt-in, the managed layer included. A project section the managed contribution changes opts in only when the project's own file does, by its front matter or its comment; an opt-in that only the managed contribution holds does not reach it. (`UC1`)
  <!-- ail from: cyber-agentkit#768 {Q1, O2} -->
  <!-- ail sdd.decided-by: cyber-agentkit#768 {Q1, O2}; sdd.serves: resolve#UC1 -->
- **R222** (induced) When `instruction format` refuses the composed text, the text is given as composed, and the joined-text notice of R5 stands right before the first heading, after the file's own opt-in comment. In a text format accepts, the notice stands before that comment (R201). (`UC1`)
  <!-- ail sdd.decided-by: cyber-agentkit#768; sdd.serves: resolve#UC1 -->
- **R179** (induced) In composition only an annotation comment (R193) counts as a section's own; a comment that follows body text of the section is plain text of the section, so it is neither moved to the lines after the heading nor kept across layers, and composition creates no id or edge the file does not declare. (`UC1`)
  <!-- ail sdd.decided-by: cyber-agentkit#660 {Q70, O143}, cyber-agentkit#732 {Q1, O1}, cyber-agentkit#660 {Q71, O146}, cyber-agentkit#732 {Q2, O4}; sdd.serves: resolve#UC1 -->
- **R172** (induced) A section's annotation comments and its merge marker may stand in either order in its heading run (R192), with comments without the tag that belong to the heading (R183) among them; composition reads both, and the marker is no part of the result. (`UC1`)
  <!-- ail sdd.decided-by: cyber-agentkit#660 {Q70, O143}, cyber-agentkit#732 {Q1, O1}, cyber-agentkit#660 {Q71, O146}; sdd.serves: resolve#UC1 -->
- **R173** (approved) A section's annotation comments (R193) belong to its heading across layers. When a layer's operation changes the section's text (`patch` text, `combine`), an upper layer that writes any annotation replaces the lower layer's annotation set, except `id`, which stays unless the upper layer writes its own; an upper layer that writes none keeps the lower set. A lower `depends` or note can therefore be dropped by writing any annotation. The composed section writes its annotation comments as R190 says, never in the middle of its body. The joined-text notice of R5 comes before the section, so it never stands between a heading and its annotation comments. (`UC1`)
  <!-- ail from: cyber-agentkit#660 {Q74, O153}, Council 2026-12-15 {Q18, O40} -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 {Q74, O153}, Council 2026-12-15 {Q18, O40}; sdd.serves: resolve#UC1 -->
- **R180** (induced) R173's replacing of the lower layer's annotation set (R193) holds also for an upper layer under `patch` that writes only annotation comments and no text, whose text R6 leaves as the lower layer's; under a `replace` merge marker, R178 holds instead. The composed section's keys are written as R190 says, or as R191 says when it applies. A lower `id` carried alone under an upper layer's annotation keeps none of the lower comment's other keys or its text after `-->`: it goes into the comment R190 writes, or, when R191 writes the upper layer's comments as they were, into a comment of its own, written as R190 says, before them. (`UC1`)
  <!-- ail sdd.from: R171, R190; sdd.decided-by: cyber-agentkit#660 {Q74, O153}, cyber-agentkit#732, cyber-agentkit#732 F2; sdd.serves: resolve#UC1 -->
- **R181** (induced) Composition keeps an annotation comment (R193) with any key, such as `<!-- ail owner: me -->`, on the lines after the heading and layers it as R173 and R180 say; a comment without the tag, such as `<!-- note: x -->`, belongs to the heading or is text as R183 says, and composition does not move it (R182, R179). (`UC1`)
  <!-- ail sdd.from: instruction-model#R41; sdd.decided-by: cyber-agentkit#732; sdd.serves: resolve#UC1 -->
- **R182** (induced) A comment without the tag that belongs to the heading (R183), on one line or several, before or between its annotation comments (R193), does not stop the annotation from being the section's own: composition keeps the section's tagged `id` through every layer, as R173 says. Composition does not move such a comment: it stays where it stood in the run, in source order, and the one `ail` comment of R190, or the comments R191 writes as they were, stand where the run's first annotation comment stood. The run, which starts where R192 says, is written as R190, or R191 when it applies, and R200 say, and all its comments, those R191 writes as they were too, stand on consecutive lines, with no blank line between ([heading-block](../../instruction-model/heading-block/README.md) R4, R5). (`UC1`)
  <!-- ail sdd.decided-by: cyber-agentkit#660 {Q70, O143}, cyber-agentkit#732 {Q1, O1}, cyber-agentkit#743, cyber-agentkit#660 {Q71, O146}, cyber-agentkit#732 {Q2, O4}; sdd.serves: resolve#UC1 -->
- **R183** (induced) A comment without the tag in a section's heading run (R192) belongs to the heading when the run holds an annotation comment (R193) or no blank line stands between the heading and the run. Otherwise it is plain text of the section, written as it was: composition gives the section no id or edge from it and keeps it as R179 keeps any plain text. When the text that follows a composed run opens with such a comment, and the run's annotation comments come from a layer other than the one whose text follows (R196), as when an upper layer under `patch` writes only an annotation comment over a lower layer's text, or writes no annotation and text that opens with the comment, the comment joins that run (R192): it is written on the line after the run's last comment, with no blank line between ([heading-block](../../instruction-model/heading-block/README.md) R4), and the text after it keeps the spacing its layer had after the comment, in place of what R195 and R196 give. (`UC1`)
  <!-- ail sdd.from: R179, R181, R195, R196; sdd.serves: resolve#UC1 -->
- **R184** (induced) When a layer's contribution keeps only chosen sections of a document (the selection of K16, with its sections), a chosen section whose heading run (R192) holds an annotation comment (R193), with or without a blank line between the heading and the run, keeps its id and its other annotation comments, and is written as R190, R195, R200, and R182 say. The section's merge marker, no part of the result (R172), does not change that. (`UC1`)
  <!-- ail sdd.from: R171, R172, R173, R182, R190; sdd.decided-by: cyber-agentkit#660 {Q74, O153}, cyber-agentkit#732, cyber-agentkit#660 {Q27, O94}; sdd.serves: resolve#UC1; sdd.why: a run with no blank line before it is handled the same, and re-pointed to R195 and R200 for the Council's "pod Q16 O118", and cut to links for the confirming judge's finding F4 on cyber-agentkit#732 -->
- **R185** (induced) A comment indented four spaces or more (a tab counts as four) is text, as an indented code block, not an annotation: composition does not read it as the section's own, moves it nowhere, and creates no id or edge from it. (`UC1`)
  <!-- ail sdd.from: instruction-model#R61; sdd.serves: resolve#UC1 -->
- **R186** (induced) A merge marker applies only from the section's heading run (R192), as R172 says. A marker after text applies to nothing, and the section keeps the default merge: after body text, or after a comment without the tag that does not belong to the heading (R183), whether the two are on consecutive lines or have blank lines between them. A merge marker never appears in composed output, applied or not, nor in what `reference load` and `excerpt` print, except that an indented one is text and prints (R187). An unused marker before the file's first heading is likewise dropped. (`UC1`)
  <!-- ail sdd.from: R172, R183, instruction-model#R42, instruction-model#R61; sdd.decided-by: cyber-agentkit#660; sdd.serves: resolve#UC1 -->
- **R187** (induced) A merge marker is a comment for R185: one indented as R185 says is text, so it applies nothing and the section keeps its default merge. As text it is part of the section's body: a section that holds only such a marker is not empty, and the marker prints, so the consumer reads it as the file wrote it. It is text after the run, so R195 spaces it from the section's annotation. (`UC1`)
  <!-- ail sdd.from: R185, R190, instruction-model#R61, instruction-format#R5; sdd.decided-by: cyber-agentkit#732, cyber-agentkit#732 {Q27, O94}; sdd.serves: resolve#UC1; sdd.why: the one blank line it wrote before an indented marker is now what the source had, re-pointed to R195 for the Council's "pod Q16 O118", and cut to a link for the confirming judge's finding F4 on cyber-agentkit#732 -->
- **R178** (induced) A section that a `replace` merge marker puts in place of everything below carries only the annotation comments (R193) its own layer's text carries, and none from a lower layer; R173's keeping of the lower layer's annotation comments names only `patch` with text and `combine`, and R180 adds `patch` with annotation comments and no text. That layer is the run's layer of R195, and its text is the text that follows the run. (`UC1`)
  <!-- ail sdd.decided-by: cyber-agentkit#732; sdd.serves: resolve#UC1 -->

## Open questions

None.

The statements' sources are also covered by [resolve](../resolve/README.md) Q22.
