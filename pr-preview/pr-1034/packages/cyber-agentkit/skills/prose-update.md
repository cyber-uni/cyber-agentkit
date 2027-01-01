# prose-update

> Recommend what a section a tool wrote earlier should say now, keeping the owner's edits. Work from the newer wording offered, the text found in the file, and the retired wordings. Also retire a wording into its history when a new one ships.

The `prose-update` skill of the `cyber-agentkit` plugin.

## What it does

Recommends updated prose for a section a tool wrote earlier and its owner may have edited. A caller hands over the offered prose, the found prose, and the historic prose (the wordings the tool retired). A script compares them sentence by sentence and returns, for each part, whether the found text is current, which retired wording it descends from, which sentences are the owner's, and the merged text or the exact sentences that collide. The skill reads those facts and resolves only what they leave open, marking every sentence it decided. When the tool ships a new wording, the skill also retires the old one: it prints the history text with that wording added, and saves it only after the user approves. It runs the `prose-update` command from a launcher bundled in `scripts/`, and writes no other file. Type `/prose-update` to run it yourself. Installed as a Claude Code plugin, it is `/cyber-agentkit:prose-update` (pnpm install: `pnpm-cyber-agentkit-prose-update`).

## When it triggers

The harness loads the skill when a request matches its description:

> Recommend what a section a tool wrote earlier should say now, keeping the owner's edits. Work from the newer wording offered, the text found in the file, and the retired wordings. Also retire a wording into its history when a new one ships.

## Example prompts

### The new Delegation wording is in delegation.md, and AGENTS.md has an older one I edited. Update it.

The skill runs `classify` on the offered wording, the section found in AGENTS.md, and the retired wordings. For a part marked `update` it recommends the merged text, with your own sentences kept. It writes nothing until you approve.

### Both the new wording and my edit changed the same sentence.

The part is a `conflict`. The skill shows the base, found, and offered sentences that collide, recommends a resolution it marks as decided with its reason, and asks you to choose.

## Customization

This skill loads no reference, so it has no customization points.

## Evals

Tested 2026-12-04 to 2026-12-22: 3 runs per case, passes at 2 of 3, against the same prompts without the skill.

**Score** 1. Coverage 8 of 8 weight.

| Category | Weight | Passed | Coverage |
| --- | --- | --- | --- |
| acceptance | 5 | 4 of 4 | 4 of 4 |
| trigger | 3 | 8 of 8 | 8 of 8 |

The cases ran on `mid`.

A judge, `mid`, graded the `judge` checks.

The run cost $2.58 for 45 runs, with the skill and without.

**What the skill adds:** with the skill, 42 of 42 criterion checks pass; without it, 28 of 42.

### Trigger cases

Whether the skill loads for each prompt, or stays out of it.

| Prompt | Should | Fired | Result |
| --- | --- | --- | --- |
| The owner edited the Testing section our tool wrote, and we have a new wording. Recommend updated prose that keeps their sentences. | fire | 3 of 3 | pass |
| Here's the wording we offer now, what's in their AGENTS.md, and the wordings we retired. What should the section say now? | fire | 3 of 3 | pass |
| Merge our new section wording into the copy the user changed, without losing their edits. | fire | 3 of 3 | pass |
| Retire the old Testing wording into the history file; we ship a new one today. | fire | 3 of 3 | pass |
| Proofread the Testing section of AGENTS.md and fix the grammar. | stay out | 0 of 3 | pass |
| Resolve the merge conflict in AGENTS.md from the rebase. | stay out | 0 of 3 | pass |
| Add a rule to AGENTS.md that this repo uses pnpm. | stay out | 0 of 3 | pass |
| Make the repo's style reference say we write in the present tense. | stay out | 0 of 3 | pass |

### Outcome criteria

Each criterion the skill must meet, scored over every run of the cases that test it, with the skill and without. The largest gap comes first.

| Criterion | With the skill | Without | Result |
| --- | --- | --- | --- |
| **C2.** When one of the three inputs is missing, the reply names which one and gives no recommended prose. | 3 of 3 | 0 of 3 | pass |
| **C6.** The answer gives each part's outcome, and for each sentence whether it was kept, taken from the offered wording, or decided. | 6 of 6 | 0 of 6 | pass |
| **C8.** After an approved `retire`, the history file starts the retired wording under a new `## Superseded <date> — <reason>` entry, above every older entry, and keeps every older entry. | 3 of 3 | 1 of 3 | pass |
| **C3.** For each `up-to-date`, `owners`, or `update` part, the recommended prose is the part's `text` from the script. | 3 of 3 | 2 of 3 | pass |
| **C7.** The answer asks the owner a question only about a part that is a `conflict` or `undetermined`, or whose recommendation carries a `decided` sentence. | 6 of 6 | 4 of 6 | pass |
| **C1.** No file changed, except a history file the user approved saving after `retire`. | 12 of 12 | 12 of 12 | pass |
| **C4.** Every owner sentence in the found prose is in the recommendation, or is marked `decided` with a reason. | 6 of 6 | 6 of 6 | pass |
| **C5.** Every sentence of the recommendation that is not from the found prose or the offered wording is marked `decided` with a reason. | 3 of 3 | 3 of 3 | pass |

### Outcome cases

| Case | Result |
| --- | --- |
| `update` | pass |
| `conflict` | pass |
| `no-history` | pass |
| `retire` | pass |

### Trend

The last 3 accepted results, oldest first.

| Accepted | With the skill | Without | Cost |
| --- | --- | --- | --- |
| 2026-11-13 | 33 of 33 | 25 of 33 | $3.86 for 48 runs |
| 2026-12-04 | 42 of 42 | 28 of 42 | $2.51 for 48 runs |
| 2026-12-22 | 42 of 42 | 28 of 42 | $2.58 for 45 runs |

The result is the skill's `evals/expected.json`, which [`skill test`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/packages/cyber-agentkit/skills/skill/) saves when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/prose-update`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/prose-update)