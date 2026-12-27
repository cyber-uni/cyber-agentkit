# Interfaces and implementations

> How a reference declares an interface, how other references implement it, how a skill loads the implementations by pin, and which one is in use.

An interface is a named contract. A plugin declares it in an interface document. Any tier can hold a reference that
implements it, and a skill, the **consumer**, loads the implementations. The command lists the implementations of an
interface and checks that each one has the shape the interface describes.

| Term | Means |
| --- | --- |
| interface | An id, a cardinality, a version, the sections an implementation has, and the frontmatter keys it carries |
| interface document | The reference that declares an interface, named `<id>.interface` |
| implementation | A reference that declares `implements: <id>@<version>` |
| consumer | A skill that reads the implementations of an interface |
| pin | The name a consumer loads an implementation by |

An interface whose id ends in `.blueprints` has one implementation per way of using a system. See
[capability references and blueprints](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-937/reference-system/capabilities/). Registered interfaces are listed in
the [interface registry](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-937/interface-registry/); registering is optional.

## Declaring an interface

The plugin that owns an interface ships its interface document, `<id>.interface.md`. Its frontmatter holds the
contract. Its body holds the prose implementers read.

```md
---
description: How release notes are laid out.
interface:
  cardinality: one
  version: 1
  sections:
    - {heading: Layout, required: true, holds: The sections of the notes, in order.}
    - {heading: Audience, holds: Who the notes are written for.}
---

## Purpose

A skill that writes release notes follows the implementation in use.
```

| Key | Holds |
| --- | --- |
| `cardinality` | `one`: the implementation is named `<id>`. `many`: each is named `<id>.<key>` |
| `version` | A positive integer |
| `versions` | The versions the owner's consumers accept. Defaults to `[version]` |
| `sections` | The implementation's top-level sections, in order, each listed once |
| `frontmatter` | Optional. The frontmatter keys every implementation carries |

A section is a plain heading, or `{heading, required, holds, sections}`. `required` is `true` or `false` (default
`false`). `holds` is one line saying what the section holds. An implementation's stub repeats it, and nothing checks it.
The older form `- <heading>: required` fails the `interface` check, and its message shows the new form.

`sections` inside a section lists the sections it holds, one heading level below it, with the same `required` and order
rules. They are checked while the section itself is present; a section left out fails only its own `required` check.

A frontmatter field is a plain key, or `{key, type}`. Every listed key is required. `type` is `string`, `number`,
`boolean`, `list`, or `mapping`, as YAML reads the value; with none, any value passes.

```yaml
interface:
  cardinality: many
  version: 1
  frontmatter:
    - description
    - {key: tags, type: list}
  sections:
    - {heading: Delegator, required: true}
    - heading: Delegatee
      required: true
      sections:
        - {heading: The brief, required: true}
        - The report
```

A missing or malformed key fails the `interface` check, naming each problem. Any other key is ignored. Heading text is
API: renaming or removing a section raises the version.

An interface document is [never composed](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-937/reference-system/resolution/#interface-documents-are-never-composed).
To change a contract, define a new interface id.

## Implementing an interface

```md
---
description: Release notes grouped by change type.
implements: release-notes.format@1
---

## Layout

Features, then fixes, then chores.

## Audience

**Partial.** Written for developers; no separate summary for users.
```

- The name is `<id>` for cardinality `one`, or `<id>.<key>` for `many`. The interface id is the namespace, so an
  implementation takes no plugin prefix.
- `implements` names one interface.
- A listed section whose first line is `**Unsupported.**`, or that is left out, is listed as unsupported. A required
  section that is unsupported fails `check`.
- A listed section whose first line is `**Partial.**` is honored only in part. It counts as present, so a required
  section may be partial. It is listed as partial.
- Either mark is followed by one sentence saying what is missing or why. A mark with none fails `check`.
- A section the interface does not list may sit anywhere.
- A nested section follows the same rules under its section, and is listed by its path, such as
  `Delegatee > The report`.
- Each key the interface lists under `frontmatter` is present, of its type.
- `check` reads the document a load composes across the tiers, so a customization that drops a section or a field, or
  changes a field's type, fails.

[Authoring references](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-937/reference-system/authoring/#an-implementation) shows how to start one from the
interface's stub.

## Loading the implementations

A consumer names the interface in one line, and declares it under `metadata.reference-interfaces` in its frontmatter:

```text
Load the implementations of the `release-notes.format` interface with the `reference` skill of `cyber-agentkit`.
```

The `reference` skill then runs `reference implementations <id>`. For the `one` interface above, shipped with its
implementation by the plugin `acme-release`:

```sh
npx -y cyber-agentkit reference implementations release-notes.format
```

```text
implementations[1]:
  - pin: acme-release/release-notes.format
    description: Release notes grouped by change type.
    partial[1]: Audience
inUse: acme-release/release-notes.format
```

Each implementation listed passes `check` for the interface. It carries its `pin`, its `description`, the sections it
does not support (`unsupported`), and the sections it supports only in part (`partial`). The consumer picks the ones
it needs and loads each by its pin, with `reference load <pin>`. `--trace` adds each one's name, tier, and version, and
the interface's cardinality and accepted versions. It also lists each implementation left out, with the reason, such
as `version: unknown version 2`.

### Pins

- A plugin's implementation is pinned by its qualified name, `<plugin>/<name>`, so the consumer loads that plugin's own
  stack.
- A `many` implementation in the repo, local, or user tier is pinned by its bare name, and a plugin's implementation of the
  same name is left out.
- When several plugins hold one name and nothing orders them, none is listed until a customizer picks one with
  `reference customize --extends`.
- A skill's default is never listed. It has no qualified name to pin.

In the fixture repository of this site, the `many` interface `scaffold.recipe` has one implementation in the repo tier,
so its pin is the bare name:

```text
implementations[1]:
  - pin: scaffold.recipe.typescript-lib
    tier: repo
    description: A TypeScript library.
    unsupported[1]: Verify
```

### The one in use: inUse

For a `one` interface, `implementations` also gives `inUse`: the stack a load of `<id>` builds on. It is a pin, or
`default` when only the loading skill's default holds the name. It is absent for a `many` interface.

`inUse` names the stack only. A repo or user contribution to `<id>` still applies over it when the name loads. With a
repository file `release-notes.format.md` that writes `merge: replace`, `inUse` still reads
`acme-release/release-notes.format`, and `reference load release-notes.format` returns the repository's text.

### Versions

A consumer shipped apart from the interface's owner may know other versions than the owner's `versions`.
`--accept 1,2` replaces the accepted versions. An implementation whose version is not accepted is left out.

### A family of interfaces

`implementations <prefix>.*` lists every interface under the prefix at once, each as `implementations <id>` lists it.
`reference customize <prefix>.* --extends <plugin>` writes the same pick for each. The `skill` skill's aspects,
`skill-design.aspects.*`, are such a family.

### From the library

```ts
import { homedir } from 'node:os'
import { referenceImplementations, referenceLayers } from 'cyber-agentkit'

const layers = await referenceLayers({ root: process.cwd(), home: homedir(), platform: process.platform })
const { implementations, excluded, inUse } = referenceImplementations('release-notes.format', layers)
```

A consumer that reads one known implementation, such as a `one` slot, can also load it by name with `load`. `load`
warns `interface-check` when the document it composes fails its interface check.

## Plugin participation: many plugins, one workflow

A `many` interface lets every installed plugin add a part to one plugin's workflow. The owner ships the interface and a
skill that runs the parts. Each participant ships one implementation. The owner never lists its participants, so a new
plugin joins by being installed.

The worked example is a plugin-init orchestrator: one init skill that runs the setup step each installed plugin offers.
The names below are illustrative; no `cyber-agentkit.init` interface ships today.

**The owner declares the interface.** The id is `cyber-agentkit.init`, and the cardinality is `many`. A typed
`frontmatter` key names the skill that performs the step, so the orchestrator knows what to run:

```md
---
description: One plugin's setup step in the plugin-init workflow.
interface:
  cardinality: many
  version: 1
  frontmatter:
    - description
    - {key: skill, type: string}
  sections:
    - {heading: When, required: true, holds: When the step applies, so the orchestrator can skip it.}
    - {heading: Result, holds: What the step leaves behind.}
---

## Purpose

The orchestrator runs each implementation's `skill`, in turn.
```

This file is `cyber-agentkit.init.interface.md` in the owner's `references/` folder.

**Each participant implements it.** The id is the namespace, so a participant's name is `cyber-agentkit.init.<plugin>`,
with no plugin prefix of its own. The `skill` key names the skill of the participant's own plugin that does the work:

```md
---
description: Sets up the project tracker.
implements: cyber-agentkit.init@1
skill: init-project-tracker
---

## When

The repository has no tracker configured.

## Result

**Partial.** The tracker is chosen, but labels are not created.
```

This file is `cyber-agentkit.init.project-tracker.md` in the `project-tracker` plugin. Because the `skill` key is
listed under `frontmatter`, `check` fails an implementation that leaves it out or writes a non-string value.

**The orchestrator discovers the parts.** Its skill declares the interface under `metadata.reference-interfaces` and
runs `implementations`:

```sh
npx -y cyber-agentkit reference implementations cyber-agentkit.init
```

```text
implementations[2]:
  - pin: cyber-asana/cyber-agentkit.init.cyber-asana
    description: Sets up the Asana connection.
  - pin: project-tracker/cyber-agentkit.init.project-tracker
    description: Sets up the project tracker.
```

The skill then loads each pin with `reference load <pin> --metadata`, reads `skill` from the metadata and the
`When` section from the text, and runs that skill when `When` applies. Each plugin's step stays in its own plugin, and
a repository or user can still override one by adding a bare-named `cyber-agentkit.init.<plugin>` file of its own, as
[Pins](#pins) describes.

Other plugins use the same shape: `project-tracker.intake` has one implementation per library, named
`project-tracker.intake.<library>`, and `cyber-asana.report` has `cyber-asana.report.standup` and others.

Two plugins that both build on one participant's base need a selection before either loads. See
[sibling plugins on one base](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-937/reference-system/resolution/#sibling-plugins-on-one-base-the-diamond).

## Building on another plugin's implementation

A plugin can change how another plugin's implementation reads without forking it, such as a house style. It ships the
same name, lists the other plugin in `extends`, and holds only the sections it changes:

```md
---
implements: project-tracker.capabilities@1
extends: [repobuddy]
---

## Create

The house way to file an issue.
```

With no `extends` written in the managed, local, repo, or user tier, the plugins' own `extends` order them: `repobuddy` sits
below, and this contribution patches it. A qualified name such as
`repobuddy/project-tracker.capabilities.github` builds only `repobuddy`'s own stack.