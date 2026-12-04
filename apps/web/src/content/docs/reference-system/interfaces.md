---
title: Interfaces and implementations
description: How a reference declares an interface, how other references implement it, how a skill loads the implementations by pin, and which one is in use.
---

An interface is a named contract. A plugin declares it in an interface document. Any tier can hold a reference that
implements it, and a skill, the **consumer**, loads the implementations. The command lists the implementations of an
interface and checks that each one has the shape the interface describes.

| Term | Means |
| --- | --- |
| interface | An id, a cardinality, a version, and the top-level sections an implementation has |
| interface document | The reference that declares an interface, named `<id>.interface` |
| implementation | A reference that declares `implements: <id>@<version>` |
| consumer | A skill that reads the implementations of an interface |
| pin | The name a consumer loads an implementation by |

An interface whose id ends in `.blueprints` has one implementation per way of using a system. See
[capability references and blueprints](/cyber-agentkit/reference-system/capabilities/). Registered interfaces are listed in
the [interface registry](/cyber-agentkit/interface-registry/); registering is optional.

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

A section is a plain heading, or `{heading, required, holds}`. `required` is `true` or `false` (default `false`).
`holds` is one line saying what the section holds. An implementation's stub repeats it, and nothing checks it. The
older form `- <heading>: required` fails the `interface` check, and its message shows the new form.

A missing or malformed key fails the `interface` check, naming each problem. Any other key is ignored. Heading text is
API: renaming or removing a section raises the version.

An interface document is [never composed](/cyber-agentkit/reference-system/resolution/#interface-documents-are-never-composed).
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

[Authoring references](/cyber-agentkit/reference-system/authoring/#an-implementation) shows how to start one from the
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
- A `many` implementation in the repo or user tier is pinned by its bare name, and a plugin's implementation of the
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

With no `extends` written in the managed, repo, or user tier, the plugins' own `extends` order them: `repobuddy` sits
below, and this contribution patches it. A qualified name such as
`repobuddy/project-tracker.capabilities.github` builds only `repobuddy`'s own stack.
