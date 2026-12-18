---
spec-type: behavioral
---

# reference/resolve — a name is answered with the document its contributions compose, with a trace of why

Part of [reference](../README.md). Its What, key terms, actors, adapters, names, and output contract apply here;
IDs are shared across the parent and its children.

## Use Cases

### UC1 — Resolve names (A1.1)

- **Trigger:** a consumer's instructions name one or more references to load.
- **Entry points:** Skill: the `reference` skill's Load mode, which runs `load`. Code: `loadReference`.
- **Inputs:** one or more names; the root (K18); the calling skill's folder, for the `default` tier; the detected
  harness.
- **Outcome:** for each name, in the order asked, with status `found`, its resolved reference (K28): the main document
  (K23), composed as each contribution's `extends` and `merge` declare, followed by each project section below the root,
  in path order, each wrapped with the folder it applies to (R44). The managed contribution applies over the main
  document and over each project section (K27). Every project section in a folder git does not ignore is inlined (N17).
  No contribution's frontmatter is part of it, and no merge marker is, as R186 says. A section's annotation comments are part of it (R171), so each section of a layered reference keeps its id and its other annotations, written in the form R190, R195 to R197, and R200 give. The main document's
  composed front matter (K49) is read apart from it.
- **Success:** (induced from the Outcome above) each name asked for comes back with its status and, when `found`, the document its contributions compose; a fault in one name leaves the others answered.
- **Extensions:** each name resolves on its own; a fault in one never stops the others.
  - UC1.1 No contribution answers: status `missing`, with the reason: no tier holds the name; the plugin a qualified
    name asks for is not installed; or a `merge: remove` contribution leaves nothing, so a consumer tells a name turned
    off from one that does not exist. The message and the trace name that contribution; they are not a contract (R39).
  - UC1.2 Its contributions cannot be put in one order: status `ambiguous`. The record carries the options. The message
    and the trace name the contributions in conflict and the cause; they are not a contract (R39).
  - UC1.5 A contribution has malformed frontmatter, an unknown `merge`, or a bad `extends`: it still answers, with a
    warning and the documented default (R105, R7, R106). A `merge: remove` contribution with a body: the body is
    ignored, with a warning, and the remove still applies.
  - UC1.6 Only `<name>.md` and `<name>/README.md` answer a name. Both in one folder: the first answers, and the other
    is ignored with a warning.
  - UC1.8 The document fails its interface check: still answered, with a warning.
  - UC1.10 A plugin's contribution answers over the default contribution, and no selection names it: still answered,
    with a warning naming the plugin and how to pick (UC9). The warning stops once a written `extends`, whether a
    selection (UC9) or a customization, names the plugin or the default. A plugin whose own `extends` names `default`
    has placed the default itself, so it gets no warning (R56).
  - UC1.21 A plugin holds the name, and the `repo` or `user` `extends` that builds the stack neither places it nor
    declines it (K35): still answered, with a warning naming the plugin and how to add it, or leave it out, with
    Customize mode (UC9). The warning stops once a customizer writes picks that place or decline it (R113).
  - UC1.13 A section matches no section below, or a document repeats a heading: still answered, as R6 and R7 say.
  - UC1.14 A generated document it uses is stale (K26): still answered, with a warning naming each changed or missing
    source and how to revise it (UC20).
  - UC1.16 No main document, but project sections exist: status `found`, with only the project sections. A generated
    section whose recorded sources are gone is stale (UC1.14).
  - UC1.17 A name whose main document is not Markdown gets no project sections: a Markdown project section found for it
    is not delivered, and neither is a non-Markdown file in a project folder, each with a warning (R99).
  - UC1.19 A project section holds `merge`, `extends`, `implements`, or `aliases` (K24): the key is ignored, with a
    warning naming it and the folder, and the section is still delivered.
  - UC1.22 A contribution is in a legacy form (K37): it is read as 2.0 reads that key or file, with a warning naming the
    file, the form, its 2.0 form, and `reference migrate` as the fix (R119). An installed plugin's file names its
    author's fix instead.
  - UC1.24 (induced, R179, R182, R183, R185, R186, R187, record: [changes](changes.md#uc124)) A comment under a heading that follows body text, is indented four spaces or more, or is a comment without the tag that does not belong to the heading (R183), is text: it gives the section no id or edge, and a merge marker after text, or indented, applies nothing.
  - UC1.25 (induced, R171, R180, R182, R191, R192, within the Council's #732 Q1 O1 and Q2 O4, record: [changes](changes.md#uc125)) An annotation under a heading written over several lines, or with text after its `-->`, is the section's own: its id stays through a patch, and with text after `-->` its annotations are written as they were.
  - UC1.23 (assumed, as R105 treats malformed front matter) A contribution whose `metadata` is not a map: it contributes no `metadata` keys, with a warning, and still answers (R175).

### UC2 — Explain a resolution (A2.1)

- **Trigger:** someone asks what an agent reads for a name and why, or where a customization of it would go.
- **Entry points:** Skill: the `reference` skill's Inspect mode. Code: `load` with a trace, and `where`;
  `resolveReference`, `whereReference`.
- **Inputs:** a name; the root (K18); the calling skill's folder, for the `default` tier; the detected harness;
  optionally a folder below the root.
- **Outcome:** the trace gives the name's status; the stack and what built it; for each section of the main document
  with managed applied over it, by heading path, the contributions that supplied its text and the operation each
  applied; every layer checked, highest first, with its outcome (K7) and the reason when it was not used; each project
  section with its folder; and, for a generated document, each recorded source and its versions. The resolved reference
  itself is unchanged. `where` gives the places a customization or a selection is written to in the `repo` and `user`
  tiers, each with who it reaches, and the heading paths of the main document that a section operation can target;
  given a folder, also the project section file for it.
- **Success:** (induced from the Outcome above) the person sees what an agent reads for the name and why, each layer's outcome, and where a customization would go, with the resolved reference unchanged.
- **Extensions:**
  - UC2.5 `where` on an ambiguous name: it lists each `<plugin>/<name>` and the default as options, and the places a
    selection goes to. It is not an error (R43).
  - UC2.6 `where` on a plugin's contribution or a default contribution: reported read-only, and never offered as a
    place to write.
  - UC2.7 Both `repo` and `user` hold a contribution: how they apply, and what is `shadowed`, is as R100 says.
  - UC2.10 `where` on a place a `replace` or `remove` above hides, a file there or not: it marks the place hidden and
    names the hiding contribution, so the customizer learns before writing that the file would not apply.

### UC3 — List and search (A3.1)

- **Trigger:** someone wants the names that exist, to load one or customize one.
- **Entry points:** Skill: the `reference` skill's Find mode. Code: `list`, `search`; `listReferences`,
  `searchReferences`.
- **Inputs:** a pattern or a query; the root (K18); the detected harness.
- **Outcome:** `list` gives one row per name with its description, and its status when not `found`; a pattern keeps
  exactly the names it matches. With a trace, it gives one row per name per layer holding it, and one per installed
  skill holding a default contribution of it, each with its outcome (K7); a selection's row is marked as one, a
  generated document's as generated, and a project section's row names its folder. `search` resolves each name as
  `load` would, and reads each project section, then gives matches best first, each with its name, description, and
  match kind; a match in a project section also carries its folder.
- **Success:** (induced from the Outcome above) the person finds the names that exist, each with its description and status, and the ones matching a query.
- **Extensions:**
  - UC3.1 Nothing matches: axi's empty answer, saying zero explicitly. It is not an error.
  - UC3.2 `search` with an empty query: a usage error.
  - UC3.3 A name whose plugins cannot be put in one order (R8): `list` marks it ambiguous with the options; `search`
    returns one match per plugin.
  - UC3.4 A name a `remove` turned off, with no project section left (R49): `list` shows it `missing`, and in the trace
    the `remove` row and each row below it as shadowed; `search` leaves the name out.
  - UC3.5 The detected harness's skill folders are not verified (`.research/skill-resolution` covers six harnesses): `list` and `search` show no defaults, and say so. It is a limit of the harness, not a
    warning.

### UC7 — Build on other contributions (A5.1, A6.2)

- **Trigger:** an author (a plugin author, or a customizer in the `repo` or `user` tier) wants a contribution to
  build on other plugins' contributions, or on the loading skill's default, in a chosen order and way.
- **Entry points:** Skill: the `reference` skill's Create and Update modes. Code: the contribution's frontmatter
  `extends` and `merge`.
- **Inputs:** `extends`, steps bottom first, each a `<plugin>` or `default`, optionally with its own `merge` and
  `extends`; the contribution's own `merge`.
- **Outcome:** each step brings its own `extends` beneath it, recursively; a plugin both listed and brought in appears
  once, at its listed place. Each step applies with its own operation: the step's key, else the plugin's own `merge`,
  else `patch`. The contribution's body applies on top with its own `merge`. The highest written `extends` among the
  contributions used builds the stack: a managed contribution's, else the `repo` one's, else the `user` one's, else the
  own `extends` of the plugins and the default. The `user` and `repo` contributions apply over the stack in the order
  K23 gives, and the managed one over the result (K27). Anything left out of that `extends`, a plugin or `default`, is
  `not used`. So a house-style plugin changes what a generic skill reads without forking it.
- **Success:** (induced from the Outcome above) a contribution builds on the ones it names, so the name resolves to the document its steps compose.
- **Extensions:**
  - UC7.1 A step cannot be used, a lower `extends` differs, or a plugin lists itself: the step is skipped or the entry
    ignored, with a warning (R53, R54, R55).
  - UC7.2 The steps cannot be put in one order: as UC1.2 says. Repeats and a plugin brought in twice: as R54 says.
  - UC7.3 A malformed `extends`: as UC1.5 says; it counts as not written (R106).
  - UC7.4 A qualified name builds that plugin's own stack; a written `extends` is not used.
  - UC7.5 `extends` or `merge` on an interface document: ignored with a warning. An interface is never composed.
  - UC7.6 Both `repo` and `user` write `extends`: the `user` one is not used (R8, R100), so the user's own pick never
    reaches the repository's stack.

### UC10 — Confirm a managed contribution is in effect (A4.1)

- **Trigger:** an admin has placed `<name>.md` in a harness's managed folder, by hand or through device management,
  and wants to confirm it is in effect.
- **Entry points:** Skill: the `reference` skill's Inspect mode. Code: `load` with a trace.
- **Inputs:** a name; the root of a repository to check from; the detected harness.
- **Outcome:** the trace shows the managed contribution with its outcome, applied over the main document and each
  project section with its merge operation (K27), and what it changed in each section (UC2). Placing the file is outside
  this capability: it is written like any other contribution, in the managed folder that harness detection finds for
  each harness.
- **Success:** (induced from the Outcome above) the person sees that the managed contribution is in effect, and what it applied over.
- **Extensions:**
  - UC10.1 The harness keeps its managed content where it cannot be read locally (an MDM domain, or a server): the
    trace shows that layer not read, with the reason.
  - UC10.2 The file sits in the managed folder of a harness other than the current one, or detection names no harness,
    or names more than one (nested harnesses; harness detection then reports `unknown`): that folder is not read, and
    the trace says so and names the detected harnesses, so the admin sees why.
  - UC10.3 A section of the managed contribution matches no section of the main document: as UC1.13 says. One that
    matches no section of a project section leaves that project section as it is.
  - UC10.4 A managed `replace` or `remove` drops every project section too.

### UC19 — Rename a name (A6.5)

- **Trigger:** a plugin author renames a name their plugin owns, for example to a neutral name other plugins can
  implement.
- **Entry points:** Code: frontmatter `aliases: [<older name>...]` on the owner's contribution of the new name: its
  plugin contribution, its default, or its interface document.
- **Inputs:** the new name; the older names it replaces.
- **Outcome:** a load of an older name resolves the new name, with a warning naming it, which Load passes on (UC4.7) so
  the skill's load line gets updated. A contribution filed under an older name in the managed, `repo`, `user`, or
  `project` tier applies as one of the new name, with a warning naming the file to rename. `list` and `search` show
  only the new name; the trace names the alias used.
- **Success:** (induced from the Outcome above) a load of an older name resolves the new name, with a warning naming it.
- **Extensions:**
  - UC19.1 A contribution still holds the older name as its own (an old copy of a plugin, say): that name answers as
    itself, and the alias is not used, with a warning.
  - UC19.2 Two names list the same alias: a load of it is `ambiguous`, with both names as options.
  - UC19.3 One tier folder holds files under both the older and the new name: the new one applies, and the older one
    is ignored with a warning (R67, R97).
  - UC19.4 `aliases` in a `repo`, `user`, or managed contribution: ignored with a warning. In a project section:
    ignored with a warning (UC1.19). Only an owner renames.
  - UC19.5 An alias of an alias: not followed. The owner lists every older name.
  - UC19.6 A qualified older name `<plugin>/<older name>`: resolves as `<plugin>/<new name>`.
  - UC19.7 An alias that is not a valid name (R1): ignored with a warning.
  - UC19.8 An interface is renamed (its document lists the older id in `aliases`, R96): `implements: <old id>@<version>`
    in an implementation resolves to the renamed interface, and a load of `<old id>` or `<old id>.<key>` resolves `<id>`
    or `<id>.<key>`, each with a warning.
  - UC19.9 A plugin's rename table (K38) lists the name as an older one: a load of it answers as before, with a
    warning naming the new name and `reference migrate` (R120).
  - UC19.10 A plain document becomes the interface document of a `many` interface (the interface document lists the
    plain name in `aliases`, R128): a load of the plain name resolves the interface document, with a warning. A `repo`
    or `user` file under the plain name applies as the interface document, which is never composed, so it is reported.
    `check` and `implementations` take the plain name as they take the interface's own.
  - UC19.11 A name moves from one plugin to another (the receiving plugin's or a default's file lists the qualified
    older name `<old plugin>/<name>` in `aliases`, R154): a load of `<old plugin>/<name>` resolves the new owner's
    document, with a warning naming the new pin. A file whose `extends` names the old plugin for that name is warned
    about, pointing to `reference migrate`.

### UC21 — Scope a package's plugin to its folder (A8.2)

- **Trigger:** one package of a monorepo lists a plugin in its own `package.json` that the rest of the repository does
  not use, such as a billing package that tracks issues in Jira while the repository uses GitHub.
- **Entry points:** Skill: the `reference` skill's Load mode, which runs `load`. Code: `loadReference`.
- **Inputs:** a name; the root (K18); the `package.json` files below it; the detected harness.
- **Outcome:** the plugin is a package plugin (K36). Load delivers its contribution of the name as a project section for
  that package's folder (R44), ahead of the folder's own project section, with the managed contribution applied over it
  as over any project section (K27). The main document is the same from every working folder, so work in the package
  follows the plugin's version, and work elsewhere does not see it as theirs (R90).
- **Success:** (induced from the Outcome above) the package's plugin answers for the name within its folder, as a package plugin.
- **Extensions:**
  - UC21.1 The plugin tier already holds the plugin (the harness enables it, or the root declares it): it is in the main
    document, and adds no project section.
  - UC21.2 A package and a package inside it both declare the plugin: only the outer package's folder gets its section,
    which already covers the inner one.
  - UC21.3 The `package.json` sits in a folder git ignores: it is not read.
  - UC21.4 Several plugins one package declares hold the name: each adds a section for that folder, a plugin after any
    plugin its own `extends` names.
  - UC21.5 The plugin's contribution carries `merge`, `extends`, `implements`, or `aliases`: they shape the plugin's own
    file, so they are left out of the section without a warning (contrast UC1.19).
  - UC21.6 A declared package is not a plugin, or ships no contribution of the name: it adds nothing.
  - UC21.7 A generated project section for that folder records the package plugin as a source, and goes stale when it
    changes (R101).
  - UC21.8 A `repo` or `user` `extends` builds the stack: the package plugin is not one of the plugins it places or
    declines (K35), so it raises no warning that it is not selected (R113).

## Criteria

Edge IDs are in [graph.md](./graph.md).

**Composition**

- R3 (UC1): The stack applies bottom first in K17 order, each contribution over the result of everything below it with
  its own operation; the `user` and `repo` contributions then apply over it in the order K23 gives, and the managed one
  over the result (K27), each with its own operation. With no `merge` written anywhere, every contribution patches.
  Load delivers the project sections in path order, so an inner folder's section follows an outer one's; which wins
  where they conflict is the agent's ordering rule (R90).
- R100 (UC1, UC2): When both `repo` and `user` hold a contribution, both apply, the `repo` one over the `user` one; a
  `repo` `replace` or `remove` makes the `user` one `shadowed`. The `user` one's `extends` is not used (R8).
- R99 (UC1, UC10): Project sections follow the main document, each marked with its `folder` (R44), never composed into
  it. The managed contribution applies over each project section by heading path: a managed section that matches none
  of the project section's is not added to it, and a managed `replace` or `remove` drops every project section. With no
  main document but a project section, the name is `found` with only its project sections. A name whose main document
  is not Markdown gets no project sections, and warns for each one it skips.
- R110 (UC1): A project section carries no `merge`, `extends`, `implements`, or `aliases` (K24). Load ignores each such
  key with a warning, and still delivers the section.
- R6 (UC1): `patch` keeps what is below and puts each section's text in place of the text it matches by heading path,
  unless that text is empty. On a matched section, the subsections the contribution does not match are kept, and the
  ones it matches are replaced, recursively. A section that matches nothing is added at the end of its parent section
  (at the end of the document, for a top-level one). A section's id comment is kept as R173 says.
- R5 (UC1): `combine` keeps what is below and adds each section's text after the text it matches, lower first, so the
  later text wins where they conflict. When combined text was joined, the resolved reference says so once, before the
  first section whose text was joined, as R173 places it.
- R4 (UC1): `replace` drops everything below; each contribution below is `shadowed`.
- R49 (UC1): `remove` drops everything below, and its body is ignored with a warning. When no contribution above it (a
  managed one included) has a body, there is no main document: the name is `missing` and reported as turned off, unless
  a project section answers (R99). A managed `remove` drops the project sections too, so the name is `missing`.
- R42 (UC1): A merge marker under a heading applies that operation to that section alone; a section with no marker
  takes its document's operation.
- R50 (UC1): A contribution with no body changes nothing, except with `remove`.
- R105 (UC1): A contribution with malformed frontmatter still answers, with a warning and the documented default.
- R7 (UC1): An unknown `merge` value or marker is read as `patch`, with a warning. An explicit marker that matches
  nothing below warns, and its text goes at the end of its parent section (nothing, for `remove`); an unmarked section
  that matches nothing does not warn. A document repeating a heading warns, and the first is matched.
- R170 (directed, the Council 2026-12-15, Q10 O23 "Fix it in this pull request": "Keep section ids through composition in the same pull request, so a layered reference is read by its sections.") A section that declares an id in a contribution keeps it through composition, so a layered reference is read by its sections. (UC1)
- R171 (directed, relabelled by the Council 2026-12-17, pod Q7 (Council Q26) O107: "o107", approving the directions and not the exact words; from the Council's Q10 O23 and design D1, revised within the Council's #660 Q70 O143, Q71 O146, and Q74 O153 and #732 Q1 O1 and Q2 O4, split for #732 into R171, R190, R191, R192, and R193, record: [changes](changes.md#r171)) Composition takes a section's annotation comments (R193) and its merge marker from its heading run (R192) and from nowhere else; which comments without the tag belong to the heading is as R183 says. (UC1)
- R190 (directed, the one `ail` comment from the Council's #660 Q74 O153 "Yes, canonical", whose "passes `format --check`" the Council's 2026-12-17 answers override; scope from the Council 2026-12-17, pod Q13 O29, "Q12, Q13: ok.", choosing "leave it; R190 covers composed output only, and its wording says so"; split for the Council 2026-12-17, pod Q16, Council Q47: "q47: 'the spacing after the comments' - this is dropped.", then "o118.", choosing O118: "R190 says nothing about the spacing after the comments. Keeping the source's spacing stays a rule, stated only in R195 and R196 per Q10 O23. The rest of R190's behaviors are split into one directed statement each, with the Council's words."; split from R171 for #732, record: [changes](changes.md#r171)) In a section composition writes, not a name returned as its file wrote it (R194), a heading run (R192) that holds annotation comments in a contribution has them written as one `ail` comment, as format merges consecutive annotations (instruction-format R1; R180): `id` first, then `depends`, then the other keys in the order written, a key a layer's annotations repeat written each time it appears. Where that comment stands among comments without the tag is as R182 says. (UC1)
- R191 (directed, relabelled by the Council 2026-12-17, pod Q7 (Council Q26) O107: "o107", approving the directions and not the exact words; split from R171 for #732, from the Council's #732 Q2 O4, record: [changes](changes.md#r171)) When an annotation comment of the layer whose annotation keys the composed section carries has text after its `-->`, that layer's annotation comments are written as they were, in place of R190's one `ail` comment, as format keeps them (instruction-format R26). (UC1)
- R192 (directed, relabelled by the Council 2026-12-17, pod Q7 (Council Q26) O107: "o107", approving the directions and not the exact words; split from R171 for #732, from the Council's #660 Q70 O143 and #732 Q1 O1, record: [changes](changes.md#r171)) A section's **heading run** is the comments under its heading as the instruction parser reads them (instruction-model R42, R61): blank lines after the heading are passed over, and the comments on consecutive lines from the first non-blank line, a comment over several lines included, form the run; a blank line, any other line, a comment that never closes, or a comment indented as R185 says ends it. This is the one definition of the heading run in this spec. (UC1)
- R193 (induced, relabelled by the Council 2026-12-17, pod Q7 (Council Q26) O107: "o107"; split from R171 for #732, from instruction-model K3, K16, and R41, record: [changes](changes.md#r171)) A section's **annotation comment** is a tagged comment `<!-- ail … -->` of its heading run (R192) that the instruction parser reads as an annotation (open `key: value` pairs, such as `id`, `depends`, or `owner`, instruction-model K3, K16); a `depends`-only comment counts. A merge marker is not one, and neither is a comment without the tag (instruction-model R41); in these criteria a comment without the tag is one that is neither tagged nor a merge marker, such as `<!-- toc: false -->`. This is the one definition of a section's annotation in this spec. (UC1)
- R194 (induced, from the code: the resolver returns a lone contribution's body as written, evidence: the resolver at a39a97dc1; placed 2026-12-17 so R190's scope can cite it, the Council's pod Q13 O29) A Markdown name whose main document only one contribution supplies, with no merge marker in it and nothing removed, is returned as that file's body wrote it, blank lines included and its front matter left out: composition writes none of its sections, so R190, R195 to R197, and R200 do not apply to it. (UC1)
- R195 (directed, the Council 2026-12-17, Q27 relayed as pod Q8, O94: "Q8, where 'adding blank line as default' applies: O94: only after the heading. When composition writes, it adds a blank line between the heading and the comments; after the comments, it keeps whatever the source had (a blank line if one was there, none if not)."; and the Council 2026-12-17, pod Q16, Council Q47: "q47: 'the spacing after the comments' - this is dropped.", then "o118.", choosing O118: "R190 says nothing about the spacing after the comments. Keeping the source's spacing stays a rule, stated only in R195 and R196 per Q10 O23. The rest of R190's behaviors are split into one directed statement each, with the Council's words."; which layer is the run's layer as R190 stated it, and the `combine` case from the code, code-controller's finding D4 for #732; R5, R180) In a section composition writes, not a name returned as its file wrote it (R194), between a heading run (R192) that holds annotation comments (R193) and the text that follows it, composition keeps what the run's layer had between its run and its own text: one blank line when that layer had one or more, none when it had none. The run's layer is the layer whose annotation comments the composed section carries (R180): the upper layer when it writes any, under `patch` or `combine`, otherwise the lower layer whose set is kept. So under `combine`, when the upper layer writes an annotation comment and has text, the upper layer's spacing stands before the lower layer's text that then follows the run. (UC1)
- R196 (directed, the Council 2026-12-17, pod Q10 O23, spec Q17: "Q10: O23.", and the same choice as Council Q41 O97, asked "Do you choose O97 for Q41?": "yes", choosing "whatever the layer whose text follows had after its own run, or one blank line if that layer has no run"; reason: it needs no look-forward or HTML exception, and a mermaid or Marp code block may need its annotation right before it; and the Council 2026-12-17, pod Q16, Council Q47: "q47: 'the spacing after the comments' - this is dropped.", then "o118.", choosing O118: "R190 says nothing about the spacing after the comments. Keeping the source's spacing stays a rule, stated only in R195 and R196 per Q10 O23. The rest of R190's behaviors are split into one directed statement each, with the Council's words."; which layer's text follows from the code, code-controller's finding D4 for #732, and the no-text case from the Ready judge's finding F8; R6, R195) When the run's layer of R195 has no text after its run, such as an upper layer that writes only annotation comments, so `patch` keeps the lower layer's text (R6), composition keeps instead what the layer whose text follows had between its own run and its text, and writes one blank line when that layer has no run. The layer whose text follows the run is the layer whose text comes first after it: under `patch`, the upper layer when it has text, otherwise the lower layer whose text is kept; under `combine`, the lowest layer that has text. When no layer has text after the run, the composed section ends with its run, and neither this nor R195 applies. (UC1)
- R197 (directed, the Council 2026-12-17, pod Q14 O32: "Q14: O32.", choosing "leave as today (always a blank line after such comments)", and the same choice as Council Q45 O106: "q45: why? I expect no change. explain to me", then "o106"; reason: the Council expects no change; O31, keep the source's spacing, was not chosen; R183, R190) In a section composition writes, a heading run (R192) that holds no annotation comment and belongs to the heading (R183) is written right under the heading, with no blank line between, and one blank line always stands between it and the text that follows, whatever the source had there. (UC1)
- R198 (directed, the Council 2026-12-17, Council Q46, pod Q15, spec Q18: "q46: ok.", choosing O33: "place a directed statement naming V7 that the Council chose this exact form"; departs from check V7 by the Council's choice; re-pointed for R190's split by the Council's pod Q16 O118) The exact written form that R190, R195 to R197, and R200 give a composed section, one `ail` comment, its key order, and the blank lines around the run, is the Council's choice and part of what the consumer gets. Check V7 does not count that form as a pinned encoding. (UC1)
- R199 (directed, the Council 2026-12-17, Q27 relayed as pod Q8: "Since the html case requires look forward, and that's just one known case, let's simplify the rule by removing the blank line after part. We don't even require the blank line after heading. We just support with or without blank line, with adding blank line as default."; trimmed 2026-12-17 to what it adds to R192, the Council's pod Q21 O45: "ok, to these: … Q21: O45."; split from R190 for the Council 2026-12-17, pod Q16, Council Q47: "q47: 'the spacing after the comments' - this is dropped.", then "o118.", choosing O118: "R190 says nothing about the spacing after the comments. Keeping the source's spacing stays a rule, stated only in R195 and R196 per Q10 O23. The rest of R190's behaviors are split into one directed statement each, with the Council's words.") Composition reads a section's heading run (R192) the same with or without a blank line between the run and the text after it. (UC1)
- R200 (directed, the Council 2026-12-17, Q27 relayed as pod Q8, O94: "Q8, where 'adding blank line as default' applies: O94: only after the heading. When composition writes, it adds a blank line between the heading and the comments; after the comments, it keeps whatever the source had (a blank line if one was there, none if not)."; split from R190 for the Council 2026-12-17, pod Q16, Council Q47: "q47: 'the spacing after the comments' - this is dropped.", then "o118.", choosing O118: "R190 says nothing about the spacing after the comments. Keeping the source's spacing stays a rule, stated only in R195 and R196 per Q10 O23. The rest of R190's behaviors are split into one directed statement each, with the Council's words.") In a section composition writes, not a name returned as its file wrote it (R194), one blank line stands between the heading and a heading run (R192) that holds annotation comments (R193), whatever the source had there. (UC1)
- R201 (directed, the Council 2026-12-17, pod Q20 O43: "ok, to these: … Q20: O43.", from the Council's pod Q11 O25: "Q11: O25.", choosing "change instruction-format R5 and R22 the same way (read with or without, keep the source's spacing after the run)", tracked in cyber-agentkit#742) Composed output passes `instruction format --check` once `instruction format` reads and keeps the spacing after a heading run as R195 and R196 do (cyber-agentkit#742). Until then, a failing `instruction format --check` on composed output whose only cause is that spacing is not a defect of composition. (UC1)
- R179 (induced, from the code, revised within the Council's #660 Q70 O143 and Q71 O146 and #732 Q1 O1 and Q2 O4, record: [changes](changes.md#r179)) In composition only an annotation comment (R193) counts as a section's own; a comment that follows body text of the section is plain text of the section, so it is neither moved to the lines after the heading nor kept across layers, and composition creates no id or edge the file does not declare. (UC1)
- R172 (induced, from the code, revised within the Council's #660 Q70 O143 and Q71 O146 and #732 Q1 O1, record: [changes](changes.md#r172)) A section's annotation comments and its merge marker may stand in either order in its heading run (R192), with comments without the tag that belong to the heading (R183) among them; composition reads both, and the marker is no part of the result. (UC1)
- R173 (approved, the Council 2026-12-15, Q18 O40 "Own set replaces, id stays": "An upper layer that writes any annotation replaces the lower set, except `id`, which stays unless it writes its own. An upper layer that writes none keeps the lower set. Lower `depends` and notes can then be dropped by writing any annotation."; replaces the key-by-key rule of revision 3, reason: R170, directed by the Council in Q10, and the address keeps resolving through composition; amended 2026-12-17, #660 Q74 O153; citation re-pointed from R171 to R193 2026-12-17, the Council's pod Q19 O41: "ok, to these: Q19: O41.") A section's annotation comments (R193) belong to its heading across layers. When a layer's operation changes the section's text (`patch` text, `combine`), an upper layer that writes any annotation replaces the lower layer's annotation set, except `id`, which stays unless the upper layer writes its own; an upper layer that writes none keeps the lower set. A lower `depends` or note can therefore be dropped by writing any annotation. The composed section writes its annotation comments as R190 says, never in the middle of its body. The joined-text notice of R5 comes before the section, so it never stands between a heading and its annotation comments. (UC1)
- R180 (induced, from the Council's Q18 O40 through R173, revised within the Council's #660 Q74 O153 and reconciled with R171 for #732, revised 2026-12-17 for the Ready judge's finding F4 on #732 so the form has one home in R190, and for the last two judges' findings F1 and F2 on #732 from the code, which replaces the lower set under an annotation-only `patch`, record: [changes](changes.md#r180)) R173's replacing of the lower layer's annotation set (R193) holds also for an upper layer under `patch` that writes only annotation comments and no text, whose text R6 leaves as the lower layer's; under a `replace` merge marker, R178 holds instead. The composed section's keys are written as R190 says, or as R191 says when it applies. A lower `id` carried alone under an upper layer's annotation keeps none of the lower comment's other keys or its text after `-->`: it goes into the comment R190 writes, or, when R191 writes the upper layer's comments as they were, into a comment of its own, written as R190 says, before them. (UC1)
- R181 (induced, from the code and instruction-model R41, revised 2026-12-17 for the Ready judge's finding F6 on #732, and cut to links for the final judge's finding F3 on #732, record: [changes](changes.md#r181)) Composition keeps an annotation comment (R193) with any key, such as `<!-- ail owner: me -->`, on the lines after the heading and layers it as R173 and R180 say; a comment without the tag, such as `<!-- note: x -->`, belongs to the heading or is text as R183 says, and composition does not move it (R182, R179). (UC1)
- R182 (induced, from R173's "id stays" and the Oracle's reconcile finding F14, revised within the Council's #660 Q70 O143 and Q71 O146 and #732 Q1 O1 and Q2 O4, record: [changes](changes.md#r182)) A comment without the tag that belongs to the heading (R183), on one line or several, before or between its annotation comments (R193), does not stop the annotation from being the section's own: composition keeps the section's tagged `id` through every layer, as R173 says. Composition does not move such a comment: it stays where it stood in the run, in source order, and the one `ail` comment of R190 stands where the run's first annotation comment stood; the run, which starts where R192 says, is written as R190 and R200 say. (UC1)
- R183 (induced, from the code, R179, and R181, record: [changes](changes.md#r183)) A comment without the tag in a section's heading run (R192) belongs to the heading when the run holds an annotation comment (R193) or no blank line stands between the heading and the run. Otherwise it is plain text of the section, written as it was: composition gives the section no id or edge from it and keeps it as R179 keeps any plain text. (UC1)
- R184 (induced, from the code, R171, R172, R173, and R182, revised within the Council's #660 Q74 O153, and 2026-12-17 for the Council's Q27 O94 on R190, and 2026-12-17 from the code, code-controller's finding D4 for #732: a run with no blank line before it is handled the same, and re-pointed to R195 and R200 for the Council's pod Q16 O118, and cut to links for the confirming judge's finding F4 on #732, record: [changes](changes.md#r184)) When a layer's contribution keeps only chosen sections of a document (the selection of K16, with its sections), a chosen section whose heading run (R192) holds an annotation comment (R193), with or without a blank line between the heading and the run, keeps its id and its other annotation comments, and is written as R190, R195, R200, and R182 say. The section's merge marker, no part of the result (R172), does not change that. (UC1)
- R185 (induced, from the code and instruction-model R61, record: [changes](changes.md#r185)) A comment indented four spaces or more (a tab counts as four) is text, as an indented code block, not an annotation: composition does not read it as the section's own, moves it nowhere, and creates no id or edge from it. (UC1)
- R186 (induced, from the Oracle's reconcile finding F15 for #660, the code, R172, R183, and instruction-model R42 and R61, record: [changes](changes.md#r186)) A merge marker applies only from the section's heading run (R192), as R172 says. A marker after text applies to nothing, and the section keeps the default merge: after body text, or after a comment without the tag that does not belong to the heading (R183), whether the two are on consecutive lines or have blank lines between them. A merge marker never appears in composed output, applied or not, nor in what `reference load` and `excerpt` print, except that an indented one is text and prints (R187). An unused marker before the file's first heading is likewise dropped. (UC1)
- R187 (induced, from the code, R185, instruction-model R61, and instruction-format R5, R188 folded in for #732, revised 2026-12-17 for the Council's Q27 O94 on R190: the one blank line it wrote before an indented marker is now what the source had, re-pointed to R195 for the Council's pod Q16 O118, and cut to a link for the confirming judge's finding F4 on #732, record: [changes](changes.md#r187)) A merge marker is a comment for R185: one indented as R185 says is text, so it applies nothing and the section keeps its default merge. As text it is part of the section's body: a section that holds only such a marker is not empty, and the marker prints, so the consumer reads it as the file wrote it. It is text after the run, so R195 spaces it from the section's annotation. (UC1)
- R188 (retired, folded into R187 for #732 by the cold spec judge's finding F8: it restated a consequence of R187 and served no goal of its own, record: [changes](changes.md#r188)) A merge marker indented four spaces or more is text (R187), so it counts as section body: a section that holds only such a marker is not treated as empty, and its text prints. (UC1)
- R189 (retired, folded into R190 for #732 by the cold spec judge's finding F8: a known limit with no goal of its own, now part of the composed form whose goal is passing `instruction format --check`, record: [changes](changes.md#r189)) A key repeated within one layer's annotations is written twice in the composed annotation comment. `instruction format --check` accepts a comment that repeats a key as written, so the composed output is accepted as written too. (UC1)
- R178 (induced, from the code, revised 2026-12-17 for the Ready judge's finding F1 on #732, and for the final judge's finding F1, record: [changes](changes.md#r178)) A section that a `replace` merge marker puts in place of everything below carries only the annotation comments (R193) its own layer's text carries, and none from a lower layer; R173's keeping of the lower layer's annotation comments names only `patch` with text and `combine`, and R180 adds `patch` with annotation comments and no text. That layer is the run's layer of R195, and its text is the text that follows the run. (UC1)
- R174 (approved, the Council 2026-12-15, Q11 O24 "Merge metadata by key": "The composed front matter merges `metadata` one level deep: an override's `metadata` adds or replaces single keys, and the opt-in stays unless the override sets it. This changes what `reference load --metadata` prints for any layered reference that has `metadata` in more than one layer.") The composed front matter (K49) merges `metadata` one level deep: an override's `metadata` adds or replaces single keys, and the opt-in stays unless the override sets it. This changes what `reference load --metadata` prints for any layered reference that has `metadata` in more than one layer. (UC1)
- R175 (assumed, as R105 treats malformed front matter) A layer whose `metadata` is not a map contributes no `metadata` keys and warns, and its other front matter and its text are used as before. (UC1.23)
- R176 (approved, the Council 2026-12-15, Q13 O29 "Dropped": "A replace or remove layer drops the lower layers' metadata along with their text; a replacing file that wants the opt-in declares it itself. Matches how replace works for text.") A contribution with `merge: replace` or `merge: remove` composes over nothing, so the `metadata` keys of the layers below it are not in the composed front matter. (UC1)

**Stack**

- R8 (UC1, UC7): The highest written `extends` builds the stack: its steps apply bottom first, each bringing its own
  `extends` beneath it, recursively; a plugin both listed and brought in appears once, at its listed place. The highest
  is a managed contribution's, else the `repo` one's, else the `user` one's. With no written `extends` in the managed,
  `repo`, or `user` tiers, the plugins' own `extends` order them, and the default's own `extends` places the default, as
  a plugin's places that plugin. A plugin left unordered makes the name `ambiguous`, with each `<plugin>/<name>` and the
  default as options.
- R53 (UC1, UC7): A plugin or `default` left out of the highest written `extends` is `not used` and does not make the
  name `ambiguous`. A lower contribution's `extends` that builds a different stack is `not used`, with a warning.
- R54 (UC1, UC7): A cycle only plugins wrote makes the name `ambiguous`. A plugin listed at two separate places in a
  written list makes it `ambiguous`. A repeat otherwise resolves silently to one place. A plugin listing itself has that
  entry ignored, with a warning.
- R55 (UC1): A step not installed, or not holding the name, is skipped with what only it brings in, with a
  warning, and the rest of the stack stands. When every step is missing, the `extends` counts as not written, with a
  warning, and the stack falls through. A `default` step with nothing there is skipped without a warning.
- R113 (UC1): When the `repo` or `user` `extends` builds the stack, each plugin holding the name that the stack
  leaves out and that contribution does not decline (K35) is `not used`, with a warning naming the plugin and how to
  add it or leave it out. A declined plugin is `not used` with no warning. A managed `extends` that builds the stack
  raises no such warning, since a customizer cannot change it (R109). For a `user` `extends`, only the harness's enabled
  plugins count (R84). A written `extends` with no `declined` declines nothing.
- R106 (UC7): A malformed `extends` counts as not written, with a warning.
- R56 (UC1): A plugin's contribution answering over the loading skill's default, when no written `extends` names
  the plugin or the default, still answers, with a warning naming the plugin and how to pick. A plugin whose own
  `extends` names `default` has placed the default itself, so the warning does not fire for it.

**Reporting**

- R9 (UC2): The trace reports every layer checked, highest first, with where it came from, the file matched, the
  operation applied and where that came from, and its outcome: used, shadowed (by which contribution), not used (and
  why), not read (and why, a project section in an ignored folder included), stale, ambiguous, or missing. It names the
  detected harnesses. It gives each project section with its folder, and the package plugin that supplied it, and for a
  generated document each recorded source with its recorded and installed plugin versions, and the request.
- R101 (UC1, UC2): At load, a generated `repo` or `user` document, or a project section, is `stale` when a recorded
  source's plugin version differs from the installed one, or a recorded source is gone. It is still used, with a
  warning naming each changed or missing source and how to revise it. A `user` document records only the
  harness's enabled plugins as sources (R84), so a plugin found only through a repository's `package.json` (R13) is
  never one of its sources, and its absence in another repository never makes the document stale. A plugin's or a
  default's own file that records `sources` is never stale at load: only `check` compares it (R86). A
  contribution that records no sources is never stale.

**Legacy forms (UC1.22)**

- R119 (UC1, E72): A contribution in a legacy form (K37) answers as 2.0 reads it: `merge-sections` and `first-wins`
  read as `patch`, `overrides` changes nothing, a project-folder selection's `extends` is ignored, a skill's
  `references/<name>.md` is not read as its default, and a qualified-name override in the `repo` or `user`
  tier or a project folder is not read; a subfolder holding `README.md` is a reference in folder form, not one. Its
  warning, and its `migrate` row, say that no released version read it, so the override never applied, and that
  applying the plan turns it on. Each raises `reference-legacy-format` in place of the
  `merge-unknown` or `project-section-key-ignored` it would otherwise raise, naming the file, the form, its 2.0 form,
  and `reference migrate`. The default layout warns only when the skill's folder is given and holds no
  `<name>.default.md`. `check` fails the `compose` check on one in the main document, as on any defect (R116).

**Layers**

- R12 (UC1): The layers load in this order: the stack, then `user`, then `repo`, then managed. The `project` tier holds
  the folders below the root. Managed is read for the detected harness only; when detection names no harness, or more
  than one, none is read, and the trace says so. The library keeps no managed folder of its own.
- R13 (UC1, E15): The plugin tier holds, for the detected harness, each enabled plugin's references, and the declared
  dependencies of the root's `package.json` that are plugins and ship references. Any other dependency adds no plugin
  layer, and a `package.json` below the root adds none either: its plugins are package plugins (R115).
- R115 (UC21, E69): A package plugin (K36) declared by a `package.json` in a folder git does not ignore, and by no
  package outside that folder, adds its contribution of a name as a project section for that package's folder, ahead
  of the folder's own section. A plugin the plugin tier holds adds none. Keys the plugin's file carries for the stack
  are left out without a warning.
- R14 (UC1): An interface document is never composed: `extends` and `merge` on it are ignored with a warning, a higher
  contribution of it is ignored with a warning, and the lowest answers; two plugins holding it make it `ambiguous`.
  A skill's default of an interface (`<id>.interface.default.md`, K13) is the lowest only when no plugin and no other
  tier holds the interface. It never answers over a plugin's copy or a repo or user copy, which is traced `not used`
  with that reason, and it draws no warning.
- R15 (UC2, E17): A layer skipped for a reason appears in the trace with that reason and adds no contribution.
- R20 (UC1, UC2, E22): No `governances/` folder is read, in any tier or skill folder.

**Finding**

- R16 (UC3, E18): `list` has one row per name, with its description and, when not `found`, its status and options. With
  a trace, it has one row per name per layer holding it, and one per installed skill holding a default of it. Two
  installed skills of one name in different folders, each holding a default of the name, get a row each: the harnesses
  disagree on which copy runs, so neither is chosen.
- R17 (UC3, E19): `search` gives matches best first: a match on the name (the whole name, then a prefix, then a close name) before one on the description, then a heading, then the body; ties go by name, then by folder. A name resolves as `load` would, and each default as its skill
  loads it, before it is searched; a name a `remove` turned off is left out. Each project section is searched too, and a
  match in one carries its folder.
- R18 (UC3, E20): `list` and `search` with no match give axi's empty answer, an explicit zero; it is not an error.
- R58 (UC3, E48): Defaults are found in the skill folders the detected harness reads. On a harness whose skill folders
  are not verified, no defaults are listed, and the answer says so. Where each harness keeps a plugin's skills:
  `.research/skill-resolution` A and B.

**Renames (UC19)**

- R96 (UC19, E65): `aliases` on a plugin's or a default's contribution of a name, or on an interface document, lists
  older names. A load of an older name resolves the name listing it, with a warning naming it, and a qualified older
  name resolves as the same plugin's new name. Aliases are not followed transitively; an invalid one, or `aliases` in
  any other tier, is ignored with a warning (in a project section, R110). On an interface document, `aliases` lists the
  interface's older ids: after the rename, `implements: <old id>@<version>` resolves to the renamed interface, and the
  names `<old id>` and `<old id>.<key>` follow the alias like any renamed name, each with a warning. For a non-Markdown
  name, the owner lists them in its metadata file (K31).
- R97 (UC19, E65): A contribution filed under an older name in the managed, `repo`, `user`, or `project` tier applies as
  one of the new name, with a warning naming its path and the new name. A file under the new name in the same folder
  wins, and the older one is ignored with a warning.
- R98 (UC19, E65): A name a contribution holds as its own is never read as an alias, with a warning that the alias is
  not used. An alias two names list is `ambiguous`, with both as options. `list` and `search` show only the new name,
  and the trace names the alias used.
- R120 (UC19, E73): A load of a name a plugin's rename table (K38) lists as older, and that no contribution holds as
  its own, warns `reference-renamed`, naming the new name, the plugin, and `reference migrate`. It still answers as
  that name. An entry that is not a pair of valid bare names is ignored, with a `rename-invalid` warning.
- R128 (UC19, E76): An alias on an interface document is also an older name of the document. A load of
  `<old id>.interface` resolves `<id>.interface`. No implementation of a `many` interface is named `<old id>`, so for
  one a load of `<old id>` resolves the interface document too: a plain document that becomes a `many` interface keeps
  its name. For a `one` interface, `<old id>` is the implementation's older name (R96). A file filed under either older
  name in a tier applies as the interface document (R97) and, as an interface is never composed, is reported with
  `interface-not-composed`. `check <older name>` checks the interface document, and `implementations <old id>` lists
  the interface's implementations, each with a `reference-renamed` warning.
- R154 (UC19, E65): A qualified alias `<old plugin>/<name>` on another plugin's or a default's contribution (not an
  interface document) says the name moved from the old plugin. While the old plugin holds no such name, a load of
  `<old plugin>/<name>` resolves the owner's name, pinned to the owner's plugin, with a `reference-renamed` warning
  naming the new pin; the bare older name is not renamed by it. When the old plugin still holds the name, it answers as
  its own, with `alias-not-used`; two owners listing the move make it `ambiguous`. A step of `extends` that names the
  old plugin for a moved name is missing, and its warning names the new pin, with a `reference-renamed` warning
  pointing to `reference migrate`. A qualified alias naming the owner's own plugin is invalid (R96).

## Open questions

- Q22: (kept open by the Council's choice, pod Q22 O47 and O122; cyberuni/cyber-sdd#289, cyber-agentkit#744) The statements' sources carry their Council quotes and history inline, where V8 allows rationale only as links; cyber-agentkit#744 moves them out once cyber-sdd#289 records a statement's state and sources in an annotation.
- Q23: (kept open by the Council's choice, pod Q23 O50 and Council Q57 O142, "Q23: O50."; cyber-agentkit#742) R195 and R196 keep the source's spacing after a heading run, none included, while instruction-format R5 and R22 still write one blank line there until cyber-agentkit#742; R201 states the gap and is left as it is.
- Q24: (kept open by the Council's choice, pod Q24 O52 and Council Q60 O148, "ok, to these: Q24: O52."; cyber-agentkit#746; the final judge's finding F6 on #732, C9) This child holds composition of section annotations (R170 to R201, most of its criteria) beside list and search, renames, the stack, managed contributions, and package plugins, so a task on one loads the others. O52: split the composition of section annotations into its own child spec in a follow-up issue, and keep this question open by the Council's choice until then. O53: keep the current shape, recorded as the Council's choice. Recommended: O52.
- Q25: (kept open by the Council's choice, pod Q25 O54 and Council Q61 O150, "ok, to these: … Q25: O54."; cyber-agentkit#747; the last judge's findings F1 to F4 on #732, C3, C4, C6, C7, V7; all predate #732) No criterion covers `where` (UC2, UC2.5, UC2.6, UC2.10); R115 leaves out UC21.2 to UC21.4, UC21.6, and UC21.7; UC19.8 to UC19.11, UC1.10, and UC1.21 restate R96, R128, R154, R56, and R113 in full; R119, R120, R128, and R154 name literal warning codes where parent R39 asks only for a stable code. O54: file a follow-up issue for these, and keep this question open by the Council's choice until it lands. O55: fix them in this pull request. Recommended: O54.

