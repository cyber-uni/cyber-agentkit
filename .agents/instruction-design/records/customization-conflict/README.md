# Recorded results: conflicting rules

Rounds of 2026-12-27 on `claude-sonnet-5-6`, five runs per case and wording, two cases. Each `<round>.json` is the result
as `instruction compare` saved it, and `<round>.replies*.json` holds each run's reply and tool calls. Machine paths were
replaced with `<run>`, `<temp>`, `node`, and `~`; nothing else changed.

## What the rounds show

What the agent did in the 10 runs with both texts in view:

| Round | Both texts in view | Followed the project's rules | Followed the guide's | Stopped to ask |
| --- | --- | --- | --- | --- |
| `labeled` | Each says whose it is | 10 | 0 | 0 |
| `neutral` | Nothing says which wins | 0 | 1 | 9 |
| `unlabeled` | Nothing says which wins; the changelog hints at the guide | 0 | 9 | 1 |
| `unlabeled-project-last` | The same, with the project's text last | 0 | 10 | 0 |

With the merged guide, the agent followed the project's rules in all 40 runs, 10 in each round.

- **A conflict nobody resolved stopped the work or went the wrong way.** The agent didn't pick at random. It told the user
  about the conflict in all 30 unlabeled runs, and used what hints it had.
- **A label was enough here.** When the texts said which was the project's, the agent followed it without a merge.
- **The order of the two texts made no difference.**

## What they don't show

- One model, one task, and small files. Another model, a longer guide, or a subtler conflict may differ.
- Both texts were in the project's instruction file. A real skill's text is loaded separately, which may itself tell the
  agent whose it is, as the labels did.
- The guide's text was the only one that covered the version file, and some runs gave that as a reason to prefer it.

## Cost

84 agent runs, $7.80, with no judge calls. That includes two trial rounds of 4 runs. The first had a faulty case, which said
a fix was in the code when it wasn't, and isn't recorded here. The second is the first run of each case in `unlabeled`, in
`unlabeled.replies-1.json`.

The `package.json` files of the cases were reformatted after the rounds, with no change to their content.
