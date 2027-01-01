# Customizing a guide

> Worked examples of changing a shipped guide for yourself, for a repository, and for one folder, settling a name two plugins hold, and seeing why a name resolved as it did with load --trace.

You never edit a guide a plugin ships. You extend it: you write a file above it that holds only what you change. The plugin's file
keeps its other sections and keeps getting its author's updates.

The examples on this page run in a repository that has the plugin `acme-release` as a dependency. The plugin ships
`release-checklist`:

```md
---
description: Steps to run before cutting a release.
tags: [release]
---

## Steps

Run the tests, then tag the commit.

## Rollback

Revert the tag.
```

Paths in the output are shortened to `<root>`. The [`reference` skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1003/packages/cyber-agentkit/skills/reference/)
runs these commands for you: ask it to change a guide, and it shows each file and its path before it writes.

## Find where a change goes

`reference where` lists the files a customization can go in, who each reaches, and the headings you can match:

```sh
npx -y cyber-agentkit reference where release-checklist
```

```text
name: release-checklist
status: found
files[3]{scope,path,reaches}:
  repo,.agents/references/release-checklist.md,everyone working in this repository
  local,<root>/.git/cyber-agentkit/references/release-checklist.md,"only you, in every worktree of this repository"
  user,~/.agents/references/release-checklist.md,"only you, in every repository"
headings[2]: Steps,Rollback
used[1]: acme-release
hint: acme-release is read-only; a customization goes in one of the files.
```

Add `--in <folder>` for a folder's project section, and `--default <skill folder>` when a skill loads the name with a
default.

It lists only files that loading reads. For a name held by a JSON, YAML, TOML, or text file, it gives a file of the
same kind. A place where no file would be read is under `omitted`, with the reason.

## For a repository: change one section

The repository wants a different rollback. It writes `.agents/references/release-checklist.md` with that section only:

```md
## Rollback

Revert the tag, then post in #releases.
```

No `merge` means `patch`: the Rollback section replaces the plugin's, and Steps is kept.

```sh
npx -y cyber-agentkit reference load release-checklist
```

```text
## Steps

Run the tests, then tag the commit.

## Rollback

Revert the tag, then post in #releases.
```

When the guide labels its rules, you can [change one rule](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1003/reference-system/changing-one-rule/) and leave the rest of its
section to the author.

`reference create release-checklist --template <file>` writes the same file and refuses to overwrite one that has a
body. Commit the file, and everyone working in the repository gets it.

## For yourself: add to a section

You want one more step, in every repository you work in. You write `~/.agents/references/release-checklist.md` with
`merge: combine`, so your text goes after the text below instead of in its place:

```md
---
merge: combine
---

## Steps

Read the changelog before you tag.
```

With the repository's Rollback still in place, the load is:

```text
Where these sections conflict, the later text wins.

## Steps

Run the tests, then tag the commit.

Read the changelog before you tag.

## Rollback

Revert the tag, then post in #releases.
```

Write it with `--scope user` on `create`, or by hand.

## For yourself, in one repository

A local setup quirk, or a change you want to try before you propose it to the team, belongs neither to the repository
nor to every repository you work in. Write it to the local tier:

```sh
npx -y cyber-agentkit reference create release-checklist --scope local
```

The file goes in the git folder of the clone, such as `.git/cyber-agentkit/references/release-checklist.md`. So:

- Every worktree of the clone reads it, and nobody else does.
- Git never lists it, and it cannot be committed.
- It is lost when the clone is deleted, and no git history restores it.

It applies over the repository's file. Outside a git repository there is no local tier: loading passes over it, and
`--scope local` fails with `local-outside-repository`.

One guide is never read from this tier: `skill-design.test.sandbox`, and its templates, which decide how `skill test`
contains the commands it runs. An agent may be able to write in the git folder, and git would not show you the change.
`skill test` warns with `sandbox-not-chosen` when it finds one there. Choose the sandbox with `--sandbox`, or in the
repository's or your own user tier.

## Remove a section

A marker on the line after a heading applies one operation to that section only:

```md
## Rollback
<!-- merge: remove -->
```

Where the file sits matters. In the user tier, this file removes the plugin's Rollback, but the repository's file still
adds its own Rollback, because the repository applies after the user. The load is unchanged. To drop a section for
everyone, remove it in the tier above every file that holds it.

`merge: replace` in the frontmatter drops everything below and stands alone. `merge: remove` with no body turns the
name off: a load reports it `missing` with the code `reference-removed`, and a skill carries on without it.

## For one folder

Work in `packages/web` needs an extra build step. A project section states only that:

```sh
npx -y cyber-agentkit reference create release-checklist --in packages/web --template steps.md
```

That writes `packages/web/.agents/references/release-checklist.md`. The main document is unchanged, and the section
follows it:

```text
## Steps

Run the tests, then tag the commit.

## Rollback

Revert the tag, then post in #releases.

<project folder="packages/web">
## Steps

Also run `pnpm build` in this folder before you tag.
</project>
```

An agent follows the section while its work is in that folder, and the section wins where the two conflict.

## When two plugins hold one name

Add a second dependency, `house-style`, that also ships `release-checklist`. When one of the two
[owns the name](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1003/reference-system/resolution/#who-wins-when-plugins-share-a-name), the other applies
above it and the load says so. When nothing says which of the two owns it, as with a name loaded by hand, and neither
builds on the other, the name is ambiguous:

```text
<reference name="release-checklist" status="ambiguous" code="reference-ambiguous">the plugins acme-release, house-style hold it, and no extends orders them; options: acme-release/release-checklist, house-style/release-checklist</reference>
```

Pick the order, bottom first, with `customize --extends`:

```sh
npx -y cyber-agentkit reference customize release-checklist --extends acme-release house-style
```

It adds the pick to the repository's file and keeps its body. It also adds a `notice` line, left out here:

```md
---
extends: [acme-release, house-style]
---

## Rollback

Revert the tag, then post in #releases.
```

Now `house-style` patches `acme-release`, and the repository patches both. A step can also carry an operation, such as
`house-style:combine`, or be `default` for the loading skill's default. `--extends none` removes the picks, and
`--extends-file <file>` reads the whole list from YAML when a step needs more keys. `--scope user` or `--scope local`
writes the pick for you only. [What a contribution builds on](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1003/reference-system/resolution/#what-a-contribution-builds-on-extends)
gives every rule.

## See why a name resolved as it did

`load --trace` says how the document was built: the stack and what built it, the contribution behind each section,
and every layer checked with its outcome. For the two-plugin example:

```sh
npx -y cyber-agentkit reference load release-checklist --trace
```

```text
release-checklist: found; stack: acme-release → house-style; built by repo <root>/.agents/references/release-checklist.md; harnesses: none detected
sections:
  Steps: plugin house-style (patch)
  Rollback: repo <root>/.agents/references/release-checklist.md (patch)
layers:
  managed (no harness detected): not read (no harness detected, so no managed folder is read)
  local <root>/.git/cyber-agentkit/references: missing
  repo <root>/.agents/references/release-checklist.md: used; patch from default {"extends":["acme-release","house-style"]}
  user ~/.agents/references: missing
  plugin house-style <root>/node_modules/house-style/references/release-checklist.md: used; patch from default {"description":"The house release checklist."}
  plugin acme-release <root>/node_modules/acme-release/references/release-checklist.md: used; patch from default {"description":"Steps to run before cutting a release.","tags":["release"]}
  plugin cyber-agentkit <cyber-agentkit>/references: missing
```

The last row is the plugin running the command, which holds no `release-checklist`.

Read it top down:

- The first line gives the status, the stack bottom first, the file whose `extends` built it, and the detected
  harnesses.
- `sections` names the contribution each section came from, and its operation. A removed section reads
  `removed by <contribution>`.
- `layers` lists every place checked, highest first, each with its outcome: `used`, `stale`,
  `shadowed by <contribution>`, `not used (<reason>)`, `not read (<reason>)`, `ambiguous`, or `missing`.
- After each outcome come the operation, where the operation came from (`default` when the file names none), and the
  file's frontmatter as written.
- Project sections follow under `project sections`.

In text output the trace prints on stderr. `--format json` puts it in a `trace` field. `list --trace` gives one row
per layer holding each name.

## Ask for a change in words

`reference customize` also writes a body generated from a request, for a change easier to ask for than to write. It
runs no model; the agent that calls it does the generating:

1. `customize <name> --base` prints what the generator reads, and writes nothing. It resolves the name with your
   picks, but leaves out the target file, the managed text, the tier above, and your personal text.
2. The agent writes a body from your request.
3. `customize <name> --request <file> --body <file>` writes the body as given. It records the picks as `extends`, the
   `sources` the body was built from with their versions, and your `request`. `--merge` says how it applies, `patch` by
   default.

For the request "Add a step to post the release notes in #releases.", the repository file it writes is as follows,
with the `notice` line left out:

```md
---
merge: patch
sources:
  - plugin: acme-release
    version: 1.0.0
request: |
  Add a step to post the release notes in #releases.
---

## Steps

Run the tests, then tag the commit. Post the release notes in #releases.
```

A user-tier document records only plugins the harness has enabled, never a plugin found through the repository's
`package.json`. A name that is not Markdown records the same in `<name>.meta.md`.

When a source plugin's version changes, `load` warns `reference-stale`. The document still loads. Customize it again
to regenerate it from the new source and the recorded request. Never edit a generated document by hand.

## Undo a customization

`reference delete` removes a repo, local, user, or project-section file and says what answers the name afterwards:

```sh
npx -y cyber-agentkit reference delete release-checklist --dry-run
```

```text
<root>/.agents/references/release-checklist.md

would delete. "release-checklist" is answered by plugin acme-release, on the stack acme-release, with the project sections of packages/web.
```

It never deletes a managed file, or a file in an installed plugin or skill. To turn off such a file, write a
customization with `merge: remove`.

## For every user of a harness

An administrator puts a file in the managed folder of the harness, such as `/etc/claude-code/references/` on Linux.
It applies over the repository, the local tier, the user, and each project section, and no command writes there. The folder is read
only when detection names exactly one harness.

## Example: how `/skill` builds a skill's code

`/skill` loads the guide `skill.build` when it creates or updates a skill that ships code, and before `test` and
`check` run that code. Its default is generic on purpose. It tells the agent to work out the project's toolchain from
the repository (manifests, lockfiles, build files, CI configuration), to use the project's own build, and to skip the
step when the code runs as written. It names no command such as `pnpm build`, so a Python repository is built as
Python and a JavaScript-only repository gets no TypeScript.

The agent runs the build; it does not only print it. It shows the exact command before the first run, and when the
build fails it reports the output and stops, so the skill's code never runs on a stale build.

A project adds steps the agent cannot know, such as a code generator, in its own copy. Find where it goes, then write
the file:

```sh
npx -y cyber-agentkit reference where skill.build --default <skill folder>
npx -y cyber-agentkit reference create skill.build --template steps.md
```

The repository's file is `.agents/references/skill.build.md`, and it applies over the default. The agent runs what
the file says, so a repository's copy can run any command. Review it as you review a script, and use `merge: remove`
to turn the build off.