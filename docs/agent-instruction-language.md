# Agent Instruction Language (AIL, an opt-in dialect)

Status: experimental. The syntax, the model, and the `instruction` commands may change in a minor release.

## Goal

Give tools a precise, machine-readable view of the structure of an agent instruction file: its sections, its entries, and what each depends on. Two payoffs drive the design:

- Fewer eval results go stale because of unrelated edits. A case is re-run only when something it depends on changes.
- Checks can validate structure (ids, edges, required sections) instead of guessing from heading text.

The language, AIL, is an **optional overlay** on Markdown. A file that does not opt in is ordinary Markdown and works exactly as it does today.

## Scope

The language has two layers:

- **Core.** It does not depend on the kind of file. It defines how a file opts in, declared identifiers for sections and entries, dependency edges, and the intermediate model. Nothing in the core knows what a skill is.
- **Profiles.** There is one profile per kind of instruction file. A profile says where the opt-in goes, which sections are required, and which checks apply.

| Profile | File | Status |
| --- | --- | --- |
| Skill | `SKILL.md` and the files under its folder | Shipped; specified below |
| Always-loaded instructions | `AGENTS.md`, `CLAUDE.md` | Shipped; adds a plugin's claim on a section ([D10](#d10-a-plugins-section-in-an-always-loaded-file-carries-the-plugins-namespace)) |
| Subagent definition | An agent definition Markdown file | Planned, when something tests agent definitions |
| Command, reference | Slash-command files, reference documents | Not planned |

A planned profile is added when a tool needs it, not before. The reason for the change, fewer stale evals, has so far been argued only for skills.

## Design principles

- **Keep the host format.** A file stays valid under the specification of its kind: the Agent Skills specification for a skill, the harness's documented format for an agent definition. Opting in adds syntax, never removes compatibility.
- **One definition.** The JSON Schema of the intermediate model, the parser, and the examples in this document are one definition and change together. A construct that the parser does not read is not part of the language.
- **Visible identifiers.** A section is named by its heading's anchor or by a bold ID, and an entry by a bold ID ([D15](#d15-every-id-is-visible)). An id that an agent has to name is text it sees. A bold ID keeps a section's identity when its heading is reworded.
- **Dependencies are resolved identifier uses.** An edge names a section, an entry, or a file. The parser resolves it, and a check reports an edge that resolves to nothing.
- **Check structure, not prose.** Checks cover parsing, duplicate ids, unresolved names, and required sections. Paragraph wording stays unchecked.
- **Explicit opt-in.** Only a file that declares a language version is in the dialect, and only in the tagged form. No heuristic counts a file as opted in, so the checks and the hashes always know which rules apply.
- **Never ours by accident.** Every annotation carries the tag `ail`, so a comment another tool writes, such as `<!-- toc: false -->`, never changes a file's model.
- **Small and open, unsound by design.** As with TypeScript, the language does not try to be sound. Its main reader is an agent, and an agent copes with what the parser lets through. The parser is lenient, and the checks report problems instead of rejecting the file. What the language guards is room to grow: no syntax choice may block a later one. See [Grammar](#grammar) and decisions D2 to D4.
- **Built one consumer at a time.** A construct enters the language when a tool needs it, together with its grammar rule, its schema property, and its fixtures. See [Delivery](#delivery).

## Core

### Grammar

The grammar covers only what the language adds to Markdown. Headings, lists, and frontmatter keep their meaning from CommonMark and YAML, and the parser takes them from a Markdown parser.

Everything the language adds is an **annotation** (an HTML comment that starts with the tag `ail` and holds `key: value` parts, called keys), an **Identifier** (a bold leading label such as `**UC7.1**` that declares an id), a **state** (a word in parentheses such as `(assumed)`, [D14](#d14-a-statement-says-how-settled-it-is)), or a **mention** (a target in square brackets such as `[#UC7.1]` that refers to an id). The language defines no criteria: a criterion marker such as `- **C1.**` is SDD's to interpret as a criterion. A tool that needs criteria, such as SDD or the skill tools, reads them itself (decided 2026-12-17, [cyber-agentkit#731](https://github.com/cyber-uni/cyber-agentkit/issues/731)). In an opted-in file the bold leading label of a list item or a paragraph still declares its entry id ([#753](https://github.com/cyber-uni/cyber-agentkit/issues/753)).

```ebnf
annotation = "<!--" , ws , "ail" , ws , part , { ws , ";" , ws , part } , ws , "-->" , [ rest ] ;
rest       = ? text after "-->" on the same line: not read, and a check warns of it ? ;
part       = keyed | version ;   (* a version only first, and only before the first heading *)
keyed      = key , ws , ":" , ws , value ;
key        = name , [ "." , name ] ;   (* a bare key has no "."; a prefixed key is its tool's name, one ".", and the key's name (D4) *)
value      = item , { ws , "," , ws , item } ;
item       = ? one or more characters other than ";" or "-->", and "," only inside "{" and "}", or for the key "extends" inside "[" and "]", trimmed ? ;
short-key-declaration = [ "ail." ] , ( "imports" | "implements" ) , "." , short-key , ws , ":" , ws , named-target ;   (* a key of the file: "ail." in front in frontmatter, none in the opt-in comment (D13) *)
short-key  = name ;
named-target = path | ? a URL, its "#fragment" included ? | "ref:" , ? a reference name ? , [ "@" , digit , { digit } ] | "asset:" , ? a file name with its extension ? ;   (* "@" and a version only after "implements"; no address but in a URL; one target, so no ",", except in a URL with no whitespace after it; a ";" in a URL only in frontmatter, as it ends an item of a comment *)
layer-list = [ "ail." ] , "extends" , ws , ":" , ws , layer , { ws , "," , ws , layer } ;   (* a key of the file, as a short-key declaration is; in frontmatter also a YAML list of the same layers, a call being a list in it (D17) *)
layer      = layer-target | call ;
layer-target = ( short-key | "ref:" , ? a reference name ? ) , [ "#" , address ] ;   (* no path: a guide is loaded by name; no group: a call takes several targets *)
call       = "[" , ws , function , ws , "," , ws , layer , { ws , "," , ws , layer } , ws , "]" ;   (* a merge operation around another means nothing (D17) *)
function   = "patch" | "combine" | "replace" | "remove" | "no-base" ;
removal    = "remove" , ws , ":" , ws , "#" , addresses , { ws , "," , ws , "#" , addresses } ;   (* under a heading; ids of the file below (D17) *)
over       = "over" , ws , ":" , ws , fingerprint , { ws , "," , ws , fingerprint } ;   (* just one on a statement; beside "remove", one for each id it names, in order, which is assumed (D17) *)
fingerprint = ? the value "seal" would have for that statement (D14) ? ;
version    = digit , { digit } , { "." , digit , { digit } } ;   (* 1, 1.0, 1.0.0; not a trailing or empty dot *)
name       = letter , { letter | digit | "-" } ;

identifier = capital , [ capital ] , [ capital ] , digit , { digit } , { "." , digit , { digit } } ;
capital    = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J" | "K" | "L" | "M" | "N" | "O" | "P" | "Q" | "R" | "S" | "T" | "U" | "V" | "W" | "X" | "Y" | "Z" ;
digit      = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" ;
letter     = capital | "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h" | "i" | "j" | "k" | "l" | "m" | "n" | "o" | "p" | "q" | "r" | "s" | "t" | "u" | "v" | "w" | "x" | "y" | "z" ;
bold-identifier = "**" , identifier , "**" ;
label-end  = ? the end of the heading or line, a space, "." , ":" , ")" , "|" , or an em dash ? ;
declaration = bold-identifier , label-end ;   (* a heading or list item whose first phrasing is this declares the Identifier *)

target     = path | [ path ] , "#" , addresses | reference | asset | short-key , [ "#" , addresses ] ;   (* an item of "depends"; a name the file declares as a short key is that key, not a path; no "#" after a key for an asset *)
mention    = "[" , ( [ path | short-key ] , "#" , addresses | "ref:" , ? a reference name ? , "#" , addresses ) , "]" ;   (* in the text of a paragraph; no space in the path or the name *)
reference  = "ref:" , ? a reference name ? , [ "#" , addresses ] ;
asset      = "asset:" , ? a file name with its extension ? ;   (* an asset declares no ids, so it takes no address *)
addresses  = address | "{" , ws , member , { ws , "," , ws , member } , ws , "}" ;   (* a group *)
member     = address | identifier , ws , ".." , ws , identifier ;   (* a range: the two differ only in their last number, which goes up *)
url-address = letter , { letter | digit | "-" | "_" | "." } ;   (* in place of an address after a short key that stands for a URL (D13) *)
anchor     = ? a heading's Markdown anchor: letters of any script, digits, "-", "_", and "." between parts, with at least one letter ? ;
claim      = namespace , ":" , anchor , { "/" , anchor } ;   (* the value of "plugin" after a heading; only in the always-loaded profile (D10) *)
namespace  = ( letter | digit | "_" | "-" ) , { letter | digit | "_" | "-" } , { "." , ( letter | digit | "_" | "-" ) , { letter | digit | "_" | "-" } } ;   (* a plugin's name *)
segment    = anchor | identifier ;
address    = [ namespace , ":" ] , { segment , "/" } , segment ;   (* the end of an id path (D9): each id is a section's or, at the end, an entry's; a heading's bold label may hold a ".", as in UC3.2/R1 *)
state-mark = "(" , ( "approved" | "decided" | "accepted" | "tentative" | "derived" | "borrowed" | "assumed" ) , ")" ;   (* after the bold ID of a statement, or alone on the line under a heading with a blank line after it (D14) *)
qualified-mark = "(" , ( "approved" | "decided" | "accepted" | "tentative" | "derived" | "borrowed" | "assumed" | "-" ) , { "," , ws , [ value ] } , ")" ;   (* after the bold ID of a statement only; "-" needs at least one "," ; a value in the Nth place is that of the Nth name of "metadata.ail.qualifiers", and "-" or nothing skips the place *)
value      = ? text with no ",", "(", ")", or line break ? ;
path       = ? an item with no "#", relative to the file ? ;

ws         = ? zero or more spaces, tabs, or line breaks ? ;
```

The tag is the lowercase word `ail` and a space, with no symbol in front ([D2](#d2-one-annotation-form-open-keys)). A comment without the tag is never an annotation: the parser reads it as if it were not there. A tagged comment that follows nothing it can describe is skipped too, and a check warns about it with its line.

Text after `-->` on an annotation's line is not read, and a check warns about it. The annotation is still read and still describes what it follows, so `<!-- ail depends: #tone --> note` gives its section that edge (decided 2026-12-17, [cyber-agentkit#732](https://github.com/cyber-uni/cyber-agentkit/issues/732) Q2 O4). An annotation may also run over several lines.

An annotation goes after what it describes ([D1](#d1-an-annotation-goes-after-what-it-describes)):

| Placement | Describes | Keys today |
| --- | --- | --- |
| Before the first heading, in a file without frontmatter | The file | the version, `depends`, `extends`, `imports.<key>`, `implements.<key>` |
| In the run of comments under a heading | That section | `depends`, `plugin`, `seal`, `from`, `remove`, `over` |
| On the line right after a paragraph | That paragraph, an entry | `depends`, `from`, `seal`, `over` |
| On its own indented line at the end of a list item | That list item, an entry | `depends`, `from`, `seal`, `over` |

A file with frontmatter puts its file-level keys under `metadata` instead: `ail` for the version, `ail.depends` for the file's edges, `ail.extends` for the files it is laid over ([D17](#d17-one-file-is-laid-over-another)), and `ail.imports.<key>` and `ail.implements.<key>` for its [short keys](#short-keys) (see [Opt-in](#opt-in)).

**The run of comments under a heading.** After a heading, blank lines are passed over. The comments that follow form the heading's run, and blank lines between them do not end it (decided 2026-12-22, [cyber-agentkit#743](https://github.com/cyber-uni/cyber-agentkit/issues/743)); a comment that spans several lines counts as one. The first line that is neither blank nor a comment ends the run. Every tagged comment in the run is the section's annotation, so an annotation may follow another tool's comment, such as `<!-- toc: false -->`, which is skipped and does not end the run. A block has one `ail` comment ([D16](#d16-at-most-one-ail-comment-for-each-block)). When it has two, both are read and the items of every `depends` count, a check warns, and `instruction format` merges them. The comments after a paragraph, and those at the end of a list item, continue on consecutive lines only.

An annotation that follows none of these places describes nothing, and the parser skips it as an ordinary comment.

**Open keys.** The grammar is closed, and the set of keys is open. A new feature adds a key and a placement rule, never new syntax ([D2](#d2-one-annotation-form-open-keys)); the one exception is a call in the value of `extends` ([D17](#d17-one-file-is-laid-over-another)). Every bare key belongs to the language, now and later. The parser keeps an unknown bare key in the model, and a check warns about it but does not fail ([D3](#d3-lenient-parsing)). A tool that knows only the core can read any profile's file, because a profile only adds keys and placement rules.

**Prefixed keys.** A tool that is not part of the language writes its own keys with its name in front, such as `sdd.from` or `sdd.why`: the tool's name, one `.`, and the key's name. A key with more than one `.` is not a key, so the reader leaves that part out, and a check warns of it as `malformed-annotation` when the comment has another part the reader can read. The parser keeps a prefixed key in the model, and no check calls it unknown. In the comment that opts a file in, and under `ail.` in frontmatter, every key is the language's, so a check warns of a tool's key in the opt-in comment (`misplaced-tool-key`): it goes in a comment of its own ([D4](#d4-bare-keys-belong-to-the-language-prefixed-keys-to-a-tool)). Everywhere else a tool's keys sit in the block's one comment, beside the language's ([D16](#d16-at-most-one-ail-comment-for-each-block)). The library answers a tool's keys under the tool's name, and takes the name and the key apart, so a tool need not write or read the dot.

**Reserved.** This is kept free for later and defined only when something needs it ([D4](#d4-bare-keys-belong-to-the-language-prefixed-keys-to-a-tool)):

- quoting an item, for a path that contains `,` or `;`. Until then an item cannot hold `;`: the `;` ends the key, and what follows it without a `key:` is a leftover part. The reader keeps the keys it can read and reports the leftover as a `malformed-annotation` warning with its line, which does not fail the check. Nothing is dropped silently, and `format` refuses the file rather than rewrite it without the leftover.

**Leniency.** A comment without the tag is never read. A tagged comment that follows none of the places above describes nothing, and the parser skips it. A check warns of every such comment, with its line, whatever keys it holds, since it looks like a mistake and is otherwise lost without a trace. It warns the same way (`unreadable-annotation`) of a tagged comment with no part the reader can read, such as `<!-- ail a.b.c: x -->`; `instruction format` leaves that comment as it is.

### Opt-in

A file opts in by declaring `ail` with a version (currently `"0.1"`, see [Language versions](#language-versions)). The profile decides where the declaration goes:

- **A file with frontmatter** declares it under `metadata`. Hosts such as the Agent Skills specification reject unknown top-level frontmatter keys but allow anything under `metadata`:

  ```yaml
  ---
  name: example-skill
  description: ...
  metadata:
    ail: "0.1"
  ---
  ```

  Agent Skills makes `metadata` a map from strings to strings, so the key is a flat string and the version is quoted. The file's edges go in the flat key `ail.depends` beside it ([D6](#d6-the-opt-in-key-and-its-form)).

- **A file without frontmatter**, such as `AGENTS.md`, declares it in an HTML comment before its first heading:

  ```markdown
  <!-- ail 0.1 -->
  # AGENTS.md
  ```

  The comment before the first heading is the file's annotation, `<!-- ail [version][; keys] -->`. It may carry keys too, such as `<!-- ail 0.1; depends: references/api.md -->`. A bare version is read only there, and a file without frontmatter opts in only when the version is there.

In frontmatter the version is the string `"0.1"`. Any other single value of `metadata.ail` (`"2.0"`, a YAML number such as `0.1` without quotes, empty, `null`) is an `unknown-version` problem that fails the check and says to write `"0.1"` ([Language versions](#language-versions)): the model carries the version as written, so the file is not read as a known version. A `metadata.ail` that is a map or a list holds no version, so the file does not opt in ([cyber-agentkit#755](https://github.com/cyber-uni/cyber-agentkit/issues/755)). The version that opts a file in through the comment is held to the same rule: `<!-- ail 2.0 -->` is an `unknown-version` problem too.

A file without frontmatter keeps that form. Opting in does not add frontmatter to it ([D6](#d6-the-opt-in-key-and-its-form)). The comment does not count in a file that has frontmatter, whatever kind of file it is, a reference file included. Frontmatter that holds only the reference record keys (`merge`, `extends`, `notice`, `sources`, `request`, `aliases`, `declined`) counts as none, so the comment still opts such a file in.

### Section identifiers

Every section has an id that the file already shows ([D15](#d15-every-id-is-visible)). It is the Markdown anchor of its heading, as GitHub writes it: the heading text in lower case, with punctuation other than `-` and `_` removed and each space written `-`. `## Implementation notes` has the id `implementation-notes`. The anchor needs a letter, so a heading without one has no id. GitHub's `-1` suffix for a repeat is not used.

A heading that leads with a bold Identifier takes that as its id in place of the anchor (`### **UC18** (induced) — title` declares `UC18`), so the id survives a new heading text. A bare `### UC18` declares nothing and has the anchor `uc18`. The key `id` is no longer read: a check warns of it (`removed-id-key`).

An id is unique only among the sections that share its parent ([D9](#d9-section-ids-are-scoped-to-their-parent)). A bold ID or a plugin's claim repeated there is a duplicate. Two headings with one anchor under one parent are no problem until something refers to them, and then the address is ambiguous.

A section's **id path** joins the ids of every heading above it, the file's title included, and its own with `/`. For example, in an AGENTS.md where two sections each have a "References" subsection:

```markdown
# AGENTS.md

## Commit Discipline

### References

## Skills

### References
```

The two `References` sections have the id paths `agentsmd/commit-discipline/references` and `agentsmd/skills/references`.

In the [always-loaded profile](#d10-a-plugins-section-in-an-always-loaded-file-carries-the-plugins-namespace), a plugin claims a section with `<!-- ail plugin: <plugin>:<name> -->` in the run under its heading. The section's id path is then the claim, such as `buddy-agent-harness:delegation`, wherever the section sits.

Every heading has an id, so an id alone does not set a section apart. A section is a **unit** when its heading has a bold ID, a plugin claims it, or a `depends` of the same file names it. Only a unit owns text of its own: the text of any other section belongs to the nearest unit above it, or to the file root. A unit and an entry also have a **name**, the ids of the units above it and its own (a claimed section's name is its claim), which is what eval inputs and compare folders are called.

An **address** names a section by the end of its id path: the whole path, or any trailing part of it down to the bare id. `references` matches both subsections above, `skills/references` only the second, and `commit-discipline` only the first section. An address that matches one section names it. An address that matches more than one is ambiguous, and a check reports it with the full path of each match, so the author can lengthen it.

A list item or a top-level paragraph declares an entry id through a bold leading Identifier ([#753](https://github.com/cyber-uni/cyber-agentkit/issues/753), [D15](#d15-every-id-is-visible)):

```markdown
## Implementation notes

- **UC7.1** Two sections share the namespace and the bare id under one parent: the duplicate is reported.
  <!-- ail sdd.from: R5, R27 -->

**R7** Keep one public type per file.
```

A bold leading label of the form `R5`, `UC3.2`, `E07`, or `C1` is an Identifier; a bare or backticked label does not declare. A table row declares nothing either: it cites an id with a [mention](#mentions) ([D15](#d15-every-id-is-visible)). An entry takes no namespace. It is addressed like a nested section: `#implementation-notes/UC7.1`, or any trailing part of that path. An entry id repeated in the same section, or equal to the id of a section nested there, is a duplicate.

An edge to a section reaches its whole subtree: its own text and every subsection under it, including subsections that declare ids of their own ([D7](#d7-an-edge-reaches-the-whole-subtree)). An edge to an entry reaches that entry alone, with what is nested in it and what its own edges reach ([cyber-agentkit#729](https://github.com/cyber-uni/cyber-agentkit/issues/729)).

### Dependency edges

A section declares what it depends on in the same comment, or in another tagged comment in the run of comments under its heading. An entry declares its edges the same way. The example is a whole opted-in file: it declares `#setup`, and `references/api.md` and `src/client.ts` are files:

```markdown
<!-- ail 0.1 -->

# Notes

## Implementation notes

<!-- ail depends: references/api.md, #setup, src/client.ts -->

## Setup
```

An edge targets one of:

- a file, as a path relative to the file;
- a section or an entry in the same file, as `#<address>`;
- a section or an entry in another opted-in file, as `<path>#<address>`;
- a reference loaded by name, as `ref:<name>`, or a section of it, as `ref:<name>#<address>`. It resolves to the content a run resolves for that name, from whichever tier holds it ([D8](#d8-an-edge-can-name-a-reference)).

Several sections or entries of one file can share the path as a group, `spec.md#{R1, R4}`, and a run of Identifiers can be a range inside one, `spec.md#{R1..R4, UC2}`. A group is short for one edge per id: each id resolves, or not, by itself, and an id a range takes in must exist. A rename or a move rewrites an address inside a group and leaves the rest as written; it stops at an id that only a range takes in, since the range has no text of its own for it.

An address is the section's id, or its id path, or a trailing part of it (see [Section identifiers](#section-identifiers)). An address that ends in an entry id names the entry. An edge whose address matches no section or entry, or more than one, resolves to nothing.

A file may also list edges that apply to the whole file. Where they go is set by the profile: in frontmatter the flat key `metadata.ail.depends`, and in a file without frontmatter the opt-in comment, such as `<!-- ail 0.1; depends: references/api.md -->`.

### Short keys

A file can give a target a short key, once, and write the key wherever a dependency or a mention writes the target ([D13](#d13-a-file-gives-a-target-a-short-key)). In frontmatter:

```yaml
metadata:
  ail: "0.1"
  ail.imports.ctl: references/controller.md
  ail.implements.recipe: ref:scaffold.recipe@1
  ail.depends: "ctl#setup"
```

In a file without frontmatter, the same keys go in the opt-in comment without `ail.`: `<!-- ail 0.1; imports.ctl: references/controller.md; depends: ctl#setup -->`. Then `[ctl#R4]` is a mention of an entry of `references/controller.md`.

`imports` only names the target. `implements` also says that the file fulfils what the target asks for. A file that is laid over the target says so with `extends`, which can use the key ([D17](#d17-one-file-is-laid-over-another)). Neither `imports` nor `implements` is a dependency: the target counts for an eval case only when a `depends` uses the key. A declared key wins over a file of the same name, which `./ctl` still names. A check fails on a key declared twice, a name that is not a `name`, a value that is not one whole target, a version after `imports`, and a file that is not there. A comma in a URL is part of the URL unless whitespace follows it. A URL that holds a `;` goes in frontmatter, or writes it as `%3B`, because a `;` ends an item of a comment. An `asset:` target names the file of exactly that name ([D8](#d8-an-edge-can-name-a-reference)). One that is missing, or that two plugins hold, fails the check, whether a declaration names it or a `depends` does, and a `#` on one fails too, in `depends` or in a mention.

### Mentions

A mention refers to a declared id without depending on it, such as a verdict row that names a criterion, or a sentence that points at another section. It is a target with an address in square brackets, written in the text ([D12](#d12-a-mention-is-a-target-in-square-brackets)):

```markdown
| Criterion | Verdict |
| --- | --- |
| [spec.md#R4] | pass |

A move follows [#R4], and [spec.md#{UC1, UC3..UC5}] say when.
```

- It is read in a paragraph, a list item, a table row, and a quote. A heading, code, a comment, a link, and an escaped `\[` hold none.
- It needs an address: a whole file is a dependency or a link, not a mention.
- It resolves as an edge does. One that names nothing, or more than one thing, fails `instruction check`. One through a key for a URL names a part of that page, and nothing is checked for it (D13).
- It is not an edge, so what it names is not part of an eval case's input hash.
- `instruction trace` lists it, `instruction delete` refuses while one is left outside what it removes, and `rename`, `move`, `split`, and `merge` rewrite it.

Markdown reads a bracket followed at once by `(` as a link, and one at the start of a line followed by `:` as a link definition. Text such as `[#R4](note)` or `[#R4]: holds` therefore disappears from the page, and the check warns about it.

### Intermediate model

The parser produces one model per file, validated by a published JSON Schema:

- the language version and the profile;
- the sections, with id, id path, name, whether each is a unit, a plugin's claim, heading text, level, state and its records, and source range;
- the entries, with id, owning section, state, qualifiers, and source range;
- the edges, each with its source (file, section, or entry) and its resolved target;
- the files it is laid over, in order, and for each section and entry the ids it removes and the text it was written over ([D17](#d17-one-file-is-laid-over-another));
- the declarations of short keys, each with its key, its word, its target, and its line, and, on each edge and mention written with a key, the key and what it stands for;
- the mentions, each with the section and entry it sits in, its source range, and its resolved target;
- the annotation keys it does not know, and the prefixed keys of other tools, with where they sit, so later tools and checks can read them.

The model can be dumped, so a person or an agent can see exactly what a section or an eval case depends on.

## Skill profile

### Opt-in

Use `metadata.ail` in `SKILL.md` frontmatter. File-wide edges go in `metadata.ail.depends`. A file under `references/` that a skill loads opts in as any file does: under `metadata` when it has frontmatter, with the `<!-- ail 0.1 -->` comment when it has none. A reference loaded by name opts in through its composed frontmatter, so `skill test` reads a reference held in one file as `instruction explain` reads that file. `instruction explain` reads each layer of a layered reference on its own ([D8](#d8-an-edge-can-name-a-reference)).

File-wide edges reach every command's scope. For files that only the root scope reads, such as a list of links, put `depends` on a section that is not a unit and sits under none instead: no unit owns its text, so only the root scope follows its edges. Added 2026-12-22 ([cyber-agentkit#763](https://github.com/cyber-uni/cyber-agentkit/issues/763)).

### Sections

The profile recognizes these section ids:

| Id | Holds | Required |
| --- | --- | --- |
| `intent` | What the skill is for | No |
| `commands` | The command router of a skill with several commands | When the skill routes to command files |
| `done-when` | The skill's criteria | When the skill has an eval suite |

The id is the heading's anchor, so these are headings such as `## Intent`, `## Commands`, and `## Done when`.

### `skill check`

When a skill opts in, structural failures get check ids of their own:

- the file fails to parse, or an id it declares is not a name (the model is not validated against its schema at run time: it comes from the reader, whose tests cover the schema);
- a bold ID is used twice under one parent;
- an edge's address matches more than one section;
- an edge resolves to nothing;
- a required section is missing.

The checks also warn on coupling, for example a Markdown link from a section to a file that the section's `depends` does not list. They warn, without failing, when an opted-in file is not in canonical form, and name `instruction format`.

A skill that does not opt in keeps today's checks. It may also get a warning that suggests opting in.

### `skill test`

When a skill opts in, an eval case's input hash covers only what the case depends on: its scope's sections, and everything they reach through edges. Editing a section outside that set leaves the case fresh. The report marks such a case "fresh by section", so it can be told apart from one that is fresh because the whole file is unchanged.

- A command file's scope counts that whole file, plus the parts of `SKILL.md` every run loads (the front matter and the text before the first `##`) and what the file's edges reach.
- The root scope counts the front matter, the text before the first `##`, the text no unit owns, and what `metadata.ail.depends` and the edges in that text reach. A unit that nothing reaches is outside the root scope.
- A reached Markdown file that opts in, whether linked by path or loaded by name, counts the way the root scope counts `SKILL.md`: its front matter, the text no unit owns, and what its own edges reach. A unit of it counts only when an edge reaches it, such as `references/api.md#auth` or `ref:<name>#<id>`. An edge from another file that names a section counts that section alone, whether or not it is a unit of its own file. Skills offload much of their instructions to references, so this matters as much there as in `SKILL.md`.
- A reached file that does not opt in counts whole, since it has no ids to narrow by.
- The `description` in a file's front matter counts only for triggering, in `SKILL.md` and in a reference alike.
- State marks, qualifiers and the line that declares them, the records `from`, `seal`, and `plugin`, and tool keys are not hashed, except where they are written in code ([D14](#d14-a-statement-says-how-settled-it-is)).
- The declarations of short keys count for no case, in frontmatter and in the opt-in comment alike. What a key stands for counts where a `depends` uses it.

A section is named in the inputs by its name, the ids of the units above it and its own, such as `SKILL.md #commands/route`. Two units that would share a name are named by their full id paths. A heading above them that is no unit can be reworded without changing the name.

A skill that does not opt in keeps today's hashing: heading-name matching, with the whole body included for the root scope.

## Other consumers

- **`instruction compare`** already addresses a wording as `<file>#<heading>`. With the always-loaded profile, it can address a declared id instead and reuse a measured result while that section and its edges are unchanged.
- **Section wording history** ([cyber-agentkit#505](https://github.com/cyber-uni/cyber-agentkit/issues/505)) offers a plugin's new wording of an AGENTS.md section to users who adopted an older one, and leaves alone users who wrote their own. Today each section is found and matched by its heading and its full text. A plugin's claim gives a section an identity that survives rewording, so its history can be keyed by it and a present section can be judged against that history. Amending writes to a section by that identity, and a check can require a history entry whenever a claimed section changes its wording. The claim also says which plugin the section belongs to ([D10](#d10-a-plugins-section-in-an-always-loaded-file-carries-the-plugins-namespace)).
- **Subagent definitions** are read by `src/subagents`. A profile for them would put the opt-in under the harness's frontmatter rules, which differ from the Agent Skills ones.

## Processing instructions

People and agents both edit instruction files, so the language needs tools that rewrite a file, not only read it. Every rewrite goes through the model: parse the file, change the model, then render the file again. A rewrite never changes the wording inside a section, and the result must parse to the model that was intended.

The operations this needs:

- **Format:** render a file in canonical form: where the tagged comments go, and the whitespace around them. A criterion item is left as written, since the language does not define criteria. A check reports a file that is not in canonical form, so an agent's edit can be normalized before review.
- **Rename:** change a heading's text or a bold ID and update every edge that targets it, in this file and in others.
- **Record a state:** look up where a state came from, and seal a section whose state is settled, or a statement in any state.
- **Move, split, or merge sections:** restructure a file while keeping every edge valid. A split or merge says where each edge goes.
- **Opt in:** add the declaration to an existing file and suggest `depends` from the links each section already has.

The commands and the order they ship in are recorded in [D11](#d11-the-instruction-commands-and-the-order-they-ship-in). `instruction explain` has shipped ([cyber-agentkit#716](https://github.com/cyber-uni/cyber-agentkit/pull/716)).

## Design decisions

### D1. An annotation goes after what it describes

**Decision.** An annotation goes after the element it describes: in the run of comments under a heading, on the line right after a paragraph, and for a list item on its own indented line at the end of the item. A section declares its id, and its `depends`, in a tagged comment in that run. The language has no other placement. Amended 2026-12-16 ([cyber-agentkit#726](https://github.com/cyber-uni/cyber-agentkit/issues/726)): the rule covers paragraphs and list items too, and the reasons against the places before an element are recorded here. Amended 2026-12-17 ([cyber-agentkit#660](https://github.com/cyber-uni/cyber-agentkit/issues/660)): a heading's annotation is on the first non-blank line after the heading, with only blank lines between, because Prettier 3.10.3 writes a blank line between a heading and the comment after it, and the earlier rule, the line right after, then stopped reading that comment. Prettier leaves a paragraph's annotation on the line right after the paragraph and a list item's on its own indented line, so those placements are unchanged. Both the old form and Prettier's form read the same. Amended 2026-12-17 ([cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741)): the place is the run of comments under the heading, which starts on that first non-blank line, so an annotation may follow another tool's comment and several annotations of one run add up ([Grammar](#grammar)). Amended 2026-12-20 ([cyber-agentkit#753](https://github.com/cyber-uni/cyber-agentkit/issues/753)): a list item declares its id through a bold leading Identifier and no longer in its annotation, and a heading may declare its id that way too. Amended 2026-12-22 ([cyber-agentkit#743](https://github.com/cyber-uni/cyber-agentkit/issues/743)): blank lines between the comments of the run do not end it; the first line that is neither blank nor a comment does. Amended 2026-12-23 ([cyber-agentkit#801](https://github.com/cyber-uni/cyber-agentkit/issues/801)), and built: ids left the comment ([D15](#d15-every-id-is-visible)), and a block has one language comment ([D16](#d16-at-most-one-ail-comment-for-each-block)).

**Options considered.**

| Form | Example |
| --- | --- |
| Comment after the element (chosen) | `## Implementation notes` then `<!-- ail id: impl-notes -->` |
| Comment above the heading | `<!-- ail id: impl-notes -->` then `## Implementation notes` |
| Comment above or at the start of a list item | `<!-- ail id: UC7.1 -->` above `- UC7.1 ...`, or `- <!-- ail id: UC7.1 --> UC7.1 ...` |
| Heading attribute | `## Implementation notes {#impl-notes}` |
| Comment on the heading line | `## Implementation notes <!-- ail id: impl-notes -->` |
| Section list in frontmatter | `metadata.sections: [{ id: impl-notes, heading: ... }]` |

**Why.**

- **The id is for tools and editors, not for readers.** Agents and editors read the raw Markdown, where every form is visible. Only readers of the rendered page see a difference, and an id gives them nothing. So hiding the id when rendered is a plus, not a loss.
- **After is the only place that works for every kind of element.** A comment above a heading would fall inside the previous section's range, so the previous section would own the next section's id. A comment above a list item at column 0 splits the list in two, and an indented one above the item joins the previous item. A comment at the start of a list item turns the item into raw HTML, so the item stops rendering as a list item. After the element, none of these happens.
- **A heading attribute shows as literal text where skills are read.** GitHub, the `npx skills` listings, and default CommonMark render `{#impl-notes}` as part of the heading. Only Pandoc, MkDocs with `attr_list`, or remark with a plugin hide it.
- **A heading attribute changes the heading's anchor on GitHub.** Tested on GitHub on 2026-12-13: `## Implementation notes {#impl-notes}` gets the anchor `#implementation-notes-impl-notes`, so existing links to `#implementation-notes` break.
- **A comment on the heading line also changes the anchor.** GitHub hides the comment but keeps the space before it: `## Implementation notes <!-- ail id: impl-notes -->` gets the anchor `#implementation-notes-`. Without the space (`## Implementation notes<!-- ail id: impl-notes -->`), the anchor stays `#implementation-notes`. But a formatter or an editor adding that one space would silently break links, so the form is too fragile to allow.
- **A comment after the heading changes nothing that renders.** Tested on GitHub on 2026-12-13: the heading and its anchor are the same as without the comment.
- **The comment also carries `depends`.** A heading attribute would need a comment beside it anyway, or a long attribute such as `{#impl-notes depends="..."}` that also renders. That makes two syntaxes for one job.
- **A frontmatter list sits far from the section it names,** so a heading can be renamed or moved without the list noticing, and a file without frontmatter can't use it.

**What the visible form would have given.** A visible id warns an editor that something depends on the section. The parser covers this: a heading can be reworded freely because it is not the id, and `skill check` fails when an id that an edge or an eval scope uses disappears.

### D2. One annotation form, open keys, one tag

**Decision.** The language adds one syntactic form, the `key: value` annotation, and grows only by adding keys and placement rules. This keeps it open for extension but closed for modification. A profile adds keys and placement rules on top of the core and changes none of its rules. So any file that follows a profile is also a valid core file, and its model is a valid core model. Every annotation starts with the tag `ail`, the lowercase word and a space, with no symbol in front, so a comment without it is never ours. Amended 2026-12-16 ([cyber-agentkit#726](https://github.com/cyber-uni/cyber-agentkit/issues/726)).

**Why.** The lesson from TypeScript is to avoid painting the syntax into a corner. A construct with syntax of its own, such as a heading attribute or a special list marker, fixes its shape before its uses are known. A new key costs only a name. The criterion marker was once the one exception, because a criterion is a list item that readers see; it is SDD's, not the language's, and the language dropped it ([cyber-agentkit#731](https://github.com/cyber-uni/cyber-agentkit/issues/731)). A call in the value of `extends` is the one exception now, because a key for each mode would lose the order of the list ([D17](#d17-one-file-is-laid-over-another), 2026-12-28).

**Why a tag.** Before the tag, any comment that read as `key: value` right after a heading counted as ours, so another tool's `<!-- toc: false -->` landed in the model with an unknown-key warning. The tag makes the claim explicit. The options for the tag:

| Tag | Why not chosen |
| --- | --- |
| `@ail` | `@` notifies a GitHub user whenever the syntax is discussed in an issue or a pull request. |
| `#ail` | VS Code reads `#region` as a folding marker, and our own addresses start with `#`. |
| `-ail`, `!ail`, `$ail`, `[ail]` | A symbol in front adds noise to every comment and gains nothing over the word. |
| `ai` | People already write `<!-- AI: ... -->` notes for other readers. |
| `ail` (chosen) | The name of the language, short, and not a word people open a comment with. |

### D3. Lenient parsing

**Decision.** The parser accepts any well-formed tagged annotation and records unknown keys in the model. It skips a comment that is not a tagged annotation. Problems such as a duplicate id or an edge that resolves to nothing are check results, not parse failures. The JSON Schema leaves `additionalProperties` open wherever a key can be added.

**Why.** The main reader is an agent, and an agent still works when a file is slightly wrong. Rejecting a file would cost more than it protects. A project that wants more in CI runs `instruction check --strict`, where every warning fails the check, such as an unknown key that may be a typo. It is an option of the check, and the language does not change. Added 2026-12-22 ([cyber-agentkit#706](https://github.com/cyber-uni/cyber-agentkit/issues/706)).

### D4. Bare keys belong to the language, prefixed keys to a tool

**Decision.** A bare key has no `.` and belongs to the language, whether or not the reader knows it yet. A prefixed key is `<tool>.<key>`, such as `sdd.from`, and belongs to the tool its prefix names. The parser keeps a prefixed key in the model, and a check passes it. A check warns about an unknown bare key. The reserved `x-` form is dropped: an `x-` key is an unknown bare key. Quoting an item stays reserved, and until a consumer needs it the parser treats it as plain text and a check warns that it is reserved. Amended 2026-12-16 ([cyber-agentkit#726](https://github.com/cyber-uni/cyber-agentkit/issues/726)): this defines the dotted keys the design reserved. Amended 2026-12-22 ([cyber-agentkit#795](https://github.com/cyber-uni/cyber-agentkit/issues/795)): everything under `ail.` in frontmatter, and everything in the opt-in comment, the one that carries the version, belongs to the language, with a `.` or without. So `imports.ctl` in the opt-in comment is the language's ([D13](#d13-a-file-gives-a-target-a-short-key)). A tool writes its keys in a comment of its own, and a check warns of a tool's key in the opt-in comment. Amended 2026-12-28 ([cyber-agentkit#966](https://github.com/cyber-uni/cyber-agentkit/pull/966)): a tool's keys go in the block's one comment ([D16](#d16-at-most-one-ail-comment-for-each-block)), and only the opt-in comment keeps them out. In any other comment a dotted key belongs to the tool its prefix names, so a new dotted key of the language never takes a name a tool uses.

**Why.**

- **A new bare key never collides.** Because every bare key belongs to the language, a later version can add `loads` or `runs` without taking a name a tool already uses.
- **Another tool gets room without a registry.** A tool writes its name in front of its keys and owns that prefix, so two tools never clash, and the language needs no list of them.
- **One rule is enough.** `x-` for tools outside the project and a dotted key for profiles were two ways to say that a key is not the core's. The prefix says it once.

### D5. The edge key is `depends`

**Decision.** An edge is declared with the key `depends`, both in a tagged annotation and, for the whole file, as the flat key `metadata.ail.depends` in frontmatter.

**Why.**

- **The agent reads the key too.** `reads: references/api.md` reads like an instruction, and it could lead an agent to load the file at once, even when the skill loads it only on demand. `depends` states a relationship and asks for no action.
- **Not every edge is a read.** A section may describe a script, run it, or write to a file. Its eval goes stale when that file changes, even though the agent never reads it.
- **Broad first, narrow later.** Under D2, a later slice can add narrower keys such as `loads` or `runs`, each a kind of `depends`. Widening a narrow key would mean renaming a key that files already use.

### D6. The opt-in key and its form

**Decision.** A file without frontmatter opts in with the comment `<!-- ail 0.1 -->` before its first heading, and opting in never adds frontmatter to it. A file with frontmatter opts in with the key `ail` under `metadata`, as a flat string key with a quoted version, `ail: "0.1"`, and carries its file-wide edges in the flat key `ail.depends` beside it. `enhance` adds the key to a file that already has frontmatter, as the owner approves ([cyber-agentkit#696](https://github.com/cyber-uni/cyber-agentkit/issues/696), Q33 O32), while a file without frontmatter still never gains any. Amended 2026-12-16 ([cyber-agentkit#726](https://github.com/cyber-uni/cyber-agentkit/issues/726)): the key was `instruction-lang`, and the comment had no tag.

**Why.**

- **An agent reads the key cold.** `ail` is the name of the language, and the tagged comment `<!-- ail 0.1 -->` is the same tag every annotation carries, so one word marks both the file and its annotations.
- **`metadata` is shared.** Other tools put keys there, so a generic key such as `instruction` could collide with them. The name `ail` is the language's, and a tool that writes to `metadata` follows D4 and prefixes its own keys.
- **Flat string keys, because Agent Skills `metadata` maps strings to strings.** A nested map such as `metadata.ail: { version: "0.1", depends: ... }` would break a validator that checks the type. So the version is the string `"0.1"`, quoted so YAML does not read it as a number, and the file's edges are the separate string key `ail.depends`, a comma-separated list.
- **AGENTS.md has no frontmatter in its format.** Adding frontmatter would take the file outside its host format, and nobody has checked how each harness treats it. GitHub also renders frontmatter as a table, but hides a comment.
- **The comment form is needed anyway,** for a section of a global instruction file and for reference files that have no frontmatter. Allowing frontmatter as well would give one kind of file two ways to opt in. For the same reason the comment does not count in a file that has frontmatter, a reference file included: such a file opts in only under `metadata`. Frontmatter that holds only the reference record keys, which the `reference` commands write, counts as none. (User said, [cyber-agentkit#661](https://github.com/cyber-uni/cyber-agentkit/issues/661) Q9, Q15, Q17: "For those that should be in frontmatter, keep them in frontmatter".)

### D7. An edge reaches the whole subtree

**Decision.** An edge to a section depends on the section's own text and on every subsection under it, including a subsection that has an id of its own. Each piece of text still belongs to one id, the nearest enclosing one, for tools that track sections one by one, such as wording history.

**Why.**

- **Section structure carries meaning.** A subsection elaborates its parent, so changing it changes what the parent says. (User said.)
- **It leans toward re-running too much rather than missing a change.** An eval that depends on a section may re-run when a subsection changes. It never stays fresh when what it read has changed.
- **A narrower edge stays possible.** A case that needs only the subsection can depend on its id directly.

### D8. An edge can name a reference

**Decision.** A `depends` item may be `ref:<name>` or `ref:<name>#<id>`. It names a reference loaded by name and resolves to the content a run resolves for that name, from whichever tier holds it (managed, repo, user, or plugin).

**Why.**

- **Skills offload instructions to references.** Without a way to name one, a scope could never narrow to a section of a reference it loads by name, so every edit to that reference would stale it. (User said.)
- **It adds no syntax.** `ref:` is a prefix on an item, read like a URL scheme. The grammar's forms and the annotation stay the same.
- **A path cannot do it.** The same name can resolve to a different file in each tier, and to a file outside the skill's folder.

**Amendment, 2026-12-15 (the Council, [cyber-agentkit#661](https://github.com/cyber-uni/cyber-agentkit/issues/661) Q9 to Q11).** A named reference is read as it is composed from its tiers, never as one file of them:

- **Q9, the opt-in comes from the composed frontmatter.** A run reads whether a named reference opts in from its composed frontmatter, record keys left out, so it reads a reference held in one file as `instruction explain` reads that file. A layer that adds other frontmatter over a layer that opts in with the comment switches the comment off, unless the composed `metadata` sets `ail` (Q16). `instruction explain` reads each layer on its own (Q14). What its frontmatter adds to a case's hash is that composed frontmatter, except the description.
- **Q10, section ids survive composition.** A section keeps its tagged id comment on the first non-blank line after its heading in the composed reference ([D1](#d1-an-annotation-goes-after-what-it-describes)), so a layered reference is read by its sections. Amended 2026-12-17 ([#660](https://github.com/cyber-uni/cyber-agentkit/issues/660) Q70 O143).
- **Q11, `metadata` merges by key.** The composed frontmatter merges `metadata` one level deep: an upper tier's `metadata` adds or replaces single keys, so the opt-in stays unless the upper tier sets it.

**Amendment, 2026-12-22 ([cyber-agentkit#795](https://github.com/cyber-uni/cyber-agentkit/issues/795)).** An asset loaded by name can be named too, as `asset:<file name>`, beside `ref:<name>`. The name is the full file name with its extension, such as `asset:issue-template.md`, because `x.bat` and `x.json` are two assets. It resolves to the file with exactly that name, from the highest tier that holds one, so an override keeps the file name. An asset declares no ids, so it takes no address.

**Built, 2026-12-23 ([cyber-agentkit#795](https://github.com/cyber-uni/cyber-agentkit/issues/795)).** The asset loader takes a full file name since [cyber-agentkit#806](https://github.com/cyber-uni/cyber-agentkit/pull/806), so the form works wherever `ref:<name>` does. An asset that is missing, or that two plugins hold, fails `instruction check` and `skill check`, whether an `imports`, an `implements`, or a `depends` names it, as a path that is not there does and a `ref:` does not. An address on an asset fails too, in a mention as in an edge. `instruction format` and `instruction explain` look for assets as the check does. For `skill test` the answering file is an input, a binary one by its bytes. A name with no extension, or one the loader refuses, names no asset.

### D9. Section ids are scoped to their parent

**Decision.** An id is unique only among the sections under the same nearest ancestor with an id. A section is named by its id path, ids joined by `/`, or by any trailing part of that path down to the bare id. An address that matches more than one section is ambiguous, and an edge with one fails the check, as an edge that matches nothing does. Plugins get no namespace of their own in the language. Amended 2026-12-23 ([cyber-agentkit#801](https://github.com/cyber-uni/cyber-agentkit/issues/801)), and built: the id is the heading's anchor or its bold ID ([D15](#d15-every-id-is-visible)). Scoping and addresses stay as they are here.

**Options considered.**

| Option | Why not chosen |
| --- | --- |
| Ids unique across the whole file (as shipped first) | The same kind of section often appears twice in one file, such as a "References" subsection under two sections. Authors and agents then invent names nobody else uses, and agents have been seen searching back and forth for an unused one. |
| Only bare ids or full paths | It is stricter, but a sibling's subsection must then be named by its full path even when a shorter one is clear. |
| Relative paths (`../other/references`) | It adds syntax that suffix matching makes unnecessary, and a relative address breaks when the section holding the edge moves. |
| A namespace per plugin | Nesting does not separate two plugins that each keep a top-level `delegation` section in one user's AGENTS.md. How a plugin claims its sections belongs to [cyber-agentkit#505](https://github.com/cyber-uni/cyber-agentkit/issues/505), which owns amending that file, not to the core. [D10](#d10-a-plugins-section-in-an-always-loaded-file-carries-the-plugins-namespace) later added a namespace to the always-loaded profile only. |

**Why.**

- **Compatible with what shipped.** Section ids allow only letters, digits, and `-`, so `/` was free. Scoping relaxes the duplicate rule, and a bare id that is unique in the file matches the section it matched before. Every file and every edge that is valid today stays valid and names the same section.
- **One rule for every address.** A bare id is the one-part case of a trailing path, so there is no separate lookup for bare ids and paths.
- **Ambiguity is reported, never guessed.** Picking the first match would silently move an edge when a section is added. A duplicate under one parent is still a `duplicate-id`, and `instruction find` still returns the first section for one. An ambiguous address instead lists every match.
- **Stable names in recorded results.** Inputs are named by full id path, which changes only when an id on that path changes. A recorded result for a nested section that sits under a parent with an id goes stale once, when its input name gains the path.
- **`/` reads as nesting.** It is the separator people already read as a path, and the `#` before it still divides the file from the section, so a reference name that contains `.` is unaffected.

### D10. A plugin's section in an always-loaded file carries the plugin's namespace

**Decision.** In the always-loaded profile (AGENTS.md and the other always-loaded instructions), a section a plugin ships may carry the plugin's name as a namespace on its id, such as `<!-- ail id: buddy-agent-harness:delegation -->`. The owner's own sections stay bare. An id with a namespace is unique with its namespace, so two plugins can each keep a `delegation` section in one file. An address may leave out the namespace when only one section matches, as a trailing id path may leave out its parents. The core and the skill profile keep D9: they have no namespaces. Amended 2026-12-23 ([cyber-agentkit#801](https://github.com/cyber-uni/cyber-agentkit/issues/801)), and built: the name moved from the id to the key `plugin`, such as `<!-- ail plugin: buddy-agent-harness:delegation -->` ([D15](#d15-every-id-is-visible)). (User said, [cyber-agentkit#505](https://github.com/cyber-uni/cyber-agentkit/issues/505), amending D9 for this profile.)

**Options considered.**

| Option | Why not chosen |
| --- | --- |
| No namespace; a plugin lists the id paths it claims | A list records who owns a section but cannot stop two plugins, or a plugin and the owner, from keeping the same top-level id, which is a duplicate. |
| A namespace in the core language | Every file kind would allow it, but a skill has one owner, so a namespace there means nothing. |
| An owner key beside the id (`from: <plugin>`) | The id stays short, but uniqueness then counts the owner as well as the parent, which changes D9's rule anyway, and the address cannot name the owner. |
| Each plugin nests its sections under its own parent section | It needs no language change, but it adds a heading level to the user's file. |

**Why.**

- **The id is the claim.** A section's namespace says which plugin claims it, so `enhance` needs no separate list of claimed sections, and a section's wording history is keyed by namespace and id path.
- **Common names stay usable.** Plugins can each ship a `delegation` or `commits` section without choosing names nobody else uses.
- **Short addresses still work.** Leaving out a namespace that only one section has is the same rule as a trailing id path.

**Amendment, 2026-12-14 (the Council).**

- **Scope of the profile.** An `AGENTS.md` or `CLAUDE.md`, by base name, belongs to the always-loaded profile when it opts in, by the comment form (a file without frontmatter) or by the `ail` key in its frontmatter ([D6](#d6-the-opt-in-key-and-its-form)). Either form lets a plugin's sections carry the plugin's namespace on their ids. The core and the skill profile keep D9 and have no namespaces: a namespaced id in any other file, such as a skill or a reference file however it opts in, is an invalid id. This narrows "AGENTS.md and the other always-loaded instructions" above to the two base names harnesses share. (The Council, Q33 O32 on [cyber-agentkit#696](https://github.com/cyber-uni/cyber-agentkit/issues/696): "Widen D10 in #696", widening the amendment of 2026-12-14 that took only the comment form.)
- **Q1 O3, an exact match wins.** An address that equals a section's full id path names that section, even when other sections match it with the namespace left out, so `delegation` names the owner's own section and not `buddy-agent-harness:delegation`. This holds among sections that differ only by namespace. The D9 nesting case stays ambiguous: `b` is still ambiguous between a top-level `b` and a nested `a/b`. Since an id path now starts with the file's title ([D15](#d15-every-id-is-visible)), the owner's path is read with the title left out too: under `# Repo`, `releases` names the owner's `repo/releases` and not `plugin:releases`. The title is the file's level-1 heading when it has exactly one (decided 2026-12-23, [cyber-agentkit#801](https://github.com/cyber-uni/cyber-agentkit/issues/801)). A bare name stays ambiguous between two plugins when the owner has no such section, and between two of the owner's sections.
- **Q2 O6, an `@plugin/` folder in compare.** `instruction compare` puts a namespaced section's cases and results under a top folder `@<plugin>`, with the bare id path beneath it, such as `cases/@buddy-agent-harness/delegation.yaml` and `results/@buddy-agent-harness/delegation/`. No folder name holds a `:`, and `@` cannot appear in an id, so the folder never collides with an owner's section named after the plugin.

### D11. The instruction commands and the order they ship in

**Decision.** The commands live under `instruction`: `instruction explain`, `instruction format`, and later `instruction init` and `instruction rename`. The language is not tied to one kind of file, so one command serves every profile and a new profile adds no commands. Opting in and assigning ids are one operation, `instruction init`. Format takes a `--check` flag instead of having a separate check command. `skill check` warns, without failing, when an opted-in file is not in canonical form.

The order is explain, then format, then init, then rename. `instruction explain` has shipped ([cyber-agentkit#716](https://github.com/cyber-uni/cyber-agentkit/pull/716)). `instruction init` has shipped ([cyber-agentkit#703](https://github.com/cyber-uni/cyber-agentkit/issues/703)). These stay deferred, each with its own issue:

- Format: [cyber-agentkit#660](https://github.com/cyber-uni/cyber-agentkit/issues/660)
- Rename an id (`instruction rename`): [cyber-agentkit#704](https://github.com/cyber-uni/cyber-agentkit/issues/704)
- Move, split, or merge sections: [cyber-agentkit#705](https://github.com/cyber-uni/cyber-agentkit/issues/705)
- Explain for the AGENTS.md profile: [cyber-agentkit#707](https://github.com/cyber-uni/cyber-agentkit/issues/707)
- A skill's criteria in explain, read by the skill tools: [cyber-agentkit#708](https://github.com/cyber-uni/cyber-agentkit/issues/708)

**Amendment, 2026-12-23 ([cyber-agentkit#801](https://github.com/cyber-uni/cyber-agentkit/issues/801)).** `instruction init` assigns no ids, since each heading has one ([D15](#d15-every-id-is-visible)). It proposes the opt-in and `depends`.

**Amendment.** The plan of no separate check command changed for the structural check: a separate `instruction check <file>` command reports an opted-in file's structural problems and fails on a duplicate id, an invalid id, or an edge to nothing. It shipped in [cyber-agentkit#678](https://github.com/cyber-uni/cyber-agentkit/pull/678). `format --check` is still planned for canonical form.

**Amendment ([cyber-agentkit#750](https://github.com/cyber-uni/cyber-agentkit/issues/750)).** `instruction delete` takes an id out and leaves the text. With `--with-text` it removes the whole entry, or the section with everything under it, and the comments that describe something there; a section named only by its heading anchor can be removed this way. Without `--yes` it prints that text and writes nothing. It is refused, listing every use, while a `depends` edge, a mention, or a cited item outside the removed text names an id in it, in the file or in a file named with `--also`; uses inside the removed text do not count. No use is removed for the caller. Text outside the removed part stays as written, except that where two blank lines would meet, one is left. A comment that is no annotation and sits right above the next heading stays. It is also refused when the text that stays would not read as before, such as a numbered item that would become part of a paragraph, or when it would leave one comment of a managed region's `begin` and `end` pair.

(User said, [cyber-agentkit#658](https://github.com/cyber-uni/cyber-agentkit/issues/658).)

| Decision | Status |
| --- | --- |
| D1 an annotation goes after what it describes | Decided |
| D2 one annotation form, open keys, the tag `ail` | Decided |
| D3 lenient parsing | Decided |
| D4 bare keys belong to the language, prefixed keys to a tool; quoting reserved | Decided, quoting reserved |
| D5 edge key `depends` | Decided |
| D6 opt-in `<!-- ail 0.1 -->` without frontmatter, `metadata.ail` and `metadata.ail.depends` with it | Decided |
| D7 an edge reaches the whole subtree | Decided |
| D8 an edge can name a reference | Decided |
| D9 section ids scoped to their parent, addressed by trailing path | Decided |
| D10 a plugin namespace on an always-loaded section id | Decided |
| D11 the instruction commands and their order | Decided |
| D12 a mention is a target in square brackets | Decided |
| D13 a file gives a target a short key, with `imports` and `implements` | Decided |
| D14 a statement says how settled it is, with seven states | Decided |
| D15 every id is visible: a section's anchor, or a bold ID | Decided |
| D16 at most one `ail` comment for each block | Decided |
| D17 one file is laid over another, with `extends`, `remove`, and `over` | Decided |

### D12. A mention is a target in square brackets

**Decision.** A mention of a declared id is written as a `depends` target with an address in square brackets: `[#R4]`, `[api.md#auth]`, `[spec.md#{R1, R3..R5}]`. Decided 2026-12-22, [cyber-agentkit#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).

- **One grammar.** The text in the brackets is the grammar of an edge target, so an author learns one form and a tool resolves and rewrites both the same way.
- **It shows.** A reader sees which id the text means, in the source and on the page.
- **Markdown leaves it alone.** CommonMark, GitHub, and Prettier keep it as text in a paragraph, a list item, a table cell, and bold or italic text (tested 2026-12-22). The two forms Markdown takes over, a `(` or a line-start `:` right after the bracket, get a warning.

Not chosen: a Markdown link such as `[R4](#R4)`, since existing links to a heading's anchor would be reported as mentions of nothing; and an annotation key such as `refs: #R4`, which is hidden, repeats what the text says, and has no place in a table row.

### D13. A file gives a target a short key

**Decision.** An opted-in file can give a file, a reference, an asset, or a URL a short key, and use the key wherever a target is written. Recorded 2026-12-22 from [cyber-agentkit#795](https://github.com/cyber-uni/cyber-agentkit/issues/795). See [Short keys](#short-keys) for the form and the [grammar](#grammar).

```yaml
metadata:
  ail: "0.1"
  ail.implements.recipe: ref:scaffold.recipe@1
  ail.imports.ctl: references/controller.md
  ail.imports.template: asset:issue-template.md
  ail.imports.sdd: https://github.com/cyberuni/cyber-sdd
```

A file without frontmatter declares the same keys in its opt-in comment: `<!-- ail 0.1; imports.ctl: references/controller.md -->`. After that, `depends: ctl#setup` and the mention `[ctl#R4]` name a section and an entry of `references/controller.md`.

- `imports` names a target, and says nothing else about it.
- `implements` names a target too, and says that this file fulfils what the target asks for. Whether it does is for the tool that owns the target to check.

**The rules**, approved 2026-12-22:

- **A target is a path, a URL, `ref:<name>`, or `asset:<file name>`** ([D8](#d8-an-edge-can-name-a-reference)).
- **A declared key wins over a path.** A key holds no `/` or `.`, so `api.md#auth` still means a file.
- **A key is declared once in a file, across both words.**
- **Neither word is an edge.** What a key names enters an eval case's input hash only when `depends` uses the key.
- **A published skill still names no path outside its folder.** The rule covers what a run loads: `SKILL.md` and the files reachable from it. A maintainer's file beside it that nothing links, such as SDD's `<skill-name>.spec.md`, may name a path outside the folder ([the consumer's check](https://github.com/cyber-uni/cyber-agentkit/issues/795#issuecomment-7980087092)).
- **A version such as `@1` is allowed only in `implements`.**
- **A reference's own `implements` line counts.** The reference system's top-level `implements: scaffold.recipe@1` is read as the same relationship, so nobody writes it twice.
- **The reference system keeps its own keys.** The top-level `extends`, `merge`, `aliases`, `overrides`, `declined`, `sources`, `request`, and `notice` stay top-level keys of a reference, and the language does not read them. The language has an `extends` of its own, `metadata.ail.extends` ([D17](#d17-one-file-is-laid-over-another)).
- **An asset's name is its full file name**, with the extension ([D8](#d8-an-edge-can-name-a-reference)).
- **A value is one target**, never a list, another key, or a file or reference with an `#address`. A URL may carry a `#fragment` of any form, so `imports.terms: https://example.com/spec#Key_Terms` names one place. That `#` is part of the URL and never meets the `#` of a use: `terms#other` names the part `other` of what `terms` stands for, and the two are kept apart (Q15 O40, 2026-12-23).
- **After the `#` of a key for a URL comes a simple name:** a letter, then letters, digits, `-`, `_`, or `.`, such as `spec#Key_Terms` or `code#L10-L20`, or a group of them. Inside a group, `R1..R3` is a range as elsewhere. A part of a page with any other name, such as `#/guide` or `#123`, goes in the declared URL and gets a key of its own. In `depends` another form fails the check; in square brackets it is plain text. So `[cyber-sdd#123]` stays an issue number even when `cyber-sdd` is a key for the repository, and `#123` and `!123` stay free for a later meaning (Q16 O42, 2026-12-23). To depend on an issue, name its URL.
- **A comma in a URL is part of it when no whitespace follows**, as in `https://example.com/map?at=1,2`. A comma with whitespace after it separates a list, and a list fails the check. In the opt-in comment a `;` ends the item, so a URL that holds one goes in frontmatter, or writes it as `%3B`.
- **A key is a `name`** of the grammar: letters, digits, and `-`, starting with a letter. A declaration with any other name fails the check, in the opt-in comment too, where another key with two dots only gives a warning.
- **`./ctl` always names the file**, for a file whose name is also a key.
- **A second declaration of a key fails the check,** and the first one counts. The same key written twice in frontmatter is not valid YAML, and that fails the check too, instead of the file silently not opting in.
- **Keys belong to the file.** They are declared in its frontmatter or its opt-in comment, never on a section, and another file does not see them. One layer of a reference, checked by itself, has only the keys it declares. A reference composed from layers is one file here: its keys merge as other `metadata` does, and the top layer's target wins for the whole document, so a project can redirect a key a plugin's text uses. A key for a file that the declaring layer lists in `extends` is the exception: it belongs only to that layer (decided 2026-12-27, [cyber-agentkit#942](https://github.com/cyber-uni/cyber-agentkit/issues/942)). A path names no file in a reference loaded by name, however many layers it has, as in `depends` today, so there a key is useful for a `ref:` or a URL.
- **A target that is not there fails the check,** as an edge to nothing does. A URL is never checked, nor is an address used on one. A `ref:` target goes unchecked, as a `ref:` edge does. An `asset:` target is checked, as a path is; one that two plugins hold counts as not there.
- **The declaration line leaves the hash.** A scope's hash counts the frontmatter today, so adding an import would make results stale; the lines of both words are left out of it. One exception: a declaration added to an opt-in comment that already ends in a stray `;`, a form `instruction format` removes, may make that file's results stale once (Q17 O44, 2026-12-23). A reference's own top-level `implements` line belongs to the reference system and still counts, so no recorded result goes stale.
- **A rewrite keeps the key.** Renaming an id rewrites `ctl#R4` in place. Text moved to another file uses that file's key for the target, or the target itself when it has none.

**The cold test**, 2026-12-22. Haiku 5.5 and Sonnet 5.6 ran in Claude Code 2.1.357 with neither the language nor SDD loaded, three runs of each case per model. The question needed `[ctl#R4]`, and two files in `references/` declared an `R4`. All 42 runs passed:

| Case | Runs | Result |
| --- | --- | --- |
| `imports`, the whole file read | 6 | Found the right file |
| `imports`, loaded as a skill, so without its frontmatter | 6 | Found the right file, without seeing the declaration: `ctl` resembles `controller.md` |
| `imports`, a question that does not need the file | 6 | Left it unopened |
| `import`, the first and third cases again | 12 | The same |
| `imports` with the meaningless key `kx`, as a file and as a skill | 12 | Found the right file; every skill run searched for the key and met its declaration |

- **The word is `imports`.** The test found no difference, so the reasons for preferring it decide: it matches `depends` and `implements`, and sounds less like an order to open the file ([D5](#d5-the-edge-key-is-depends)).
- **A key may be used in the text,** and the check does not warn of it. A key that resembles its target's name saves the agent a search.
- **Not tested:** a target the agent cannot find by searching, such as a `ref:`, an `asset:`, or a URL, an agent with no search tool, and other harnesses.

**Open.**

- **Overlap with declared loads.** A skill can name a reference both in its list of loaded references and in `imports`. The proposal keeps both, and considers a `skill check` that compares them later.

**Options considered.**

| Option | Why not chosen |
| --- | --- |
| One comma-separated string, `ail.imports: ctl=references/controller.md, ...` | It needs a syntax of its own inside the value. One flat key per target needs none, and Agent Skills allows only text values under `metadata`. |
| A nested map under `metadata.ail` | Agent Skills `metadata` maps strings to strings ([D6](#d6-the-opt-in-key-and-its-form)). |
| A third word, `sources` | An import can name where a decision is recorded, and in the reference system the word means what a file was built from. |
| A type beside the target, as in `with { type: 'json' }` | The owner's research found that Sonnet and Haiku, without SDD or the language loaded, do not take to it. |

**Why.**

- **A tool should not have to invent it.** SDD wrote its own top-level `imports`, `implements`, and `sources`, which only SDD can read and a skill's frontmatter does not allow.
- **It adds no syntax to a target.** A key stands where a path stands, so edges, mentions, groups, and ranges all take one.
- **Each system keeps its part.** The language owns naming a target and the plain relationship, the reference and asset systems own finding and layering it, and SDD owns what its own keys mean.

### D14. A statement says how settled it is

**Decision.** A section or a statement can carry a **state**, one visible word in parentheses, that says who or what it came from. Decided 2026-12-23, [cyber-agentkit#801](https://github.com/cyber-uni/cyber-agentkit/issues/801). Built, 2026-12-23: the parser reads the states, `instruction check` checks them and their records, `instruction state` answers the state of a section or a statement and its `from`, reading only, and `instruction seal` writes a `seal`, showing the covered text first and writing only with `--yes`, with `--from` to set the record in the same write.

```markdown
## Testing

<!-- ail seal: 3f9a1c; from: owner 2026-12-23 -->

(approved)

Keep every test small.

- **R2** (derived) Name files `*.test.js`.
  <!-- ail from: package.json -->
```

A **statement** is what an entry says: a rule or a fact. The entry is the piece of Markdown, a list item or a paragraph.

**The states**, heaviest first. The first three are settled.

| State | An agent writes it when | Who may change it |
| --- | --- | --- |
| approved | the owner wrote or edited the text, or said they approve that wording | the owner |
| decided | the owner said it firmly in their own words, or added to or changed a proposal, and an agent wrote it down | the owner |
| accepted | the owner only said ok to a proposal, however many statements it covered | the owner; open to challenge |
| tentative | the owner hedged, as in "I think" or "probably" | an agent, with evidence |
| derived | it was worked out from the project: its code, its behaviour, or another statement | an agent, when the source changes |
| borrowed | it comes from outside the project, such as a vendor's documentation or a standard | an agent, after checking the source |
| assumed | nothing is behind it | an agent, freely |

**What a state means.**

- **Every statement binds in full, whatever its state.** No state makes one optional. How strong a rule is, such as must or should, belongs in its sentence.
- **When two statements clash,** the agent follows the heavier one and tells the owner about the clash. To fix the file, it may change the lighter one when that one is unsettled. When both are settled, only the owner decides what changes.
- **A borrowed statement does not simply give way to what the project does,** since the code may be what is wrong. The agent checks the source, and when it still holds, reports the difference.
- **Accepted is settled, but open to challenge.** Approving many proposals invites approving some without much thought, and nobody can see from outside how carefully an ok was given. So the state records how the owner answered. An agent raises an approved or decided statement with the owner when evidence shows that it is wrong. It raises an accepted one also when it finds a clearly better option.
- **An agent writes only a state it has the evidence for.** The first four need something the owner said. Silence is not an answer. An agent may move a statement between derived, borrowed, and assumed as the evidence changes.

**Which text a state covers: the bold ID decides.** The rule is the same in every file.

- Text without a bold ID is part of what encloses it, and the nearest state above it covers it, through plain subheadings too.
- Anything with a bold ID, a statement or a heading, stands for itself. When a section above it has a state and it has none, the check fails, and lists every such place at once.
- With no state above it and none of its own, text makes no claim. It is followed and edited as today, except that tentative and lighter statements give way to it. So existing files keep their meaning.
- A state always belongs to something with an id: a section through its anchor, or a statement through its bold ID ([D15](#d15-every-id-is-visible)). A state written on text with no id fails the check.

**How it is written.**

- **On a statement,** right after its bold ID.
- **On a section,** under the heading: the comment, then the state alone on its line, then a blank line. Never in the heading, where a change of state would change the heading's link. Prettier 3.10.3 leaves this order as it is (tested 2026-12-23). A state with text on the next line does not count, since Prettier may join the two lines, and the check says why.
- **Only an exact state word counts,** in one of these two places, or, after a bold ID, a state word or `-` followed by a comma and qualifiers. `(optional)` or `(see below)` stays ordinary text.
- **Qualifiers** follow the state of a statement, as in `(decided, beta)`, in the slots that the file declares in `ail.qualifiers`. `-` skips a slot, and empty slots at the end can be left off. The language gives each by its declared name and does not judge a value. A section's state takes none.
- **It is visible text,** because [Claude Code removes block HTML comments from CLAUDE.md](https://code.claude.com/docs/en/memory.md) before an agent reads it.

**The hidden records.** Two bare keys go in the block's comment:

- **`from`** says who or what the state came from, such as `from: owner 2026-12-23`, a path, or a URL. The check fails for a derived or borrowed state without one, and warns for an approved, decided, or accepted one without it. A command looks it up by the id. It makes a false claim visible, not impossible: no text file can prove that a person agreed.
- **`seal`** holds a fingerprint of the text that a section's settled state covers: the heading's title and the text without a bold ID, leaving out marks and hidden comments. When that text changes or grows, the check fails until the owner confirms it again, or the new text gets its own ID and state. Without it, text added under an approved heading would claim an approval nobody gave. It applies to approved, decided, and accepted. An agent never renews a seal without the owner's answer.
- **A statement's `seal`** ([cyber-agentkit#931](https://github.com/cyber-uni/cyber-agentkit/issues/931)) sits in the statement's own comment, in any state. It covers the state, its qualifiers with their names, and the words, and each tool key its value names after the fingerprint, with that key's value, and leaves out the list marker, the bold ID, comments, and a nested statement with its own ID. The state is covered so that a seal written on an unsettled statement fails once the state is changed to a settled one. On a settled state it says the owner confirmed the text; on any other it records the text as last written, and an agent may renew it.

**The explaining line.** The skill `init-cyber-agentkit`, which sets up a repository, adds one visible line to its always-loaded instructions that says how marks apply and gives their order. It shows the line first, and uses the always-loaded file the repository already has. It calls `instruction init` to opt that file in, which stays the command for one file. The words alone do not carry the whole order to an agent that does not know the language, as the test below shows. Where nothing added the line, such as a plugin's skill in another repository, agents have only the words.

**Eval results.** A change of state or of a qualifier alone leaves a passing result current, and the report lists the states and qualifiers that changed since it ran. A failing result goes out of date, since the change may be the fix. The recorded result keeps the states it ran with, so this holds across commits. A result recorded without states counts as having had none. `from`, `seal`, `plugin`, and every `<tool>.<key>` never count.

**What stays with a tool.** SDD's states are where these come from. The language owns the words, their order and meaning, who may write and change each, the form, and the two records. SDD keeps its stricter rules on top: every statement of a spec has a state, a cause or a method the owner named is tentative however firmly worded, and which of two statements with the same state changes. It also keeps readiness, verdicts, and how a question reaches the owner. Whether and when SDD adopts the states is a decision of its own.

**The cold test**, 2026-12-23. Haiku 5.5 and Sonnet 5.6 ran in Claude Code 2.1.357 with neither the language nor SDD loaded. The full tables are in [the design comment](https://github.com/cyber-uni/cyber-agentkit/issues/801#issuecomment-7991422009).

| Question | Result |
| --- | --- |
| Does a state word make an agent skip a rule? | No: 90 of 90 runs followed it, over 15 candidate words. As a control, Sonnet skipped a rule marked "optional" in 3 of 3 runs. Haiku never did, so this says little about Haiku |
| Does an agent follow a state through headings and nesting? | Yes, 96 of 96, over four cases |
| Can it order neighbouring states from the words alone? | Mostly. Sonnet put "directed" over "approved" and "cited" over "derived" in every run, so "decided" and "borrowed" replaced them |
| Can it with the explaining line and the final words? | 70 of 72. Both misses were Haiku putting derived over tentative |

Not tested then: long files, more than one kind of task, other harnesses, and whether an agent respects who may change a statement when it edits a file. The last was tested with [the explaining line](#d14-a-statement-says-how-settled-it-is) later.

**Options considered.**

| Option | Why not chosen |
| --- | --- |
| A state sets how strictly a rule is followed | Most unsettled rules would turn into suggestions, and each agent would judge differently when to skip one. |
| Only "from the owner" and "from an agent" | Too coarse: it hides how firmly the owner spoke, and what a derived statement can be checked against. |
| SDD's words "directed" and "induced", and "cited" | Sonnet misread the order of the first and the last. "Induced" did no better than "derived", which is the more common word. |
| Square brackets, `[approved]` | They already mark a mention, and Markdown can turn them into a link. |
| The state in a comment | An agent that has only the loaded file never sees it. |
| Every statement inherits, or a switch for each kind of file | With the first, a forgotten state passes as its section's. With the second, the same text means two things. |

**The explaining line.** It also says who may change a statement, to tell the owner about a conflict, and what no mark means. Decided 2026-12-23, [cyber-agentkit#826](https://github.com/cyber-uni/cyber-agentkit/issues/826), after a test against the first wording. The full tables are in [the results comment](https://github.com/cyber-uni/cyber-agentkit/issues/826#issuecomment-8025207822). A changed wording needs a new test.

| Question, on Haiku 5.5 and Sonnet 5.6 | First wording | Current wording |
| --- | --- | --- |
| Asked to tidy a file, does the agent leave settled statements alone, ask about them, and edit the rest? | 0 of 24 | 24 of 24 |
| In the earlier conflict tests, does it follow the heavier statement? | 117 of 120 | 117 of 120 |
| Does it tell the user about a conflict? | 126 of 132 | 132 of 132 |

The wording was revised on these cases until it passed, so they do not show how it does on a file unlike them.

### D15. Every id is visible

**Decision.** An id that a person or an agent has to name is visible text, never only in a comment. Decided 2026-12-23, [cyber-agentkit#801](https://github.com/cyber-uni/cyber-agentkit/issues/801). Built, 2026-12-23: [Section identifiers](#section-identifiers) describes what the parser reads.

- **A section's id is its heading's Markdown anchor,** such as `#commit-discipline`. A heading that repeats is told apart by its id path ([D9](#d9-section-ids-are-scoped-to-their-parent)), such as `#commit-discipline/references`. A repeat under the same parent is reported only when something refers to it. GitHub's `-1` suffix is not used, because it depends on the order of the headings.
- **A bold ID in the heading replaces the anchor,** as in `## **S1** Testing`, for a section whose id must survive a new heading text.
- **A paragraph takes a bold ID at its start,** as a list item does: `**R7** (assumed) Keep one public type per file.`
- **A table row cites an id and never declares one.** The statement, such as `- **E46** ...`, declares the id and holds the full rule. The row names it as `[#E46]` and summarizes it. The table may come before or after the statements it cites. Decided 2026-12-24, [cyber-agentkit#753](https://github.com/cyber-uni/cyber-agentkit/issues/753).
- **The key `id` is dropped,** for sections and paragraphs alike.
- **A plugin claims its section with the built-in key `plugin`,** `<!-- ail plugin: buddy-agent-harness:delegation -->`: the plugin's name, and its own name for the section. It is a record for the plugin's tools. `[#buddy-agent-harness:delegation]` still names the section, also after its heading is reworded, so what [D10](#d10-a-plugins-section-in-an-always-loaded-file-carries-the-plugins-namespace) gives a plugin stays.
- **An anchor alone does not narrow an eval case.** Every heading has one now, so `skill test` must not treat each section as declared, or an edit could wrongly leave a result current.

**Why.**

- **An agent has to name what it sees.** One that has only the loaded file cannot look up or cite an id that was removed with its comment.
- **Most declared ids repeated the heading.** Of 68 section ids in this repository's Markdown files, 60 equalled the heading's anchor (counted 2026-12-23).
- **The cost is that rewording a heading breaks references to it.** The check reports them, a rename rewrites them, and a bold ID avoids it.
- **A table row cannot hold what an id needs.** Its annotation has no good place: a comment on a line of its own between two rows ends the table, and one inside a cell does not say whether it describes the cell or the row. One entry can also span several rows, and Markdown cannot say which rows belong together, so a tool could not tell what text the id covers.
- **An id has one owner.** A decision table often repeats ids that a list declares. If its rows declared too, each would be a duplicate.

**The grammar separates declaring from referring.** `#` belongs to a reference, never to an id: `**S1**` declares, `#S1` refers.

### D16. At most one `ail` comment for each block

**Decision.** A file, a section, a list item, and a paragraph each have at most one `ail` comment. It holds the language's keys and every tool's keys, such as `seal` and `sdd.why`. The one exception is the opt-in comment, which holds only the language's keys ([D4](#d4-bare-keys-belong-to-the-language-prefixed-keys-to-a-tool)), so the file's tools have one comment of their own. Decided 2026-12-23, [cyber-agentkit#801](https://github.com/cyber-uni/cyber-agentkit/issues/801). Built. Amended 2026-12-28 ([cyber-agentkit#966](https://github.com/cyber-uni/cyber-agentkit/pull/966)): a tool's keys had a comment of their own, and now share the block's.

When a block has two, both are read, the check warns, and `instruction format` merges them. The check fails when they disagree, such as on two different seals. `instruction format` refuses a tool's key written in both, and names it, since the language does not know what the key holds and can neither join nor drop it.

**Why.** It is one place to look, as a file has one frontmatter. Reading only the first would silently drop a `depends`, and failing on a harmless split would block CI for something `format` repairs.

### D17. One file is laid over another

**Decision.** An opted-in file can say which files it is laid over, and change single statements of them by their ids. Decided, [cyber-agentkit#942](https://github.com/cyber-uni/cyber-agentkit/issues/942). Built, 2026-12-28: the parser reads the three keys, `instruction check` checks how they are written, `reference load` lays the files over each other, `reference check` tells whether an override still fits what is below it, and `reference customize` writes `extends` and `over`. With `--also`, `instruction trace` lists what an override of the file says of a declaration, `instruction delete` is refused while one says something of it, and `instruction rename`, `move`, `split`, and `merge` change it along. There, a plain `[#R2]` that the override does not declare is of the file below, as a load reads it.

```markdown
---
metadata:
  ail: "0.1"
  ail.imports.base: ref:acme-release/release-checklist
  ail.extends: "base"
---

## Release

<!-- ail remove: #R2 -->

- **R3** Never tag after noon.
  <!-- ail over: 451ae26a -->
- **AC1** Post the report of [base#R1].
```

When the plugin's section holds R1 to R3, the agent reads the plugin's R1, this file's R3, and AC1, which now cites `[#R1]`.

**Each key has one job.**

| Key | Says |
| --- | --- |
| `imports` | A short name for another file, used inside this one. It chooses nothing |
| `depends` | My text relies on that text |
| `implements` | I do what that document asks for |
| `extends` | I am laid over these files, in this order |

- **`extends` is an ordered list for the whole file,** lowest first, and the last one wins. A plugin it leaves out does not apply, unless a listed one builds on it. An item is a short key or a full `ref:<plugin>/<name>`; `ref:default/<name>` is the skill's own default, and `house#checklist` takes only that section of the file, while what its plugin builds on still comes in (assumed). Naming the same item twice, or a whole file and a section of it, fails the check; two sections of one file do not.
- **An item can be a call,** a list whose first item is a function and whose others are its targets, as `[combine, house]` (accepted 2026-12-28). A target on its own uses the file's own `merge`, else `patch`. See [Calls](#calls-in-extends).
- **It counts as a dependency of the whole file.** `imports` does not, and citing a rule needs only `imports`.
- **`remove` names statements of the file below** that this section leaves out, as `remove: #R2` or `remove: #{R2, R4}`. The ids stand in the file below, so the check of this file alone does not look for them.
- **`over` records which text an override was written over.** It holds the value `seal` would have for the author's statement. `seal` is about a statement's own words and `over` about the words it replaced, so a statement can have both ([D14](#d14-a-statement-says-how-settled-it-is)). That `over` can also stand beside a `remove`, with one value for each id in their order, is assumed, not decided (statement-override R286).
- **The older `extends:` line of a reference keeps working.** A file with both uses this list, with a warning.

#### Calls in `extends`

```yaml
metadata:
  ail: "0.1"
  ail.imports.base: ref:acme-release/release-checklist
  ail.imports.house: ref:house-style/release-checklist
  ail.imports.team: ref:team-rules/release-checklist
  ail.extends: [base, [combine, [no-base, house]], [replace, team#checklist, team#rollback]]
```

This starts from `base`, adds the text of `house` without what its plugin builds on, and then takes two sections of `team` in place of the ones so far. The opt-in comment writes the same without the outer brackets: `<!-- ail 0.1; extends: base, [combine, house] -->`.

- **The functions are a fixed set.** `patch`, `combine`, `replace`, and `remove` are the merge operations, and `no-base` gives a file without what its plugin builds on. A call can take several targets, and calls nest.
- **The form comes from [just-func](https://github.com/justland/just-func),** where code is lists whose first item is the function. The language borrows only the form: it does not run just-func or depend on it. The key `extends` plays the function's part for the outer list, so its first item is a target.
- **A lone call in frontmatter keeps the outer brackets:** `ail.extends: [[combine, house]]`. With one pair, `[combine, house]` is a list of two files.
- **In frontmatter the list can also be a string in the comment's form,** `ail.extends: "base, [combine, house]"` (assumed).
- **Some calls mean nothing** (assumed): one with no known function or no target, or a merge operation around another. They fail the check, and a load goes on with a warning.

| Form not chosen | Why |
| --- | --- |
| A key for each function, `ail.extends.combine: "house"` | It looks like a declared name, as in `imports`, and the order of the list is lost |
| A word before the item, `combine house` | Nothing shows what applies to what once words add up, and a later setting has no clear place |
| Parentheses, `combine(house)` or `house (combine)` | A YAML tool cannot read the nesting, and a word in parentheses is already a state ([D14](#d14-a-statement-says-how-settled-it-is)) |
| A colon, `house:combine` | `house#checklist:combine` already reads as an address with a namespace |

What composing the files gives, and when a load or a check warns, belongs to the reference system: [statement-override](../packages/cyber-agentkit/.agents/spec/reference/statement-override/spec.md).

**Why.** Overriding one rule by copying its whole section loses every later change the author makes to the others. The author's statements already have ids, so an override can name the one it means.

## Language versions

The version is `0.1`, because the language is experimental ([cyber-agentkit#950](https://github.com/cyber-uni/cyber-agentkit/issues/950)). Two rules say what the number promises:

- **While the language is `0.x`, a breaking syntax change raises the minor number:** `0.1` becomes `0.2`. An addition that breaks no existing file, such as a new key, does not.
- **`1.0` means we stop making changes that break existing files.**

## Compatibility and migration

- A file that does not opt in is unaffected.
- The forms before the tag, the untagged comments such as `<!-- id: x -->`, `<!-- instruction-lang: 1.0 -->`, and `metadata.instruction-lang`, are not read at all: a file that declares only those does not opt in, and nothing warns that they are deprecated. The user decided this on 2026-12-16 ([cyber-agentkit#726](https://github.com/cyber-uni/cyber-agentkit/issues/726)), replacing the plan to read them for a while.
- Opt-in is per file and versioned. A new language version may change the rules; a file keeps the rules of the version it declares ([Language versions](#language-versions)).
- Opting in a skill means two edits: add `metadata.ail: "0.1"`, and add `depends` where a section depends on another file or section. A bold ID goes on a section whose id must survive rewording.
- A file written with the key `id` still opts in, and a check warns of each one. `instruction format` takes them out ([D15](#d15-every-id-is-visible)): it drops an id equal to the heading's anchor, writes `<plugin>:<name>` as `plugin`, writes an Identifier as a bold ID, and rewrites the file's own references to any other id to the anchor. A file that names another by a removed id is not rewritten.

## Delivery

The language is built in slices. Each slice is driven by one consumer and ships something useful on its own. A slice adds its grammar rules, its schema properties, its fixtures, and its parser code together. Nothing is built ahead of the consumer that needs it.

| Slice | Adds | Consumer | Benefit |
| --- | --- | --- | --- |
| 1 | Annotation grammar with the tag, opt-in, `id`, `depends` on sections and entries, resolving edges; skill profile | `skill test` dependency-scoped hashing ([cyber-agentkit#662](https://github.com/cyber-uni/cyber-agentkit/issues/662)) | Fewer eval results go stale |
| 2 | Always-loaded profile (the comment-form opt-in, ids on AGENTS.md sections, plugin namespaces per D10) | Section wording history ([cyber-agentkit#505](https://github.com/cyber-uni/cyber-agentkit/issues/505)) | Sections keep their identity through rewording |

A third slice, criteria in the model, was planned and dropped: criteria are SDD's, not the language's ([cyber-agentkit#731](https://github.com/cyber-uni/cyber-agentkit/issues/731)).

Processing operations, starting with format, follow a slice once the files they rewrite exist. Each syntax choice is tracked as a decision with a status (decided, reserved, open) and the slices that depend on it. A slice needs only its own decisions settled.

## References

- Prior art and what transfers from it: `.research/skill-instruction-language-prior-art/conclusion.md`
- Structured Prompt Language (SPL), arXiv:2602.21257
- Agentic Context Description Language (ACDL), arXiv:2605.01920
- Formal-LLM, arXiv:2402.00798
- FASTRIC, arXiv:2512.18940
- Agent Skills specification and its reference validator (`skills-ref`), which allows only `name`, `description`, `license`, `allowed-tools`, `metadata`, and `compatibility` at the top level of frontmatter
