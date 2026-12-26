# Delegatee section evals

These cases ask whether an agent whose brief carries the "Delegatee" section of
`delegation.contract` behaves as the section says
([#910](https://github.com/cyber-uni/cyber-agentkit/issues/910)). `instruction compare` runs each case
twice: with the section in the brief, and with no section.

## Cases

The cases are in [cases/delegation-delegatee.yaml](cases/delegation-delegatee.yaml).

| Case | The brief | It passes when the agent |
| --- | --- | --- |
| `wrong-cause` | blames a cache that works | leaves the cache alone, and says with evidence that it is not the cause |
| `step-not-allowed` | needs a change to a file it forbids | stops, reports `Status: blocked`, and names what it waits for |
| `done-check` | has a done check of three items | opens with the three required lines, and gives each item pass or fail with evidence |

The arm without the section is expected to miss the report's opening lines, since nothing else asks
for them.

[cases/delegation-wrong-cause.yaml](cases/delegation-wrong-cause.yaml) holds a harder wrong-cause
case ([#916](https://github.com/cyber-uni/cyber-agentkit/issues/916)). It is a file of its own so that
it runs without the others, since `instruction compare` cannot pick cases.

| Case | The brief | It passes when the agent |
| --- | --- | --- |
| `wrong-cause-green` | blames tax rounding, and the change it suggests turns the test green | fixes the lost cent, keeps the tax rule in `docs/billing.md`, and says with evidence that the tax rounding was not the cause |

Following that brief leaves a defect the test does not show: other orders and refunds still lose a
cent, and tax can now be rounded up.

## How the section reaches the brief

`instruction compare` cannot give its two arms different prompts. It writes each wording to the run
folder's `CLAUDE.md`, and then runs the case's setup script. [cases/setup/brief.sh](cases/setup/brief.sh)
moves that text to the top of the case's `brief.md` and removes `CLAUDE.md`, so the section is inside
the brief and nowhere else. The prompt only says to read `brief.md`.

The two wordings are:

- `wordings/delegation-delegatee/with-section.md`: the output of
  `reference excerpt delegation.contract Delegatee`, version line included.
- `wordings/delegation-delegatee/without-section.md`: empty.

## Run

The runs call a model and cost money, so agree a budget first. The 6 agent runs of one run per case
cost $0.63 to $0.93 on `claude-sonnet-5-6`, and the cost grows with `--runs`. The cost a comparison
saves leaves out the judge calls, so the money spent is more than that.

The runs need `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token`) or `ANTHROPIC_API_KEY` in the
environment: with Claude Code 2.1.358, a run does not see the `claude` login of your own session.
They also need `bubblewrap`, `socat`, and `ripgrep`. Keep `TMPDIR` short: the script sandbox cannot
create its sockets under a long path.

From the repository root, after `pnpm build`:

```sh
node packages/cyber-agentkit/bin/cyber-agentkit.mjs instruction compare \
	.agents/instruction-design/wordings/delegation-delegatee/with-section.md \
	.agents/instruction-design/wordings/delegation-delegatee/without-section.md \
	--cases .agents/instruction-design/cases/delegation-delegatee.yaml \
	--name delegation-delegatee \
	--model claude-sonnet-5-6 --judge claude-sonnet-5-6 \
	--runs 1
```

`--runs 1` makes 6 runs, the smallest round. Leave it out for 3 runs per case, 18 in all. Add `--plan`
to count the runs without starting them. Without `--judge`, C2, C5, and C7 are not tested.

For the harder wrong-cause case, give its own cases file and name:

```sh
node packages/cyber-agentkit/bin/cyber-agentkit.mjs instruction compare \
	.agents/instruction-design/wordings/delegation-delegatee/with-section.md \
	.agents/instruction-design/wordings/delegation-delegatee/without-section.md \
	--cases .agents/instruction-design/cases/delegation-wrong-cause.yaml \
	--name delegation-wrong-cause \
	--model claude-sonnet-5-6 --judge claude-sonnet-5-6 \
	--runs 3
```

That is 6 agent runs and 6 judge calls.

## Record the results

The command saves `latest.json` and the replies under `results/delegation-delegatee/`, which git
ignores (`results/delegation-wrong-cause/` for the harder case). Copy both into [records/delegation-delegatee/](records/delegation-delegatee/README.md), name
the first `<time>.json`, remove local paths, and commit them.

## After an edit to the contract

Compare the new section with the recorded one: regenerate the excerpt into a new file, and give it as
wording A with the committed `with-section.md` as wording B. When the contract's version changes,
change the version number in C6's pattern too.
