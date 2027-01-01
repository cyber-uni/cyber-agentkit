# Customize a skill without forking it

> Extend a skill's guides, override only the parts you want to change, and keep getting the author's updates. What a guide is, why the merge matters, and where to read next.

Change how a skill works without forking it. Extend its guides, override only the parts you want to change, and keep
getting the author's updates. Your agent reads one merged guide, without the text you replaced.

A guide is a document an agent reads by name. The `reference` command and the `.agents/references/` folder call a guide
a *reference*.

A skill names the guide it needs, such as `release-checklist`:

```text
Load `release-checklist` with the `reference` skill of `cyber-agentkit`.
```

The command finds every file that holds that name, applies each one over the ones below it, and hands the agent one
document.

## A first look

A plugin named `acme-release` ships `release-checklist`:

```md
---
description: Steps to run before cutting a release.
---

## Steps

Run the tests, then tag the commit.

## Rollback

Revert the tag.
```

The repository wants a different rollback. It overrides that one section in `.agents/references/release-checklist.md`:

```md
## Rollback

Revert the tag, then post in #releases.
```

A skill that loads `release-checklist` in this repository now gets the plugin's Steps and the repository's Rollback:

```sh
npx -y cyber-agentkit reference load release-checklist
```

```text
## Steps

Run the tests, then tag the commit.

## Rollback

Revert the tag, then post in #releases.
```

The plugin's file did not change. When the plugin improves its Steps, the repository gets the new text.

## Why the merge matters

Without the merge, the agent can see both the original rule and yours, with nothing to say which one wins. It may stop to
ask, or follow the wrong one. When you override a section, the command removes the original text, so the agent sees only
the intended, merged statements: yours where you made a change, and the author's everywhere else.

We gave an agent (Claude Sonnet 5.6) a release to make, with a project's rules and a skill's guide that contradicted
each other. When nothing said which one wins, it didn't finish the release the project's way in any of 10 runs: it
stopped to ask in 9, and followed the guide in 1. With the merged guide, it followed the project's rules in all 10.

When each text said whose it was, the agent followed the project's rules in all 10 runs without a merge. This was one
model on one task, so another model or a longer guide may differ. The
[recorded runs](https://github.com/cyber-uni/cyber-agentkit/tree/main/.agents/instruction-design/records/customization-conflict)
hold every result.

Overriding works by section, matched by its heading. To keep the author's text and add yours after it, use
`merge: combine`: the agent then reads both, with a line saying the later text wins where they conflict.
[How extend and override work](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/reference-system/resolution/#merge-operations) gives each operation.
When the guide labels its rules, you can also [change one rule](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/reference-system/changing-one-rule/) of a section and keep the others.

## Why not keep the text in SKILL.md

Text inside `SKILL.md` has one owner, the skill's author. A team that wants another rollback step, or a user who
writes commit messages in another tone, must fork the skill to change it, and the fork stops getting the author's
fixes. The text goes in a guide when someone other than the skill's author should be able to change it.

A guide splits that text out and gives it a name. Several places can then hold a file for the name:

- the plugin that ships it;
- the skill that loads it, as a bundled default;
- one user, in `~/.agents/references/`;
- one user in one repository, in the git folder of the clone;
- a repository, in `.agents/references/`;
- a folder of the repository, for work in that folder;
- an administrator, for every user of a harness on the machine.

The command stacks those files in a fixed order and applies each one over the files below it.

For a skill's **author**, that means:

- The skill states what it needs by name, and stays short. The agent reads the guide only when the skill loads it.
- A choice that differs between teams, such as a tracker, a checklist, or a house style, becomes a name others can
  answer. The skill does not need to know every team's answer.
- A skill can declare an [interface](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/reference-system/interfaces/): a contract that other plugins and
  repositories implement. A new tracker is then a new implementation, not an edit to the skill.

For a skill's **user**, that means:

- You change one section of a shipped guide by writing only that section. The rest keeps coming from the plugin,
  and keeps getting its updates.
- A change can reach only you, everyone in a repository, or work in one folder.
- `reference load <name> --trace` shows which file each section came from, so you can see why the agent got the text
  it got.

## A skill's own references/ folder

The [Agent Skills specification](https://agentskills.io/specification), the open standard for a skill's folder, gives
a skill an optional `references/` folder. It holds documentation the agent reads when it needs it, such as
`references/REFERENCE.md`, linked from `SKILL.md` by a relative path. Those files belong to the skill. The agent opens
them by path, and only the skill's author can change them.

A guide is read by name instead of by path, and its text can come from many places. The two work
side by side:

- Keep a file in the skill's `references/` folder, linked by path, when only the skill's author should change it, such
  as one command's steps.
- Make it a guide when a user, a repository, or another plugin should be able to change it.

The `reference` command reads one kind of file in a skill's `references/` folder: the skill's bundled default,
`<name>.default.md`, its own copy of a guide it loads. It leaves every other file there alone. The one exception
is a plain `<name>.md` with the same name as a guide the skill loads, which it reports as misnamed.
[Kinds of guide](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/reference-system/kinds/#a-skills-bundled-defaults) gives the file names.

## Where to read next

The pages of this section follow the order a reader needs them:

| Page | Answers |
| --- | --- |
| [Kinds of guide](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/reference-system/kinds/) | Every kind of guide file, side by side: its file name, who writes it, and who loads it |
| [How extend and override work](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/reference-system/resolution/) | The tiers, `extends`, the merge operations, project sections, and a skill's default |
| [Interfaces and implementations](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/reference-system/interfaces/) | Declaring a contract, implementing it, and loading the implementations |
| [Capability guides and blueprints](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/reference-system/capabilities/) | Describing an outside system once, and the ways a skill can use it |
| [Customizing a guide](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/reference-system/customizing/) | Worked examples for a user and a repository, and how to see why a name resolved as it did |
| [Changing one rule of a guide](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/reference-system/changing-one-rule/) | Replacing, adding, or removing one labelled rule, and learning when the author changes it |
| [Writing guides](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/reference-system/authoring/) | Writing a guide, an interface, and an implementation, and wiring a skill to load them |
| [Checking guides](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/reference-system/checking/) | What `check`, `uses`, `advise`, and the doctor each examine |
| [The reference command](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/reference-system/command/) | Every `reference` subcommand, its output, and its exit codes |
| [Migrating from version 1](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/reference-system/migrating/) | Moving files written for version 1 to the current form |

The [`reference` skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/packages/cyber-agentkit/skills/reference/) runs the command for you. Type
`/reference` to start it. When cyber-agentkit is installed as a Claude Code plugin, the command is `/cyber-agentkit:reference`.