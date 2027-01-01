# How extend and override work

> How the reference command builds one document from the files that hold a name, across the managed, local, repo, user, plugin, and default tiers, with extends, the merge operations, project sections, aliases, and data files.

A skill asks for a name. The `reference` command finds every file that holds it, orders them, and applies each one over
the ones below it. Each file is a **contribution**, and each place that holds contributions is a **tier**.

A contribution **extends** what is below it: the sections it leaves out keep the text they had. Where it holds a section
that is already there, it **overrides** that section's text, or adds to it with `combine`.

## The tiers

From highest to lowest:

| Tier | Folder | Who it reaches |
| --- | --- | --- |
| managed | `references/` beside the managed-policy files of the detected harness, such as `/etc/claude-code/references` on Linux | Every user of that harness on the machine |
| local | `cyber-agentkit/references/` in the git folder all worktrees of the clone share, such as `.git/cyber-agentkit/references/` | One person, in one repository |
| repo | `.agents/references/` at the repository root | Everyone working in the repository |
| user | `~/.agents/references/` | One person, in every repository |
| plugin | Each plugin's `references/` folder | Everyone who has the plugin |
| default | `references/<name>.default.md` in the folder of the skill loading the name | Everyone who has the skill |

The managed tier is read only when detection names exactly one harness. With none or several, the trace says why it
was not read.

The **root** is the nearest folder at or above the working folder that holds `.git`, a folder or a file, so a git
worktree counts. With no `.git`, the working folder is the root. `--root` sets it.

### Which plugins are read

A plugin layer is read for:

1. the plugin running the command, such as `cyber-agentkit` itself;
2. each plugin the detected harness has enabled (read for Claude Code, Codex, and GitHub Copilot CLI);
3. each dependency in the root's `package.json` that has a plugin manifest.

A plugin is named by the `name` in its plugin manifest, never by its npm package name. A plugin that is installed but
not enabled is never read, because a guide is instruction text an agent follows.

### Which skills' defaults are read

`load`, `where`, and `customize` read a skill's defaults when you pass the skill's folder with `--default`. The
`reference` skill does this for every skill that loads a name. `list`, `search`, and `check` also find the defaults of
the skills the detected harness reads: its project and user skill folders, its machine-wide skill folders, and each
enabled plugin's skills. A skill is known by the `name` in its `SKILL.md`, not by its folder's name.

## The order contributions apply in

Contributions apply bottom first, each over the result of everything below it:

1. **The stack**: the plugins and the skill's default, in the order `extends` gives them.
2. The user contribution.
3. The repo contribution.
4. The local contribution.
5. The managed contribution.

A higher contribution wins where they conflict. A repository's text wins over a user's, your
local text wins over the repository's, and an administrator's wins over all of them.

When a user removes a section and the repository's file also holds that section,
the repository's section comes back, because the repository applies after the user.

## Merge operations

Frontmatter `merge` says how a contribution applies over what is below it:

| `merge` | Effect |
| --- | --- |
| `patch` (default) | Keeps what is below, and puts each section's text in place of the text it matches by heading |
| `combine` | Keeps what is below, and adds each section's text after the text it matches |
| `replace` | Drops everything below; this contribution stands alone |
| `remove` | Drops everything below and turns the name off; its body is ignored with a warning |

Sections match by heading path, read from each document's own top heading level, so `# Review` and `## Review` match.
Matching ignores case and extra spaces.

Under `patch`:

- a section with empty text keeps the text below, and the subsections it does not name, at any depth;
- a section that matches nothing is added at the end;
- a subsection with text of its own replaces the one it matches whole, and the others are kept.

Under `combine`, the lower text comes first, and subsections combine too. When any text was joined, the document opens
with one line saying that the later text wins where combined text conflicts:

```text
Where these sections conflict, the later text wins.

## Steps

Run the tests, then tag the commit.

Read the changelog before you tag.
```

A contribution with no body changes nothing, except with `remove`. When a `remove` is the last contribution with an
effect, the name is `missing` with the code `reference-removed`, and the trace names the `remove`.

### One section at a time

A marker on the line after a heading applies one operation to that section alone. In a file that opts in to the agent
instruction language, the section's `id` and `depends` comments, on one line or several, start on the first non-blank
line after the heading and continue across blank lines between them; the marker and other tools' comments may stand
before or after them. Composition writes those comments as `instruction format` does: one blank line
after the heading, one `ail` comment, and after the last comment the blank line the source already had, or none, so a
formatted file stays formatted. When a comment has text after its `-->`, the comments are kept as written. A layer that
changes the section's text and writes none keeps the ones below it. A layer that writes any replaces them, except the
section's `id`, which stays unless the layer writes its own. A comment after body text is body text. A marker anywhere
else, such as after body text or after another tool's comment that follows a blank line with no annotation after it,
applies to nothing. A marker line the section's text holds, such as one indented as code, is text, and the composed text
keeps it. A section with no marker takes its document's operation:

```md
## Weights
<!-- merge: combine -->

- Tests: 30

## Rollback
<!-- merge: remove -->
```

An unknown `merge` value or marker is read as `patch`, with a warning. A marker that matches no section below warns
`marker-unmatched`, and its text goes at the end.

### One rule at a time

When both files opt in to the [agent instruction language](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1025/instruction-language/) and the lower section
holds labelled rules, `patch` merges that section rule by rule: a rule with a label the section below has takes that rule's
place, and the others stay. A file that has not opted in still merges by section.
[Changing one rule of a guide](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1025/reference-system/changing-one-rule/) shows it.

## What a contribution builds on: extends

Frontmatter `extends` lists what a contribution builds on, bottom first. A step is a plugin by its manifest name, or
`default` for the loading skill's default:

```md
---
extends: [default, acme-release, house-style]
---
```

How the stack is chosen:

- The highest `extends` written in the managed, local, repo, or user tier builds the stack. A plugin or the default it leaves
  out is not used. A lower tier's `extends` that differs warns `extends-not-used`.
- With no `extends` written in those tiers, the [plugins' own order](#who-wins-when-plugins-share-a-name) applies, and
  the default sits lowest.
- A plugin that holds the name, but that no repo, local, or user `extends` lists and no `declined` names, warns
  `plugin-not-selected`. A user-tier `extends` can pick only plugins the harness has enabled.
- A step not installed, or not holding the name, is skipped with a warning. When every step is missing, the
  `extends` counts as not written.

A contribution with `extends` and no body is a **selection**: it picks the stack and changes nothing else.

### Steps with their own keys

A step can carry its own keys, as a one-key mapping:

```yaml
extends:
  - acme-release
  - house-style: combine
  - review-kit: {merge: patch, extends: [], sections: [Checklist]}
```

- `merge` sets the operation for that step. A step's operation is its own `merge`, else the file's, else `patch`.
- `extends` replaces that plugin's own `extends`.
- `sections` limits the step to those top-level headings, each with its own operation. A heading the plugin lacks
  warns `section-not-held`.

### Building on another guide

A step can be `<plugin>/<reference>`, which brings that plugin's file for a different guide. A bare plugin step
takes the name of the file whose `extends` lists it. Down the chain, that name follows the file being read. A chain
merges from the bottom up. A cycle makes the name ambiguous. When two steps build on the same base, that base applies
once.

Only a step written in a managed, local, repo, or user file may name another guide. A plugin's own `extends` naming one is
skipped with `extends-step-not-allowed`.

### Qualified names

A qualified name, `<plugin>/<name>`, builds that plugin's own stack. A written `extends` is not used for it. Managed,
local, repo, and user contributions still apply over it.

## Who wins when plugins share a name

One plugin **owns** each name, and the others change what the owner ships. The owner is:

1. the plugin that ships the skill loading the name;
2. for an implementation of an [interface](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1025/reference-system/interfaces/), the plugin that ships the
   interface document. This applies when every plugin holding the name declares `implements`;
3. with neither known, such as a name loaded by hand, the one plugin every other holder builds on.

With no `extends` written in the managed, local, repo, or user tier:

- A plugin whose own `extends` names no other plugin that holds the name applies right above the owner. An added plugin
  therefore works as soon as it is installed.
- An added plugin that implements an interface taking one implementation, with no `extends` and no `merge`, answers
  alone in the owner's place.
- Plugins that each name the one below form a chain, and the last applies on top.
- Two plugins that build on the same version, with nothing ordering them, are a **fork**. The name is `ambiguous`, and
  the answer lists each `<plugin>/<name>`, and `default`, as options.
  [Customizing a guide](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1025/reference-system/customizing/#when-two-plugins-hold-one-name) shows how to
  settle it.

The length of a chain, the install order, and a plugin's name never decide.

### The notice

When a plugin changes a guide another plugin owns, the load says so in one line, whether or not that plugin wrote
`extends`. A change is anything the load delivers differently: text or frontmatter, such as a `check-script`. A plugin
also changes a name when it undoes another plugin's change, or its `extends` leaves part of the owner's text out. The
line:

```text
warning: plugin-changed: the plugin house-style changes "release-checklist", which acme-release owns; keep the change with "reference customize release-checklist --extends acme-release house-style", or keep acme-release's version with "reference customize release-checklist --extends acme-release"
```

Either command saves your choice as a written `extends`, which silences the line. A plugin installed after the choice
is announced with `plugin-not-selected`. A plugin's own copy over its own skill's default draws no warning, and neither
does a copy that changes nothing.

A plugin that adds nothing to what loads is left out, shown as `not used (adds nothing)`. So a value read relative to a
file, such as `check-script`, never comes from a plugin that only repeats the owner's.

A package plugin that a folder's `package.json` declares changes a name through its
[project section](#project-sections). It draws `plugin-changed` too, which a written `extends` silences.

The notice makes a change visible. It does not contain a hostile plugin: a plugin you enable can already run hooks.

### Locking a guide

The owner of a name can lock it with `locked: true` in the frontmatter of its plugin's file, its skill's default, or
the interface document, which locks every implementation slot of that interface. For a data file, write the key in
`<name>.meta.md`.

```md
---
locked: true
---

## Safety

Never push to the main branch.
```

Only the value `true` locks. Any other value, such as `"true"` in quotes or `yes`, locks nothing: the load and
`reference check` report it as `reference-lock-invalid`.

While no `extends` is written in the managed, local, repo, or user tier, a locked name loads the owner's version,
whatever another plugin's `extends` or `merge` says. A package plugin adds no project section to a locked name, whatever
is written. Each plugin held back is named:

```text
warning: reference-locked: acme-release locks "release-checklist", so the plugin house-style does not change it; use it with "reference customize release-checklist --extends acme-release house-style", or keep acme-release's version with "reference customize release-checklist --extends acme-release"
```

Only the owner's `locked` is read. Another plugin can neither set a lock nor lift one. A qualified name,
`house-style/release-checklist`, asks for that plugin and is not held. `skill-design.test.sandbox` and its templates,
which decide how `skill test` contains what it runs, ship locked. So does `skill-design.vet.trusted-sources`: a plugin's
entry there is not trusted until you choose the plugin, while your own, your repository's, and a managed entry apply as
before.

A lock protects what must not change by installing a plugin. It is not a security boundary against a plugin you enable.

### Two plugins of one name

A plugin's name is unique only within a marketplace, so two plugins read here can share one. When they hold a name
differently, one is read and the load warns `plugin-name-shared`:

1. the one whose folder holds the skill loading the name;
2. else the plugin running the command;
3. else the first one read.

In the third case, a name whose `check-script` would run also warns unless the two plugin folders hold the same
files: what a script imports is not followed, so any difference, a link that leaves the folder, or a script outside it is
reported. Code outside the plugin folder is not compared.

With neither of the first two, and one of the two locking the name, the name is `ambiguous`. A plugin read twice with no
difference, such as an installed copy beside the repository's own, draws nothing.

### Sibling plugins on one base: the diamond

Two plugins can build on the same base, so the stack has a diamond: `house-a` and `house-b` each ship `commit.message`
with `extends: [repobuddy]`, and `repobuddy` ships the base. Neither plugin names the other, so they are a fork.
The name is `ambiguous`, and nothing loads, not even the base:

```text
<reference name="commit.message" status="ambiguous" code="reference-ambiguous">the plugins house-a, house-b, repobuddy hold it, and no extends orders them</reference>
```

A repo file that holds only `extends: [house-a, house-b]` is a selection. It orders the siblings, and the base applies
once, below both:

```md
---
extends: [house-a, house-b]
---
```

What loads then depends on each plugin's `merge`. The base holds `## Steps` with `Run the tests.`. `house-a` adds `Tag the
commit.` and `house-b` adds `Sign the commit.` to that section. With `merge: combine` in both, every text is kept:

```text
Where these sections conflict, the later text wins.

## Steps

Run the tests.

Tag the commit.

Sign the commit.
```

With the default `patch`, the later plugin's section replaces the earlier one, and `house-a`'s text is lost:

```text
## Steps

Sign the commit.
```

So a plugin that expects siblings on one base ships `merge: combine`. A `patch` sibling clobbers the others' text in
every section it holds. The test `reference-diamond.test.ts` in `packages/cyber-agentkit/src/references` builds this
fixture and asserts each output above.

## A skill's default and the plugin's copy

A skill's default, `references/<name>.default.md`, is a contribution like any other. It joins the stack as `default`.

- When no plugin holds the name, the default answers alone.
- When a plugin holds the name too, the default sits at the bottom of the stack and the plugin applies over it. The
  skill's own plugin does so silently. Another plugin draws [the notice](#the-notice).
- A skill in no plugin, such as one installed as a folder alone, has no owning plugin. A plugin whose text differs from
  its default then draws `default-not-selected`.
- An `extends` that lists the plugins and leaves out `default` drops the default.

A skill's default is usually a copy of its plugin's file. A plugin's author keeps the copies in step with
`reference defaults <skill folder>`, run from the repository. It reads the skill's loads, and for each one copies the
plugin's `references/<name>.md` to the skill's `references/<name>.default.md`, with `default` taken out of `extends`.
The body is copied as the plugin has it. An interface the skill loads is copied as `<id>.interface.default.md`. A data
file, such as `references/<name>.json`, is copied byte for byte as `<name>.default.json`, and its metadata file
`<name>.meta.md` as `<name>.default.meta.md`.

For a skill `triage` in the plugin `acme-bugs` that loads `acme-bugs.labels` (paths shortened to `<root>`):

```sh
npx -y cyber-agentkit reference defaults plugins/acme-bugs/skills/triage
```

```text
folder: <root>/plugins/acme-bugs/skills/triage
pluginRoot: <root>/plugins/acme-bugs
ok: true
entries[1]{name,state,file,written}:
  acme-bugs.labels,current,references/acme-bugs.labels.default.md,true
```

With `--check` it writes nothing, and fails with `bundle-out-of-date` when a copy is `missing`, `stale`, `misnamed`, or
no longer loaded by the skill (`orphan`). A name the plugin has no file for is `unbundled`, which is not a failure.
Orphans of every extension are reported and never deleted.

## Interface documents are never composed

An interface document, `<id>.interface`, is a contract, so it is never stacked. The lowest contribution answers: a
plugin's document, else a repo or user copy, else a skill's `<id>.interface.default.md`. A higher copy, and `extends`
or `merge` on one, is ignored with `interface-not-composed`. Two plugins holding one make it ambiguous. To change a
contract, define a new interface id.

## Project sections

A `.agents/references/<name>.md` in a folder below the root, one that git does not ignore, is a project section for
that folder.

- `load` delivers each one after the main document, in path order. In text it is wrapped as
  `<project folder="packages/web">...</project>`. In structured output it is a record in `projectSections`.
- A `package.json` below the root that declares a plugin adds that plugin's `<name>.md` as a section for the folder,
  marked `plugin="..."`, unless the plugin is already in the plugin tier.
- The managed contribution applies over each section by heading. A managed `replace` or `remove` drops them all.
- `merge`, `extends`, `implements`, and `aliases` in a project section are ignored with a warning. A section is never
  checked against an interface.
- When no main document exists but sections do, the name is `found` with empty content.

Write one with `--in <folder>` on `create`, `customize`, `delete`, or `where`. The folder must be below the root, exist,
and not be ignored by git.

## Data files

A data file answers whole. The highest tier holding the name answers with its file as written, and everything
below is shadowed. Sections, `patch`, and `combine` mean nothing inside JSON.

- A Markdown contribution above a data file is ignored with `format-mismatch`, except `merge: remove`, which turns the
  name off.
- When one folder holds several files for a name, the first of `<name>.md`, `<name>/README.md`, `.json`, `.yaml`,
  `.yml`, `.toml`, `.txt` answers, and the others are ignored with `file-ignored`.
- A YAML or JSON file merges over the file below it, key by key, in two cases: its metadata file writes `extends`, or
  a written `extends` lists it above another data file. Mappings merge, an array replaces the lower one whole, and `null` removes
  a key. The merged answer is written out again, so comments in the lower files do not survive. Both files must be
  the same format.
- TOML and text answer whole. One that writes `extends` warns `data-not-merged`.

To change which file a skill uses, override by name. Say a skill ships `permissions.default.json` and another plugin
ships `permissions.json`. A selection (`reference customize permissions --extends <plugin>`), or a repo or user
`permissions.json`, decides which one answers.

## Aliases and renames

A plugin's or a skill default's file lists its older names in frontmatter `aliases`. A load of an older name resolves
to the new one with a `reference-renamed` warning. A repo or user file still filed under an older name applies as the new
name. `aliases` in a managed, repo, or user file is ignored with `alias-invalid`.

An interface document's `aliases` list the interface's older ids. Each is also an older name of the document, so a
plain guide that became the document of a `many` interface keeps its name:

```md
---
aliases: [project-tracker.contract]
interface:
  cardinality: many
  version: 1
  sections: [Tracker, Detect]
---
```

With that in `project-tracker.capabilities.interface.md`, `reference load project-tracker.contract` loads the
interface document, and `implements: project-tracker.contract@1` still finds the interface. For a `one` interface, the
old id names the implementation, not the document.

When a name moves from one plugin to another, the receiving plugin lists the old pin, `<old plugin>/<name>`, in
`aliases`. A load of the old pin reaches the new plugin's document with a `reference-renamed` warning, as long as the
old plugin no longer holds the name.

A rename that `aliases` cannot state, such as a plain document that became a `one` interface's document, goes in the
plugin's [rename table](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1025/reference-system/kinds/#rename-table). `reference migrate` applies it.

## Names and statuses

A name is letters, digits, `-`, and `.`, optionally after `<plugin>/`. A name is `invalid` when it ends in `.md`,
`.default`, or `.meta`, is a path, or has any other character. Nothing is read for it, and the other names still resolve.

| Status | Code | Means |
| --- | --- | --- |
| `found` | | The composed document |
| `missing` | `reference-missing` | No contribution answers, or a qualified name's plugin is not installed |
| `missing` | `reference-removed` | A `remove` turned the name off on purpose |
| `ambiguous` | `reference-ambiguous` | The contributions cannot be put in one order; `options` lists the choices |
| `invalid` | `reference-invalid` | It is not a guide name |

## Frontmatter

Frontmatter is read as YAML. Frontmatter that is not a YAML mapping is ignored with `frontmatter-invalid`.

| Key | Read by | Means |
| --- | --- | --- |
| `description` | `list`, `search`, `where` | One line on what the guide covers |
| `tags` | `search` | Extra words to match |
| `merge` | the resolver | `patch`, `combine`, `replace`, or `remove` |
| `extends` | the resolver | What the contribution builds on, bottom first |
| `declined` | the resolver | Plugins a customizer left out on purpose, so they raise no `plugin-not-selected` |
| `locked` | the resolver | `true` in the owner's file [locks the name](#locking-a-guide) |
| `aliases` | the resolver | Older names, in a plugin's or a skill default's file only |
| `interface` | `check`, `implementations` | The contract, in an interface document only |
| `implements` | `check`, `implementations` | `<id>@<version>` of the interface it fills |
| `sources`, `request` | `load` | The record of a document `customize` generated |
| `notice` | agents that open the file by path | Says the file is one tier of the guide and how to resolve it. `create`, `customize`, and `defaults` write it; `load` never prints it, with or without `--metadata` |

Any other key passes into the composed metadata that `load --metadata` prints, and a higher contribution wins each key.
`metadata` is merged one level deeper: a higher contribution's `metadata` adds or replaces single keys under it and
keeps the rest, so an override that sets only `metadata.owner` keeps a lower tier's `metadata.ail`. A
`metadata` that is not a mapping adds nothing and warns with `frontmatter-invalid`. A contribution that merges with
`replace` or `remove` sets aside the tiers below it, their frontmatter included.
The resolver does nothing with such a key. Code that loads the name reads it, or an interface lists it under
`frontmatter`, and then `check` requires it of every implementation. `check-script` is such a key:

| Key | Read by | Means |
| --- | --- | --- |
| `check-script` | the `skill` skill's aspect loader | A script path, relative to the document that sets it. Runs when `skill check` grades a skill |

Only the `skill-design.aspects.*` guides use it: `skill check` runs the script of the aspect that is in use, and
`skill vet` runs the `security` aspect's. The interfaces of those aspects do not list the key, so it is optional, and a
guide outside that family gains nothing from it. An interface of your own that wants such a key lists it under
`interface.frontmatter` with a type, and the consumer reads it from the composed metadata.