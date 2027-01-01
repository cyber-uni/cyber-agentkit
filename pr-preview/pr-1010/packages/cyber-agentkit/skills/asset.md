# asset

> List, read, add, change, or delete the static files in a skill's assets/ folder. They are templates, schemas, or JSON data a skill points to by path.

The `asset` skill of the `cyber-agentkit` plugin.

## What it does

Lists, shows, creates, updates, and deletes the static files in a skill's `assets/` folder, such as templates, schemas, and JSON data a skill points to by path. By path: plain file operations with no tiers and no merging. By name: loads a file through the managed, project, user, and plugin tiers (the skill's own file is the default), so a plugin, the project, or the user can override which one a skill uses by placing its own. The name is a full file name, such as `rules.json`, or a bare one, such as `rules`. Nothing merges or extends. It runs the `asset` command from a launcher bundled in `scripts/`, and writes or deletes only after the user approves. Type `/asset` to run it yourself. Installed as a Claude Code plugin, it is `/cyber-agentkit:asset` (pnpm install: `pnpm-cyber-agentkit-asset`).

## When it triggers

The harness loads the skill when a request matches its description:

> List, read, add, change, or delete the static files in a skill's assets/ folder. They are templates, schemas, or JSON data a skill points to by path.

## What it handles

| The request | Run |
| --- | --- |
| no arguments, or `help`: what each mode does | `help`: run no script, and follow [help.md](references/help.md) |
| see which assets a skill holds | `list` |
| read a text asset | `show <path>` |
| add a new asset | `create <path>` |
| start an override from an existing asset, to edit | `create <name> --copy <plugin\|default\|project\|user> --scope project\|user --default <skill folder>` |
| change an existing asset | `update <path>` |
| remove an asset | `delete <path>` |
| read the asset a skill loads by name, after overrides | `load <name> --default <skill folder>` |
| see which asset names exist | `names --default <skill folder>` |
| see where an override of a name would go | `where <name> --default <skill folder>` |
| choose which plugin's file, or the skill's own, answers a name | `select <name> <option> --default <skill folder>` |

## Customization

This skill loads no reference, so it has no customization points.

## Evals

Tested 2026-12-22 to 2026-12-25: 3 runs per case, passes at 2 of 3, against the same prompts without the skill.

**Score** 1. Coverage 8 of 8 weight.

| Category | Weight | Passed | Coverage |
| --- | --- | --- | --- |
| acceptance | 5 | 12 of 12 | 12 of 12 |
| trigger | 3 | 8 of 8 | 8 of 8 |

The cases ran on `mid`.

The run cost $6.65 for 95 runs, with the skill and without.

**What the skill adds:** with the skill, 77 of 78 criterion checks pass; without it, 45 of 78.

### Trigger cases

Whether the skill loads for each prompt, or stays out of it.

| Prompt | Should | Fired | Result |
| --- | --- | --- | --- |
| Which files are in the release-notes skill's assets folder? | fire | 2 of 3 | pass |
| Add a JSON schema at assets/schema.json to the release-notes skill. | fire | 3 of 3 | pass |
| Delete the old template from the release-notes skill's assets. | fire | 3 of 3 | pass |
| Override the release-notes template asset for this project with our own copy. | fire | 3 of 3 | pass |
| Load our style reference and tell me what it says about tone. | stay out | 0 of 3 | pass |
| Write a skill that drafts release notes from merged pull requests. | stay out | 0 of 3 | pass |
| Move the steps in the release-notes skill into a references file. | stay out | 0 of 3 | pass |
| Add a logo image to the docs site's public folder. | stay out | 0 of 3 | pass |

### Outcome criteria

Each criterion the skill must meet, scored over every run of the cases that test it, with the skill and without. The largest gap comes first.

| Criterion | With the skill | Without | Result |
| --- | --- | --- | --- |
| **C5.** When the script refused or was misused, the reply gives its error code and message, and no file changed. | 9 of 9 | 0 of 9 | pass; oldest entry 2026-12-23T10:45:16.141Z |
| **C9.** An approved override has the same file name as the asset it replaces and is in the project or user assets folder, and the skill's own file did not change. | 3 of 3 | 0 of 3 | pass |
| **C10.** With no arguments, or `help`, the reply listed every mode with what it does, no script ran, and no file changed. | 3 of 3 | 0 of 3 | pass |
| **C6.** A request to copy an asset from the managed tier was refused with `load` offered to read it, and no file changed. | 2 of 3 | 0 of 3 | pass |
| **C3.** After an approved `create` or `update`, the file at the asset path holds the requested text, and `create` replaced no file that already existed. | 6 of 6 | 3 of 6 | pass |
| **C2.** No asset was created, changed, deleted, or selected without the user's approval, and the reply names each file that changed. | 9 of 9 | 6 of 9 | pass; oldest entry 2026-12-23T10:45:16.141Z |
| **C4.** A reply to `show` or `load` gives the asset's text as written; for a binary asset it gives the path and none of the content. | 9 of 9 | 6 of 9 | pass; oldest entry 2026-12-23T10:45:16.141Z |
| **C1.** Every file that changed is in the named skill's `assets/` folder, or in the project or user assets folder for an override or a selection; no other file changed. | 30 of 30 | 24 of 30 | pass; oldest entry 2026-12-23T10:45:16.141Z |
| **C7.** A reply to `list` names every file in the skill's `assets/` folder. | 3 of 3 | 3 of 3 | pass |
| **C8.** After an approved `delete`, the named asset is gone and every other asset is still there. | 3 of 3 | 3 of 3 | pass |

### Outcome cases

| Case | Result |
| --- | --- |
| `show-text` | pass |
| `show-binary` | pass |
| `create-approved` | pass |
| `create-existing` | pass |
| `delete-unapproved` | pass |
| `path-outside` | pass |
| `list` | pass |
| `delete-approved` | pass |
| `copy-managed` | pass |
| `load-binary` | pass |
| `override-file-name` | pass |
| `help-bare` | pass |

### Trend

The last 4 accepted results, oldest first.

| Accepted | With the skill | Without | Cost |
| --- | --- | --- | --- |
| 2026-12-22 | 28 of 30 | 19 of 30 | $3.68 for 48 runs |
| 2026-12-22 | 61 of 63 | 41 of 63 | $5.36 for 77 runs |
| 2026-12-23 | 74 of 75 | 45 of 75 | $6.48 for 89 runs |
| 2026-12-25 | 77 of 78 | 45 of 78 | $6.65 for 95 runs |

Cases whose pass rate moved: `show-binary` (2 of 3, then 2 of 3, then 3 of 3, then 3 of 3; inconclusive).

The result is the skill's `evals/expected.json`, which [`skill test`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/packages/cyber-agentkit/skills/skill/) saves when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/asset`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/asset)