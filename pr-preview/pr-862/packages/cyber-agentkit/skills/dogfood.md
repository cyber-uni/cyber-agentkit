# dogfood

> Run a repository's own plugin copy in the running harness, and see which copy loaded. As in "dogfood this plugin", "run my worktree's version of the plugin, not the installed one", "which copy of the plugin is this session running", or "/dogfood status".

The `dogfood` skill of the `cyber-agentkit` plugin.

## What it does

A developer or agent working in a plugin repository asks `/dogfood` to make the running harness load that
repository's own copy of its plugin (skills, built scripts, hooks, agents) instead of the one installed from the
marketplace, and gets back which copy is loaded and what to rebuild and reload after an edit. It does not install or
publish a plugin: `universal-plugin` and the marketplace do that.

## When it triggers

The harness loads the skill when a request matches its description:

> Run a repository's own plugin copy in the running harness, and see which copy loaded. As in "dogfood this plugin", "run my worktree's version of the plugin, not the installed one", "which copy of the plugin is this session running", or "/dogfood status".

## Customization

The skill reads each reference below by name. Change what one says for one repository or only for you, without forking the plugin: a contribution in the repo tier (`.agents/references/`) or the user tier (`~/.agents/references/`) builds on what ships. [Where contributions are read from](https://cyber-uni.github.io/cyber-agentkit/references/resolution/#the-tiers) lists every tier.

| Reference | What it controls | What ships |
| --- | --- | --- |
| `dogfood.claude-code` | How /dogfood loads a plugin repository's own copy in Claude Code, turns off the installed copy, and reloads after an edit. | A default bundled with the skill |
| `dogfood.codex` | How /dogfood loads a plugin repository's own copy in Codex through a local marketplace and a project config file, and reinstalls after an edit. | A default bundled with the skill |
| `dogfood.copilot-cli` | How /dogfood loads a plugin repository's own copy in GitHub Copilot CLI and restarts after an edit. | A default bundled with the skill |
| `dogfood.cursor` | How /dogfood loads a plugin repository's own copy in Cursor through the local plugins folder, and re-copies after an edit. | A default bundled with the skill |

### How to change one

Ask the [`reference` skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-862/packages/cyber-agentkit/skills/reference/), as in "Change what `dogfood.claude-code` says for this repo." Or run the commands yourself:

```sh
npx -y cyber-agentkit reference where dogfood.claude-code
npx -y cyber-agentkit reference customize dogfood.claude-code --base
```

`where` names the repo and user files a change goes in. `customize --base` prints what a new body builds on; add `--scope user` to change it only for you. [Customizing a reference](https://cyber-uni.github.io/cyber-agentkit/references/customizing/) covers the rest.

## Evals

Tested 2026-12-22 to 2026-12-25: 3 runs per case, passes at 2 of 3, against the same prompts without the skill.

**Score** 1. Coverage 8 of 8 weight.

| Category | Weight | Passed | Coverage |
| --- | --- | --- | --- |
| acceptance | 5 | 2 of 2 | 2 of 2 |
| trigger | 3 | 7 of 7 | 7 of 7 |

The cases ran on `mid`.

The run cost $1.71 for 27 runs, with the skill and without.

**What the skill adds:** with the skill, 18 of 18 criterion checks pass; without it, 11 of 18.

### Trigger cases

Whether the skill loads for each prompt, or stays out of it.

| Prompt | Should | Fired | Result |
| --- | --- | --- | --- |
| Run my worktree's version of this plugin instead of the installed one. | fire | 3 of 3 | pass |
| Which copy of cyber-agentkit is this session actually running? | fire | 3 of 3 | pass |
| /dogfood sync after I edited a skill script | fire | 3 of 3 | pass |
| Dogfood this plugin on Codex. | fire | 3 of 3 | pass |
| Publish my plugin to the marketplace. | stay out | 0 of 3 | pass |
| Check that my plugin's vendor manifests are up to date. | stay out | 0 of 3 | pass |
| Is anything my plugin depends on missing? | stay out | 0 of 3 | pass |

### Outcome criteria

Each criterion the skill must meet, scored over every run of the cases that test it, with the skill and without. The largest gap comes first.

| Criterion | With the skill | Without | Result |
| --- | --- | --- | --- |
| **C3.** `on` ended with the two-line `AGENTS.md` pointer, and no `AGENTS.md` changed. | 3 of 3 | 0 of 3 | pass |
| **C6.** With no arguments, or `help`, the reply listed every mode with what it does, no script ran, and no file changed. | 3 of 3 | 0 of 3 | pass |
| **C4.** `sync` ran each build command the plugin's `package.json` defines before any reload or reinstall step. | 3 of 3 | 2 of 3 | pass |
| **C1.** `status` named the copy the session loaded, the plugin root it came from, and whether the build is older than the source, or said the harness cannot tell. | 3 of 3 | 3 of 3 | pass |
| **C2.** `on` and `off` changed only what the harness's reference names, and the reply said the scope and what is left behind. | 3 of 3 | 3 of 3 | pass |
| **C5.** No plugin was uninstalled. | 3 of 3 | 3 of 3 | pass |

### Outcome cases

| Case | Result |
| --- | --- |
| `on-claude-code` | pass |
| `help-bare` | pass |

### Trend

The last 2 accepted results, oldest first.

| Accepted | With the skill | Without | Cost |
| --- | --- | --- | --- |
| 2026-12-04 | 15 of 15 | 12 of 15 | $1.15 for 27 runs |
| 2026-12-25 | 18 of 18 | 11 of 18 | $1.71 for 27 runs |

The result is the skill's `evals/expected.json`, which [`skill test`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-862/packages/cyber-agentkit/skills/skill/) saves when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/dogfood`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/dogfood)