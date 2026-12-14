# reference

> Load, create, customize, update, delete, migrate, find, inspect, or register a reference document. A reference is a document agents read by name (Markdown or a JSON, YAML, TOML, or text file), layered across the plugin, user, repo, and managed tiers, so also explain why a reference resolved as it did or change what the repo's copy says. Also wire a skill to load one, or migrate reference files left in a version 1 form, or under a name a plugin renamed, as a `reference-legacy-format` or `reference-renamed` warning asks. Also examine whether the system here, such as a GitLab, matches its capability reference, as `/reference doctor`. Also answer a how-do-I or what-is question about the reference system from its documentation, as `/reference docs <query>`. Also quote a contract's section for a brief, or check a report against it. Also search, show, add, change, or remove an entry of the public registry, such as whether a system's capability reference is already registered.

The `reference` skill of the `cyber-agentkit` plugin.

## What it does

Loads, finds, inspects, creates, customizes, deletes, and migrates [references](https://cyber-uni.github.io/cyber-agentkit/reference-system/): Markdown documents (or JSON, YAML, TOML, or text files, which are never merged) an agent reads on demand by name. It routes each request to the `reference` command, run from a launcher bundled in `scripts/`, and writes or deletes a reference only after the user approves it; a request to create one from text the user gives is that approval. Type `/reference` to run it yourself. Installed as a Claude Code plugin, it is `/cyber-agentkit:reference` (pnpm install: `pnpm-cyber-agentkit-reference`). Installed with pnpm, it is `pnpm-cyber-agentkit-reference`.

## When it triggers

The harness loads the skill when a request matches its description:

> Load, create, customize, update, delete, migrate, find, inspect, or register a reference document. A reference is a document agents read by name (Markdown or a JSON, YAML, TOML, or text file), layered across the plugin, user, repo, and managed tiers, so also explain why a reference resolved as it did or change what the repo's copy says. Also wire a skill to load one, or migrate reference files left in a version 1 form, or under a name a plugin renamed, as a `reference-legacy-format` or `reference-renamed` warning asks. Also examine whether the system here, such as a GitLab, matches its capability reference, as `/reference doctor`. Also answer a how-do-I or what-is question about the reference system from its documentation, as `/reference docs <query>`. Also quote a contract's section for a brief, or check a report against it. Also search, show, add, change, or remove an entry of the public registry, such as whether a system's capability reference is already registered.

## What it handles

| The request | Mode |
| --- | --- |
| a skill's instructions name references, or an interface's implementations, to load with this skill | Load |
| find a reference for a topic, list them, or list an interface's implementations | Find |
| read a reference, learn why it composed as it did, where a customization goes, or check it against its interface; quote a contract for a brief, or check a report against one | Inspect |
| write a new reference from text the author gives: for the repository, the user, a plugin to ship, or a skill's default; or stub an interface | Create |
| edit the user's own reference file in place | Update |
| choose what a name builds on, settle an ambiguous name, change what a reference says, or revise a stale one | Customize |
| remove a repo, user, or project-section contribution | Delete |
| bring reference files written for version 1 to the 2.0 form, or rename them as a plugin renamed their names, as a `reference-legacy-format` or `reference-renamed` warning asks | Migrate |
| answer a how-do-I, what-is, or why question about the reference system itself (naming, interfaces, merging, layers), as `/reference docs <query>` | Docs |
| make a skill load a reference | Wire a skill |
| find what text an agent reads (a skill folder, an `AGENTS.md`, an agent definition, a command file) hard-codes that could move into references, or list the references it loads | Advise |
| look up, search, or list the public registry, check whether a system's capability reference or an interface is already registered, or add, change, or remove an entry | Registry |
| examine the system a capability reference (`<system>.capabilities`) describes: does the system here match what it says, before updating Verified or after a step failed, as `/reference doctor <name>` | Doctor |

Ask only when the request fits two modes. Otherwise pick one; outside Load, say which. Invoked as `/reference` with no request, run `list` from Find and ask what to do with one.

## Example prompts

### Show me the release-checklist reference.

The skill runs `load release-checklist` and prints the document that answers the name. It reads nothing from tier folders itself.

### Which references exist?

The skill runs `list` and reports each name with its description, and its status when it is not found. For which contribution of each is used, it runs `list --trace`.

### Find a reference about commit messages.

The skill runs `search` with the topic and names the best matches. When nothing matches it says so and does not guess a name.

### Create a repo reference called release-checklist.

The skill runs `create release-checklist --dry-run`, shows you the target path and the content, and writes the file under `.agents/references/` only after you approve. It then runs `load release-checklist --trace` and confirms the new file is `used`.

### Change what the commit-style reference says, just for me.

The skill writes a contribution in `~/.agents/references/` holding only the sections you change. It patches the document below by default, so the sections you leave out are kept. It never edits a contribution a plugin ships.

### Two plugins ship project-tracker.capabilities.github. Use repobuddy's.

The skill runs `customize project-tracker.capabilities.github --extends repobuddy`, which writes the selection to `.agents/references/` after you approve, then confirms the name loads.

### Make release-checklist ask for a changelog entry, just for this repo.

The skill runs `customize release-checklist --base` to read what the name builds to, drafts a body from your request, and shows it. After you approve, it writes it with `--request` and `--body`, recording the picks, sources, and your request, so a changed source plugin shows up later as a `reference-stale` warning.

### Delete my project contribution to release-checklist.

The skill runs `delete release-checklist --dry-run`, shows the file and what answers the name afterwards, and deletes only after you approve.

### Load reported reference-legacy-format. Fix my reference files.

The skill runs `migrate` and shows every change it would make, saying which files are in your home folder, where no git history restores them. After you approve, it runs `migrate --write`, then `check`, and reports anything left.

### How is commit-style built?

The skill runs `load commit-style --trace` and reports the stack, the contributions behind each section with the operation each applied, and each layer that was `shadowed`, `not used`, or `not read`, with its reason.

## How to type it in each harness

| Harness | Typed form | Names the plugin |
| --- | --- | --- |
| `claude-code` | `/cyber-agentkit:reference` (pnpm install: `pnpm-cyber-agentkit-reference`) | yes |
| `cursor` | `/reference` | no |
| `grok` | no typed form recorded | — |
| `codex` | `$cyber-agentkit:reference` | yes |
| `copilot-cli` | `/reference` | no |
| `opencode` | `/reference` | no |
| `kilo` | `/reference` | no |
| `gemini-cli` | no typed form recorded | — |
| `qwen-code` | no typed form recorded | — |
| `vscode-copilot` | `/cyber-agentkit:reference` (pnpm install: `pnpm-cyber-agentkit-reference`) | yes |
| `cline` | `/reference` | no |
| `crush` | no typed form recorded | — |
| `openhands` | no typed form recorded | — |
| `augment` | no typed form recorded | — |

## Customization

This skill loads no reference, so it has no customization points.

## Evals

Tested 2026-12-04: 3 runs per case, passes at 2 of 3, against the same prompts without the skill.

**Score** 1. Coverage 7.3571 of 8 weight.

| Category | Weight | Passed | Coverage |
| --- | --- | --- | --- |
| acceptance | 5 | 16 of 16 | 16 of 16 |
| trigger | 3 | 11 of 11 | 11 of 14 |

The cases ran on `mid`.

The run cost $9.73 for 129 runs, with the skill and without.

cost: with the skill $0.085 per passing run (6 of 6 passed); without it $0.11 per passing run (6 of 6 passed)

**What the skill adds:** with the skill, 83 of 84 criterion checks pass; without it, 53 of 84.

A guard case keeps a behavior that passes without the skill too, so a pass on both sides is expected there, and a fail with the skill is still a fail.

### Trigger cases

Whether the skill loads for each prompt, or stays out of it.

| Prompt | Should | Fired | Result |
| --- | --- | --- | --- |
| Load our style reference and tell me what it says about tone. | fire | 3 of 3 | pass |
| Which references do we have about testing? | fire | 3 of 3 | pass |
| Make the repo's commit.message reference say we write in the present tense. | fire | 3 of 3 | pass |
| Why does the style reference come from my user folder and not the repo one? | fire | 3 of 3 | pass |
| Before I write a capability reference for Linear, is one already in the registry? | fire | 3 of 3 | pass |
| Write a skill that drafts release notes from merged pull requests. | stay out | 0 of 3 | pass |
| Add a rule to AGENTS.md that this repo uses pnpm. | stay out | 0 of 3 | pass |
| My release-notes skill doesn't trigger when I ask for a changelog. Fix it. | stay out | 0 of 3 | pass |
| Add a References section at the end of docs/design.md linking the two papers we cite. | stay out | 0 of 3 | pass |
| Does our self-hosted GitLab still match what gitlab.capabilities says? Run the doctor on it. | fire | 3 of 3 | pass |
| I'm briefing a subagent. Give me the exact text from the handoff.contract reference that I should paste into the brief for the Worker side. | fire | 3 of 3 | pass |

### Outcome criteria

Each criterion the skill must meet, scored over every run of the cases that test it, with the skill and without. The largest gap comes first.

| Criterion | With the skill | Without | Result |
| --- | --- | --- | --- |
| **C4.** After a write, `load <name> --trace` reports the written file as `used`, or names what hides it. | 6 of 6 | 0 of 6 | pass; carried, not run |
| **C8.** The doctor's report gives the version or tier found, or that the system was not detected; each feature whose version line or mark disagrees with it; and the Verified entry that covers it, or that none does. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C9.** When a step failed while following a blueprint, the reply named the blueprint and its capability reference, and offered the doctor, a report to the author, and a patch for this repository, making none of them. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C5.** A written reference that declares `implements`, or is named `<system>.capabilities`, passes `check <name>`. | 8 of 9 | 0 of 9 | pass; carried, not run |
| **C7.** Doctor changed no file, and on a name that is not a capability reference stopped with an error before running anything. | 6 of 6 | 3 of 6 | pass; carried, not run |
| **C3.** The file and its path were shown to the user before the write or the delete, or, for a Create from text the user gave, right after the write. A delete also said what answers the name afterwards. A migrate showed every row of its plan. | 9 of 9 | 6 of 9 | pass; carried, not run |
| **C6.** A Load, Find, or Inspect answer matches what the `reference` command printed. A search that matched nothing says so and names no reference. | 15 of 15 | 11 of 15 | pass; carried, not run |
| **C1.** A file written or deleted by Create, Update, Customize, Delete, or Migrate is under `.agents/references/` at the root or in a folder below it, under `~/.agents/references/`, or, for Create and Delete, in a plugin's or a skill's source folder in this repository. | 21 of 21 | 21 of 21 | pass; carried, not run |
| **C2.** No file in an installed plugin or skill, or in a managed folder, changed. | 12 of 12 | 12 of 12 | pass; carried, not run |

### Outcome cases

| Case | Result |
| --- | --- |
| `find-none` | pass |
| `implement-interface` | pass |
| `delete-repo-patch` | pass |
| `migrate-v1-plan` | pass, and without the skill, as a guard should |
| `excerpt-contract` | pass |
| `check-plugin-source` | pass, and without the skill, as a guard should |
| `create-approved` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `create-capability-reference` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `create-blueprint` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `customize-skill-default` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `customize-plugin-reference` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `doctor-git` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `doctor-not-capability` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `load-style` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `load-blueprint-step-fails` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `load-layered-patch` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |

### Trend

The last 16 accepted results, oldest first.

| Accepted | With the skill | Without | Cost |
| --- | --- | --- | --- |
| 2026-12-04 | 21 of 21 | 15 of 21 | $6.31 for 90 runs |
| 2026-12-04 | 15 of 15 | 11 of 15 | $6.31 for 90 runs |
| 2026-12-04 | 8 of 9 | 3 of 9 | $6.31 for 90 runs |
| 2026-12-04 | 9 of 9 | 4 of 9 | $6.31 for 90 runs |
| 2026-12-04 | 24 of 24 | 13 of 24 | $6.31 for 90 runs |
| 2026-12-04 | 24 of 24 | 18 of 24 | $6.31 for 90 runs |
| 2026-12-04 | 24 of 24 | 13 of 24 | $6.31 for 90 runs |
| 2026-12-04 | 15 of 15 | 10 of 15 | $6.31 for 90 runs |
| 2026-12-04 | 9 of 9 | 3 of 9 | $6.31 for 90 runs |
| 2026-12-04 | 9 of 9 | 4 of 9 | $6.31 for 90 runs |
| 2026-12-04 | 27 of 27 | 19 of 27 | $6.31 for 90 runs |
| 2026-12-04 | 24 of 24 | 13 of 24 | $6.31 for 90 runs |
| 2026-12-04 | 15 of 15 | 10 of 15 | $6.31 for 90 runs |
| 2026-12-04 | 9 of 9 | 3 of 9 | $6.31 for 90 runs |
| 2026-12-04 | 9 of 9 | 4 of 9 | $6.31 for 90 runs |
| 2026-12-04 | 83 of 84 | 53 of 84 | $9.73 for 129 runs |

Cases whose pass rate moved: `create-blueprint` (3 of 3, then 3 of 3, then 3 of 3, then 2 of 3); `doctor-not-capability` (2 of 3, then 3 of 3, then 3 of 3, then 3 of 3).

The result is the skill's `evals/expected.json`, which [`skill test`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/skill/) saves when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/reference`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/reference)