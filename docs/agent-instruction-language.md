# Agent Instruction Language (opt-in dialect)

## Goal

Give tools a precise, machine-readable view of the structure of an agent instruction file: its sections, what each section depends on, and the criteria it is judged by. Two payoffs drive the design:

- Fewer eval results go stale because of unrelated edits. A case is re-run only when something it depends on changes.
- Checks can validate structure (ids, edges, required sections) instead of guessing from heading text.

The language is an **optional overlay** on Markdown. A file that does not opt in is ordinary Markdown and works exactly as it does today.

## Scope

The language has two layers:

- **Core.** It does not depend on the kind of file. It defines how a file opts in, declared identifiers for sections and criteria, dependency edges, and the intermediate model. Nothing in the core knows what a skill is.
- **Profiles.** There is one profile per kind of instruction file. A profile says where the opt-in goes, which sections are required, and which checks apply.

| Profile | File | Status |
| --- | --- | --- |
| Skill | `SKILL.md` and the files under its folder | Specified below; first to ship |
| Always-loaded instructions | `AGENTS.md`, `CLAUDE.md`, a section of a global instruction file | Planned, for `instruction compare` and section wording history |
| Subagent definition | An agent definition Markdown file | Planned, when something tests agent definitions |
| Command, reference | Slash-command files, reference documents | Not planned |

A planned profile is added when a tool needs it, not before. The reason for the change, fewer stale evals, has so far been argued only for skills.

## Design principles

- **Keep the host format.** A file stays valid under the specification of its kind: the Agent Skills specification for a skill, the harness's documented format for an agent definition. Opting in adds syntax, never removes compatibility.
- **One definition.** The JSON Schema of the intermediate model, the parser, and the examples in this document are one definition and change together. A construct that the parser does not read is not part of the language.
- **Declared identifiers.** A section id and a criterion id are names declared in the file. Heading text is how a section is rendered, not its identity, so it can be reworded without breaking an edge.
- **Dependencies are resolved identifier uses.** An edge names a declared section, a criterion, or a file. The parser resolves it, and a check reports an edge that resolves to nothing.
- **Check structure, not prose.** Checks cover parsing, duplicate ids, unresolved names, and required sections. Paragraph wording stays unchecked.
- **Explicit opt-in.** Only a file that declares a language version is in the dialect. No heuristic counts a file as opted in, so the checks and the hashes always know which rules apply.
- **Small and open, unsound by design.** As with TypeScript, the language does not try to be sound. Its main reader is an agent, and an agent copes with what the parser lets through. The parser is lenient, and the checks report problems instead of rejecting the file. What the language guards is room to grow: no syntax choice may block a later one. See [Grammar](#grammar) and decisions D2 to D4.
- **Built one consumer at a time.** A construct enters the language when a tool needs it, together with its grammar rule, its schema property, and its fixtures. See [Delivery](#delivery).

## Core

### Grammar

The grammar covers only what the language adds to Markdown. Headings, lists, and frontmatter keep their meaning from CommonMark and YAML, and the parser takes them from a Markdown parser.

Everything the language adds is written in a single form: an **annotation**, which is an HTML comment holding `key: value` entries. A criterion marker is the only other construct.

```ebnf
annotation = "<!--" , ws , entry , { ws , ";" , ws , entry } , ws , "-->" ;
entry      = key , ws , ":" , ws , value ;
key        = name , { "." , name } ;
value      = item , { ws , "," , ws , item } ;
item       = ? one or more characters other than "," ";" or "-->", trimmed ? ;
name       = letter , { letter | digit | "-" } ;

target     = path | "#" , name | path , "#" , name | reference ;   (* an item of "depends" *)
reference  = "ref:" , ? a reference name ? , [ "#" , name ] ;
path       = ? an item with no "#", relative to the file ? ;

criterion  = "- **" , name , ".**" , ws , ? rest of the list item ? ;

ws         = ? zero or more spaces, tabs, or line breaks ? ;
```

Where an annotation sits decides what it describes:

| Placement | Describes | Keys today |
| --- | --- | --- |
| Before the first heading, in a file without frontmatter | The file | `instruction-lang`, `depends` |
| On the line right after a heading ([D1](#d1-section-ids-live-in-a-comment-after-the-heading)) | That section | `id`, `depends` |

A file with frontmatter puts its file-level keys under `metadata` instead (see [Opt-in](#opt-in)).

**Open keys.** The grammar is closed, and the set of keys is open. A new feature adds a key and a placement rule, never new syntax ([D2](#d2-one-annotation-form-open-keys)). The parser keeps an entry with an unknown key in the model, and a check warns about it but does not fail ([D3](#d3-lenient-parsing)). A tool that knows only the core can read any profile's file, because a profile only adds keys and placement rules.

**Reserved.** These are kept free for later and defined only when something needs them ([D4](#d4-reserved-syntax)):

- quoting an item, for a path that contains `,` or `;`;
- dotted keys (`<profile>.<key>`) for a profile's own keys, and `x-` keys for tools outside this project.

**Leniency.** A comment after a heading that does not parse as an annotation is an ordinary comment, and the parser skips it. A check warns only when the comment uses a known key, since that looks like a mistake.

### Opt-in

A file opts in by declaring `instruction-lang` with a version (currently `"1.0"`). The profile decides where the declaration goes:

- **A file with frontmatter** declares it under `metadata`. Hosts such as the Agent Skills specification reject unknown top-level frontmatter keys but allow anything under `metadata`:

  ```yaml
  ---
  name: example-skill
  description: ...
  metadata:
    instruction-lang: "1.0"
  ---
  ```

- **A file without frontmatter**, such as `AGENTS.md`, declares it in an HTML comment before its first heading:

  ```markdown
  <!-- instruction-lang: 1.0 -->
  # AGENTS.md
  ```

A file without frontmatter keeps that form. Opting in does not add frontmatter to it ([D6](#d6-the-opt-in-key-and-its-form)).

### Section identifiers

A section that other parts of the file or eval cases refer to declares an id in an HTML comment on the line after its heading. The id is unique within the file:

```markdown
## Implementation notes
<!-- id: impl-notes -->
```

The comment goes on the line right after the heading, never on the heading line itself. [D1](#d1-section-ids-live-in-a-comment-after-the-heading) records why.

A section with no declared id can't be the target of an edge. Its content belongs to the nearest enclosing section that has an id, or to the file root if none does.

An edge to a section reaches its whole subtree: its own text and every subsection under it, including subsections that declare ids of their own ([D7](#d7-an-edge-reaches-the-whole-subtree)).

### Dependency edges

A section declares what it depends on in the same comment, or in another comment right after its heading:

```markdown
## Implementation notes
<!-- id: impl-notes; depends: references/api.md, #setup, src/client.ts -->
```

An edge targets one of:

- a file, as a path relative to the file;
- a section in the same file, as `#<id>`;
- a section in another opted-in file, as `<path>#<id>`;
- a reference loaded by name, as `ref:<name>`, or a section of it, as `ref:<name>#<id>`. It resolves to the content a run resolves for that name, from whichever tier holds it ([D8](#d8-an-edge-can-name-a-reference)).

A file may also list edges that apply to the whole file. Where they go is set by the profile, in frontmatter `metadata.depends` or in the opt-in comment.

### Criteria

A criterion is a list item that starts with a declared id in bold:

```markdown
- **C1.** The response restates the scope and asks for confirmation.
- **C2.** `topic.md` contains a `Status: assumed` marker when running headless.
```

Criterion ids are unique within the file. An eval case may name the criteria it grades, and those criteria's sections become its dependencies.

### Intermediate model

The parser produces one model per file, validated by a published JSON Schema:

- the language version and the profile;
- the sections, with id, heading text, level, and source range;
- the edges, each with its source (file, section, or criterion) and its resolved target;
- the criteria, with id and owning section;
- the entries with keys it does not know, with where they sit, so later tools and checks can read them.

The model can be dumped, so a person or an agent can see exactly what a section or an eval case depends on.

## Skill profile

### Opt-in

Use `metadata.instruction-lang` in `SKILL.md` frontmatter. File-wide edges go in `metadata.depends`. A file under `references/` that a skill loads may opt in with the comment form.

### Sections

The profile recognizes these section ids:

| Id | Holds | Required |
| --- | --- | --- |
| `intent` | What the skill is for | No |
| `commands` | The command router of a skill with several commands | When the skill routes to command files |
| `done-when` | The skill's criteria | When the skill has an eval suite |

The heading text of these sections is free.

### `skill check`

When a skill opts in, structural failures get check ids of their own:

- the file fails to parse, or its model fails the schema;
- a section or criterion id is used twice;
- an edge resolves to nothing;
- a required section is missing.

The checks also warn on coupling, for example a Markdown link from a section to a file that the section's `depends` does not list.

A skill that does not opt in keeps today's checks. It may also get a warning that suggests opting in.

### `skill test`

When a skill opts in, an eval case's input hash covers only what the case depends on: its scope's sections and criteria, and everything they reach through edges. Editing a section outside that set leaves the case fresh. The report marks such a case "fresh by section", so it can be told apart from one that is fresh because the whole file is unchanged.

- A command file's scope counts that whole file, plus the parts of `SKILL.md` every run loads (the front matter and the text before the first `##`) and what the file's edges reach.
- The root scope counts the front matter, the text before the first `##`, the text no section with an id owns, and what `metadata.depends` and the edges in that text reach. A section with an id that nothing reaches is outside the root scope.
- A reached Markdown file that opts in, whether linked by path or loaded by name, counts the way the root scope counts `SKILL.md`: its front matter, the text no section with an id owns, and what its own edges reach. A section of it counts only when an edge reaches it, such as `references/api.md#auth` or `ref:<name>#<id>`. Skills offload much of their instructions to references, so this matters as much there as in `SKILL.md`.
- A reached file that does not opt in counts whole, since it has no ids to narrow by.
- The `description` in a file's front matter counts only for triggering, in `SKILL.md` and in a reference alike.

A skill that does not opt in keeps today's hashing: heading-name matching, with the whole body included for the root scope.

## Other consumers

- **`instruction compare`** already addresses a wording as `<file>#<heading>`. With the always-loaded profile, it can address a declared id instead and reuse a measured result while that section and its edges are unchanged.
- **Section wording history** ([cyber-agentkit#505](https://github.com/cyber-uni/cyber-agentkit/issues/505)) offers a plugin's new wording of an AGENTS.md section to users who adopted an older one, and leaves alone users who wrote their own. Today each section is found and matched by its heading and its full text. A declared id gives a section an identity that survives rewording, so its history can be keyed by id and a present section can be judged against that history. Amending writes to a section by id, and a check can require a history entry whenever a section with an id changes its wording.
- **Subagent definitions** are read by `src/subagents`. A profile for them would put the opt-in under the harness's frontmatter rules, which differ from the Agent Skills ones.

## Processing instructions

People and agents both edit instruction files, so the language needs tools that rewrite a file, not only read it. Every rewrite goes through the model: parse the file, change the model, then render the file again. A rewrite never changes the wording inside a section, and the result must parse to the model that was intended.

The operations this needs:

- **Format:** render a file in canonical form: where the id and `depends` comments go, the form of criterion items, and whitespace. A check reports a file that is not in canonical form, so an agent's edit can be normalized before review.
- **Assign ids:** give an id to each section that an edge, an eval scope, or a history entry needs to name.
- **Rename an id:** change it and update every edge that targets it, in this file and in others.
- **Move, split, or merge sections:** restructure a file while keeping every edge valid. A split or merge says where each edge goes.
- **Opt in:** add the declaration to an existing file, suggest ids, and suggest `depends` from the links each section already has.

Which operations ship first, and the commands that run them, are still open.

## Design decisions

### D1. Section ids live in a comment after the heading

**Decision.** A section declares its id, and its `depends`, in an HTML comment on the line right after its heading. The language has no other form.

**Options considered.**

| Form | Example |
| --- | --- |
| Comment after the heading (chosen) | `## Implementation notes` then `<!-- id: impl-notes -->` |
| Heading attribute | `## Implementation notes {#impl-notes}` |
| Comment on the heading line | `## Implementation notes <!-- id: impl-notes -->` |
| Section list in frontmatter | `metadata.sections: [{ id: impl-notes, heading: ... }]` |

**Why.**

- **The id is for tools and editors, not for readers.** Agents and editors read the raw Markdown, where every form is visible. Only readers of the rendered page see a difference, and an id gives them nothing. So hiding the id when rendered is a plus, not a loss.
- **A heading attribute shows as literal text where skills are read.** GitHub, the `npx skills` listings, and default CommonMark render `{#impl-notes}` as part of the heading. Only Pandoc, MkDocs with `attr_list`, or remark with a plugin hide it.
- **A heading attribute changes the heading's anchor on GitHub.** Tested on GitHub on 2026-12-13: `## Implementation notes {#impl-notes}` gets the anchor `#implementation-notes-impl-notes`, so existing links to `#implementation-notes` break.
- **A comment on the heading line also changes the anchor.** GitHub hides the comment but keeps the space before it: `## Implementation notes <!-- id: impl-notes -->` gets the anchor `#implementation-notes-`. Without the space (`## Implementation notes<!-- id: impl-notes -->`), the anchor stays `#implementation-notes`. But a formatter or an editor adding that one space would silently break links, so the form is too fragile to allow.
- **A comment after the heading changes nothing that renders.** Tested on GitHub on 2026-12-13: the heading and its anchor are the same as without the comment.
- **The comment also carries `depends`.** A heading attribute would need a comment beside it anyway, or a long attribute such as `{#impl-notes depends="..."}` that also renders. That makes two syntaxes for one job.
- **A frontmatter list sits far from the section it names,** so a heading can be renamed or moved without the list noticing, and a file without frontmatter can't use it.

**What the visible form would have given.** A visible id warns an editor that something depends on the section. The parser covers this: a heading can be reworded freely because it is not the id, and `skill check` fails when an id that an edge or an eval scope uses disappears.

### D2. One annotation form, open keys

**Decision.** The language adds one syntactic form, the `key: value` annotation, and grows only by adding keys and placement rules. This keeps it open for extension but closed for modification. A profile adds keys and placement rules on top of the core and changes none of its rules. So any file that follows a profile is also a valid core file, and its model is a valid core model.

**Why.** The lesson from TypeScript is to avoid painting the syntax into a corner. A construct with syntax of its own, such as a heading attribute or a special list marker, fixes its shape before its uses are known. A new key costs only a name. The criterion marker is the one exception, because a criterion is a list item that readers see.

### D3. Lenient parsing

**Decision.** The parser accepts any well-formed annotation and records unknown keys in the model. It skips a comment that is not an annotation. Problems such as a duplicate id or an edge that resolves to nothing are check results, not parse failures. The JSON Schema leaves `additionalProperties` open wherever a key can be added.

**Why.** The main reader is an agent, and an agent still works when a file is slightly wrong. Rejecting a file would cost more than it protects. A stricter mode can come later as a check option without a change to the language.

### D4. Reserved syntax

**Decision.** Quoting items, dotted keys, and `x-` keys are reserved but not defined. Until a consumer needs one of them, the parser treats it as plain text, and a check warns that it is reserved.

**Why.** Reserving these now costs nothing. If they were defined later on top of files that already use the characters, existing files would change meaning.

### D5. The edge key is `depends`

**Decision.** An edge is declared with the key `depends`, both in an annotation and as `metadata.depends` in frontmatter.

**Why.**

- **The agent reads the key too.** `reads: references/api.md` reads like an instruction, and it could lead an agent to load the file at once, even when the skill loads it only on demand. `depends` states a relationship and asks for no action.
- **Not every edge is a read.** A section may describe a script, run it, or write to a file. Its eval goes stale when that file changes, even though the agent never reads it.
- **Broad first, narrow later.** Under D2, a later slice can add narrower keys such as `loads` or `runs`, each a kind of `depends`. Widening a narrow key would mean renaming a key that files already use.

### D6. The opt-in key and its form

**Decision.** The opt-in key is `instruction-lang`, and it never changes, even if the language is given another name later. A file without frontmatter opts in with the comment, and opting in never adds frontmatter to it.

**Why.**

- **An agent reads the key cold.** `instruction-lang: 1.0` explains itself to a model that has never seen the language. A bare `instruction: 1.0` at the top of AGENTS.md reads like an instruction, and a brand name would explain nothing.
- **Files carry the key forever.** A descriptive key leaves the language free to be named or renamed for documentation without migrating a file.
- **`metadata` is shared.** Other tools put keys there, so a generic key such as `instruction` could collide with them.
- **AGENTS.md has no frontmatter in its format.** Adding frontmatter would take the file outside its host format, and nobody has checked how each harness treats it. GitHub also renders frontmatter as a table, but hides a comment.
- **The comment form is needed anyway,** for a section of a global instruction file and for reference files. Allowing frontmatter as well would give one kind of file two ways to opt in.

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

| Decision | Status |
| --- | --- |
| D1 comment after the heading | Decided |
| D2 one annotation form, open keys | Decided |
| D3 lenient parsing | Decided |
| D4 quoting, dotted keys, `x-` keys | Reserved |
| D5 edge key `depends` | Decided |
| D6 opt-in key `instruction-lang`, comment form without frontmatter | Decided |
| D7 an edge reaches the whole subtree | Decided |
| D8 an edge can name a reference | Decided |
| Criterion id form (`C1` or any `name`) | Open until slice 3 |

## Compatibility and migration

- A file that does not opt in is unaffected.
- Opt-in is per file and versioned. A new language version may change the rules; a file keeps the rules of the version it declares.
- Opting in a skill means three edits: add `metadata.instruction-lang`, add ids to the sections that edges or eval scopes name, and add `depends` where a section depends on another file or section.

## Delivery

The language is built in slices. Each slice is driven by one consumer and ships something useful on its own. A slice adds its grammar rules, its schema properties, its fixtures, and its parser code together. Nothing is built ahead of the consumer that needs it.

| Slice | Adds | Consumer | Benefit |
| --- | --- | --- | --- |
| 1 | Annotation grammar, opt-in, `id`, `depends`, resolving edges; skill profile | `skill test` dependency-scoped hashing ([cyber-agentkit#662](https://github.com/cyber-uni/cyber-agentkit/issues/662)) | Fewer eval results go stale |
| 2 | Always-loaded profile (the comment-form opt-in, ids on AGENTS.md sections) | Section wording history ([cyber-agentkit#505](https://github.com/cyber-uni/cyber-agentkit/issues/505)) | Sections keep their identity through rewording |
| 3 | Criteria | Eval cases that name the criteria they grade | Hashes scoped to a criterion's section |

Processing operations, starting with format, follow a slice once the files they rewrite exist. Each syntax choice is tracked as a decision with a status (decided, reserved, open) and the slices that depend on it. A slice needs only its own decisions settled.

## References

- Prior art and what transfers from it: `.research/skill-instruction-language-prior-art/conclusion.md`
- Structured Prompt Language (SPL), arXiv:2602.21257
- Agentic Context Description Language (ACDL), arXiv:2605.01920
- Formal-LLM, arXiv:2402.00798
- FASTRIC, arXiv:2512.18940
- Agent Skills specification and its reference validator (`skills-ref`), which allows only `name`, `description`, `license`, `allowed-tools`, `metadata`, and `compatibility` at the top level of frontmatter
