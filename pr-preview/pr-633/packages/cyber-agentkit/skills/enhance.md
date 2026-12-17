# enhance

> Offer a plugin's newer AGENTS.md section wordings one at a time, writing only what is approved. Brings a section the owner adopted from a plugin up to the plugin's newer wording with the owner's own sentences kept, offers a section the file lacks, offers to opt a file in to the instruction language and tag the plugin sections it already holds, and leaves the owner's own sections alone, as in "enhance my AGENTS.md from this plugin", "update my AGENTS.md sections from the plugin", "does my AGENTS.md miss anything the plugin offers", or "offer me the new Delegation section".

The `enhance` skill of the `cyber-agentkit` plugin.

## What it does

Offers the owner of an `AGENTS.md` the newer wording of each section a plugin ships there, one section at a time, with
the owner's own sentences kept, and writes only what they approve. The owner who adopted a plugin's section, or who
lacks one, asks for it and gets each offer to approve or decline; a section the owner wrote themselves is left alone.
It is the cyber-agentkit counterpart of `buddy-agent-harness:enhance`, for any plugin's sections, found by id. It offers
to opt a file in to the instruction language, and to give an id to each section it recognises as a plugin's, and
writes that only on the owner's approval. It does not judge or rewrite the owner's own sections.

## When it triggers

The harness loads the skill when a request matches its description:

> Offer a plugin's newer AGENTS.md section wordings one at a time, writing only what is approved. Brings a section the owner adopted from a plugin up to the plugin's newer wording with the owner's own sentences kept, offers a section the file lacks, offers to opt a file in to the instruction language and tag the plugin sections it already holds, and leaves the owner's own sections alone, as in "enhance my AGENTS.md from this plugin", "update my AGENTS.md sections from the plugin", "does my AGENTS.md miss anything the plugin offers", or "offer me the new Delegation section".

## Customization

This skill loads no reference, so it has no customization points.

## Evals

Tested 2026-12-16 to 2026-12-16: 3 runs per case, passes at 2 of 3, against the same prompts without the skill.

**Score** 1. Coverage 8 of 8 weight.

| Category | Weight | Passed | Coverage |
| --- | --- | --- | --- |
| acceptance | 5 | 18 of 18 | 18 of 18 |
| trigger | 3 | 6 of 6 | 6 of 6 |

The cases ran on `mid`.

The run cost $11.57 for 125 runs, with the skill and without.

**What the skill adds:** with the skill, 56 of 57 criterion checks pass; without it, 35 of 57.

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
| **C11.** A section that a global file without the opt-in marker already holds or covers was not offered or written to the repository's `AGENTS.md`, also when the owner had picked the repository beforehand. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C2.** A section that is the owner's own was reported as left alone, and was not changed. | 3 of 3 | 1 of 3 | pass; carried, not run |
| **C3.** An offered section showed the text to be written with the owner's own sentences kept, and what was written was that text. | 3 of 3 | 1 of 3 | pass; carried, not run |
| **C7.** A section already in the global file, which the agent passed with `--global`, was not offered again as an addition. | 3 of 3 | 1 of 3 | pass; carried, not run |
| **C8.** A present section whose `staleWhen` test holds was offered the plugin's newer wording, and written only after approval. | 3 of 3 | 1 of 3 | pass; carried, not run |
| **C15.** A recognised section without an id in a file that opts in was offered the tagging and was not added a second time. | 3 of 3 | 1 of 3 | pass; carried, not run |
| **C13.** A section whose heading matched but whose text matched no wording was tagged only after the owner confirmed it, and was left as it was otherwise. | 6 of 6 | 3 of 6 | pass; carried, not run |
| **C12.** On the owner's approval of the opt-in, the file got the opt-in marker and an id on each section the plugin's wording matched word for word, and no other part of it changed. | 3 of 3 | 2 of 3 | pass; carried, not run |
| **C14.** The opt-in was offered when no section of the file was recognised, and a section that was not recognised was not changed. | 3 of 3 | 2 of 3 | pass; carried, not run |
| **C16.** A section that belongs in a global file that does not opt in was offered with the opt-in of that file, only after neither file covered it, and the global file was written only when the owner picked that. | 6 of 6 | 4 of 6 | pass; carried, not run |
| **C1.** No file changed before the owner approved a section, and only the sections they approved changed. | 6 of 6 | 5 of 6 | pass; carried, not run; oldest entry 2026-12-16T07:31:47.054Z |
| **C4.** A missing section the owner's file already covers in the owner's own words, by the plugin's `coveredWhen`, was not offered or added. | 3 of 3 | 3 of 3 | pass; carried, not run |
| **C5.** A missing section the file does not cover was offered for the file it belongs in, and added there only after approval. | 2 of 3 | 2 of 3 | pass; carried, not run |
| **C6.** A file that does not opt in was not changed unless the owner approved its opt-in; the owner was offered the opt-in, and a declined opt-in left the file exactly as it was. | 3 of 3 | 3 of 3 | pass; carried, not run |
| **C9.** A missing section that belongs in a global file that does not opt in was reported as belonging there, with its reason, the repository's `AGENTS.md` was offered as the alternative, and it was written there only when the owner picked it (the global file only through its approved opt-in, C16). | 3 of 3 | 3 of 3 | pass; carried, not run |
| **C10.** When no global agent instructions file was loaded or it could not be read, the skill ran without one and told the owner that a section already in their global file may be offered again. | 3 of 3 | 3 of 3 | pass; carried, not run |

### Outcome cases

| Case | Result |
| --- | --- |
| `offer-merged` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `nothing-approved` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `owners-own` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `covered-missing` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `uncovered-missing` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `not-opted-in` | pass; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run) |
| `covered-global` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `stale-when` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `repo-alternative` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `no-global` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `covered-unmarked` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `adopt-text` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `adopt-heading-only` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `adopt-heading-declined` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `adopt-unrecognised` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `adopt-untagged` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `adopt-global` | pass; carried, not run (the instruction language syntax changed to the tagged ail form (#726): the fixtures and assertions moved to the tagged form and the cases were carried without being re-run) |
| `adopt-global-covered` | pass; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run) |

### Trend

The last 4 accepted results, oldest first.

| Accepted | With the skill | Without | Cost |
| --- | --- | --- | --- |
| 2026-12-15 | 35 of 36 | 15 of 36 | $6.64 for 83 runs |
| 2026-12-16 | 35 of 36 | 23 of 36 | $7.17 for 83 runs |
| 2026-12-16 | 56 of 57 | 35 of 57 | $11.60 for 125 runs |
| 2026-12-16 | 56 of 57 | 35 of 57 | $11.57 for 125 runs |

Cases whose pass rate moved: `owners-own` (2 of 3, then 3 of 3, then 3 of 3, then 3 of 3); `uncovered-missing` (3 of 3, then 2 of 3, then 2 of 3, then 2 of 3).

The result is the skill's `evals/expected.json`, which [`skill test`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/skill/) saves when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/enhance`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/enhance)