# What skill testing is

> What testing a skill means, what its eval cases check, how one run is judged against a run without the skill, and where to read next.

Testing a skill means running it. `skill check` reads a skill's files and decides what a script can decide. It
never starts a model. `skill test` does: it gives the skill a request, lets a model carry it out, and grades what came
back. Those runs are the skill's **evals**.

`skill check` also reads the skill's own scripts. It warns when one names a path that holds on one machine only, such as
`/home/<user>`, `/Users/<user>`, `/mnt/c`, or `C:\Windows` (`POR-1`), or makes an
[effect the skill does not declare](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1033/skill-testing/cases/#declare-a-skills-effects) (`EFF-3`).

```text
/skill test release-notes
```

## What a test answers

A skill's instructions make a model do something. A test asks two questions of that behavior:

- **Does the skill fire?** Given a request a user could type, does the harness load the skill, and does it leave the
  skill alone for a request that belongs to another job?
- **Does it do the job?** Given a folder of files and a request, does the model's work meet each of the skill's
  `## Done when` criteria?

A model gives a different answer each time, so a case runs several times, 3 by default. A criterion passes when it
passes in at least `threshold` of those runs. With no `threshold` set, that is more than half of them: 2 of 3, or 3 of 5.

## Evals, checks, and ordinary tests

Three things are easy to confuse:

- An **eval** is one model run of the skill on a case.
- A **check** grades that run. It is deterministic (`script`, `regex`, `contains`, `file-exists`, and similar) or a
  `judge`, a model that decides a statement.
- An **ordinary test** belongs to the project's own test suite.

A deterministic check does not replace the eval. It grades the same run, and it removes the grader's variation, not the
run's. When a program does the same thing every time, such as a bundled script that parses a file, give it an
ordinary test and leave it out of the evals. The evals check only what the instructions make the model do: whether it
triggers, what it does, and what it reports.

## Against a run without the skill

Every outcome case is compared with runs without the skill. Those runs are the **baseline**. A later test reuses them
while nothing they depend on has changed.
A criterion that the baseline passes as often as the skill does shows nothing the skill adds, so the test warns about
it. [Results](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1033/skill-testing/results/#what-a-result-holds) says what the warning is called and
[When a case fails](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1033/skill-testing/failures/#a-case-that-passes-without-the-skill) what to do about it.

## What a test leaves behind

A test saves its result locally, under `.agents/skill-design/results/<skill>/`, and the results folder ignores itself,
so it never reaches version control. The team's record is the **expected result**, kept in the skill's own `evals/`
folder and committed with it. A later test runs only the cases whose inputs changed since their expected entry, and
compares them with it.

## Where to read next

The pages of this section follow the order a skill's author needs them:

| Page | Answers |
| --- | --- |
| [Writing eval cases](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1033/skill-testing/cases/) | `evals.yaml`, trigger and outcome cases, checks, setup scripts, stubs, and scopes |
| [How a test runs](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1033/skill-testing/runs/) | What each run starts with, the baseline, containment, models, harnesses, and the budget |
| [Results and the expected result](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1033/skill-testing/results/) | The saved result, which cases run, and how an accepted result becomes the record |
| [When a case fails](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1033/skill-testing/failures/) | Triage, known failures, attested passes, labeled replies, and reporting results in docs |
| [The skill test commands](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1033/skill-testing/command/) | Every subcommand a test uses, what it writes, and its exit codes |

The [`skill` skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1033/packages/cyber-agentkit/skills/skill/) runs the commands for you. Type `/skill test`
to start it. When cyber-agentkit is installed as a Claude Code plugin, the command is `/cyber-agentkit:skill`.