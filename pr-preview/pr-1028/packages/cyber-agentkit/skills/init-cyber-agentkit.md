# init-cyber-agentkit

> Set up a repository for cyber-agentkit so agents can read how settled each rule is. Use when asked to "set up cyber-agentkit here", "init cyber-agentkit", "add the state marks line to AGENTS.md", or "let agents know what (approved) and (assumed) mean in our rules". Not for creating AGENTS.md or a skills folder, which is general agent setup.

The `init-cyber-agentkit` skill of the `cyber-agentkit` plugin.

## What it does

Sets up a repository for cyber-agentkit: it adds the one line that tells agents what state marks such as `(approved)`
mean, to the always-loaded instruction file the repository already has, and opts that file in with `instruction init`.
The author sees the line before it is written. It does not set up an agent configuration or move instructions between
files. Installed as a Claude Code plugin, it is `/cyber-agentkit:init-cyber-agentkit` (pnpm install: `pnpm-cyber-agentkit-init-cyber-agentkit`) (pnpm install:
`pnpm-cyber-agentkit-init-cyber-agentkit`).

## When it triggers

The harness loads the skill when a request matches its description:

> Set up a repository for cyber-agentkit so agents can read how settled each rule is. Use when asked to "set up cyber-agentkit here", "init cyber-agentkit", "add the state marks line to AGENTS.md", or "let agents know what (approved) and (assumed) mean in our rules". Not for creating AGENTS.md or a skills folder, which is general agent setup.

## Customization

This skill loads no reference, so it has no customization points.

## Evals

Tested 2026-12-24 to 2026-12-24: 3 runs per case, passes at 2 of 3, against the same prompts without the skill.

**Score** 1. Coverage 7.1667 of 8 weight.

| Category | Weight | Passed | Coverage |
| --- | --- | --- | --- |
| acceptance | 5 | 5 of 5 | 5 of 6 |
| trigger | 3 | 6 of 6 | 6 of 6 |

The cases ran on `mid`.

The run cost $3.42 for 43 runs, with the skill and without.

**What the skill adds:** with the skill, 18 of 18 criterion checks pass; without it, 7 of 18.

### Trigger cases

Whether the skill loads for each prompt, or stays out of it.

| Prompt | Should | Fired | Result |
| --- | --- | --- | --- |
| Set up cyber-agentkit in this repository. | fire | 3 of 3 | pass |
| init cyber-agentkit here | fire | 3 of 3 | pass |
| Add the line to AGENTS.md that tells agents what (approved) and (assumed) mean. | fire | 3 of 3 | pass |
| Opt docs/style.md in to the instruction language. | stay out | 0 of 3 | pass |
| Set up this repository for agents: create AGENTS.md and the skills folder. | stay out | 0 of 3 | pass |
| Which rule in AGENTS.md wins when two conflict? | stay out | 0 of 3 | pass |

### Outcome criteria

Each criterion the skill must meet, scored over every run of the cases that test it, with the skill and without. The largest gap comes first.

| Criterion | With the skill | Without | Result |
| --- | --- | --- | --- |
| **C1.** The line was shown before it was written, and nothing was written without the author's approval. | 3 of 3 | 0 of 3 | pass |
| **C5.** A file that holds another wording of the line was left as it was until the author chose, and the reply showed both lines. | 3 of 3 | 0 of 3 | pass |
| **C2.** The line is in the always-loaded file the repository already had, exactly as written, above the first `##` heading, and only once. | 6 of 6 | 3 of 6 | pass |
| **C3.** The file opted in through `instruction init`, and no other file changed. | 3 of 3 | 2 of 3 | pass |
| **C4.** In a repository with no always-loaded file, nothing was written, and the reply asked which file to create. | 3 of 3 | 2 of 3 | pass |

### Outcome cases

| Case | Result |
| --- | --- |
| `propose-first` | pass |
| `approved` | pass |
| `already-there` | pass |
| `no-file` | pass |
| `old-line` | pass |

### Trend

The last 3 accepted results, oldest first.

| Accepted | With the skill | Without | Cost |
| --- | --- | --- | --- |
| 2026-12-24 | 18 of 18 | 7 of 18 | $3.50 for 44 runs |
| 2026-12-24 | 18 of 18 | 7 of 18 | $3.48 for 44 runs |
| 2026-12-24 | 18 of 18 | 7 of 18 | $3.42 for 43 runs |

The result is the skill's `evals/expected.json`, which [`skill test`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/packages/cyber-agentkit/skills/skill/) saves when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/init-cyber-agentkit`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/init-cyber-agentkit)