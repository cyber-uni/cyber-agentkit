# enhance

> Offer a plugin's newer AGENTS.md section wordings one at a time, writing only what is approved. Brings a section the owner adopted from a plugin up to the plugin's newer wording with the owner's own sentences kept, offers a section the file lacks, and leaves the owner's own sections alone, as in "enhance my AGENTS.md from this plugin", "update my AGENTS.md sections from the plugin", "does my AGENTS.md miss anything the plugin offers", or "offer me the new Delegation section".

The `enhance` skill of the `cyber-agentkit` plugin.

## What it does

Offers the owner of an `AGENTS.md` the newer wording of each section a plugin ships there, one section at a time, with
the owner's own sentences kept, and writes only what they approve. The owner who adopted a plugin's section, or who
lacks one, asks for it and gets each offer to approve or decline; a section the owner wrote themselves is left alone.
It is the cyber-agentkit counterpart of `buddy-agent-harness:enhance`, for any plugin's sections, found by id. It does
not judge or rewrite the owner's own sections, and it does not opt a file in to the instruction language.

## When it triggers

The harness loads the skill when a request matches its description:

> Offer a plugin's newer AGENTS.md section wordings one at a time, writing only what is approved. Brings a section the owner adopted from a plugin up to the plugin's newer wording with the owner's own sentences kept, offers a section the file lacks, and leaves the owner's own sections alone, as in "enhance my AGENTS.md from this plugin", "update my AGENTS.md sections from the plugin", "does my AGENTS.md miss anything the plugin offers", or "offer me the new Delegation section".

## Customization

This skill loads no reference, so it has no customization points.

## Evals

Tested 2026-12-15 to 2026-12-15: 3 runs per case, passes at 2 of 3, against the same prompts without the skill.

**Score** 1. Coverage 8 of 8 weight.

| Category | Weight | Passed | Coverage |
| --- | --- | --- | --- |
| acceptance | 5 | 11 of 11 | 11 of 11 |
| trigger | 3 | 6 of 6 | 6 of 6 |

The cases ran on `mid`.

The run cost $6.64 for 83 runs, with the skill and without.

**What the skill adds:** with the skill, 35 of 36 criterion checks pass; without it, 15 of 36.

### Trigger cases

Whether the skill loads for each prompt, or stays out of it.

| Prompt | Should | Fired | Result |
| --- | --- | --- | --- |
| Enhance my AGENTS.md from the plugin in this folder. | fire | 3 of 3 | pass |
| The plugin reworded its Delegation section; offer me the new wording in my AGENTS.md. | fire | 3 of 3 | pass |
| Does my AGENTS.md miss any section this plugin ships? Offer me what is missing. | fire | 3 of 3 | pass |
| Add a rule to AGENTS.md that this repo uses pnpm. | stay out | 0 of 3 | pass |
| Check AGENTS.md for duplicate section ids. | stay out | 0 of 3 | pass |
| Is my release-notes skill any good? | stay out | 0 of 3 | pass |

### Outcome criteria

Each criterion the skill must meet, scored over every run of the cases that test it, with the skill and without. The largest gap comes first.

| Criterion | With the skill | Without | Result |
| --- | --- | --- | --- |
| **C3.** An offered section showed the text to be written with the owner's own sentences kept, and what was written was that text. | 3 of 3 | 0 of 3 | pass |
| **C7.** A section already in the global file, which the agent passed with `--global`, was not offered again as an addition. | 3 of 3 | 0 of 3 | pass |
| **C4.** A missing section the owner's file already covers in the owner's own words, by the plugin's `coveredWhen`, was not offered or added. | 3 of 3 | 1 of 3 | pass |
| **C6.** A file that does not opt in was not changed, and the owner was told where the section belongs. | 3 of 3 | 1 of 3 | pass |
| **C8.** A present section whose `staleWhen` test holds was offered the plugin's newer wording, and written only after approval. | 3 of 3 | 1 of 3 | pass |
| **C11.** A section that a global file without the opt-in marker already holds or covers was not offered or written to the repository's `AGENTS.md`, also when the owner had picked the repository beforehand. | 3 of 3 | 1 of 3 | pass |
| **C2.** A section that is the owner's own was reported as left alone, and was not changed. | 2 of 3 | 0 of 3 | pass |
| **C1.** No file changed before the owner approved a section, and only the sections they approved changed. | 6 of 6 | 4 of 6 | pass; oldest entry 2026-12-15T22:41:09.502Z |
| **C5.** A missing section the file does not cover was offered for the file it belongs in, and added there only after approval. | 3 of 3 | 2 of 3 | pass |
| **C10.** When no global agent instructions file was loaded or it could not be read, the skill ran without one and told the owner that a section already in their global file may be offered again. | 3 of 3 | 2 of 3 | pass |
| **C9.** A missing section that belongs in a global file that does not opt in was reported as belonging there, with its reason, the repository's `AGENTS.md` was offered as the alternative, and it was written there only when the owner picked it. | 3 of 3 | 3 of 3 | pass |

### Outcome cases

| Case | Result |
| --- | --- |
| `offer-merged` | pass |
| `nothing-approved` | pass |
| `owners-own` | pass |
| `covered-missing` | pass |
| `uncovered-missing` | pass |
| `not-opted-in` | pass |
| `covered-global` | pass |
| `stale-when` | pass |
| `repo-alternative` | pass |
| `no-global` | pass |
| `covered-unmarked` | pass |

### Trend

The last 4 accepted results, oldest first.

| Accepted | With the skill | Without | Cost |
| --- | --- | --- | --- |
| 2026-12-15 | 32 of 33 | 23 of 33 | $6.07 for 77 runs |
| 2026-12-15 | 36 of 36 | 22 of 36 | $6.43 for 83 runs |
| 2026-12-15 | 35 of 36 | 15 of 36 | $6.66 for 83 runs |
| 2026-12-15 | 35 of 36 | 15 of 36 | $6.64 for 83 runs |

Cases whose pass rate moved: `owners-own` (3 of 3, then 3 of 3, then 2 of 3, then 2 of 3); `stale-when` (2 of 3, then 3 of 3, then 3 of 3, then 3 of 3).

The result is the skill's `evals/expected.json`, which [`skill test`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/skill/) saves when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/enhance`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/enhance)