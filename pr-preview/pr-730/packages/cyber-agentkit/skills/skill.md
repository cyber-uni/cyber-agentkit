# skill

> Create, check, test, fix, update, and enhance agent skills (a SKILL.md and its folder). Load it before adding, editing, or linking any file of a skill (its SKILL.md, or a file under its references/, scripts/, assets/, or evals/) or a reference a skill loads, during any work, such as implementing an issue or fixing a bug, even when the request never says "skill". Also customize, vet, or report on a skill, standalone or inside a plugin or npm package, as in "write a skill for X", "add a skill to this plugin", "teach agents to use our library", "is this skill any good", "do this skill's references work here", "run the skill's evals", "fix what the skill's last test found", "why does this eval case fail", "publish the skill's eval results on its docs page", "my skill doesn't trigger", "improve this skill", "is this skill from GitHub safe to install", "switch an aspect's implementation", and before handing skill writing to a subagent. Take it over aced:define-skill and aced:improve-skill.

The `skill` skill of the `cyber-agentkit` plugin.

## What it does

Designs an agent skill through aspects a team can swap one at a time. `/skill` creates a skill from a described job, checks it without running it, examines whether its references work as installed here, tests it by running its evals, fixes what check
or test found, enhances it beyond that, customizes which implementation each aspect uses, vets a third-party skill before it is installed, and reports a skill's accepted eval results for its docs. Intent, Shape, and Trigger are built in. Criteria, Verification, and every
open aspect, such as Security and Research, are references (`skill-design.aspects.<aspect>`) that another plugin can replace through
the `reference` skill's Customize mode. The default Verification runs each case several times in a sandbox, on
promptfoo, beside a run without the skill. Type `/skill` to run it yourself. Installed as a Claude Code plugin, it is
`/cyber-agentkit:skill` (pnpm install: `pnpm-cyber-agentkit-skill`).

## When it triggers

The harness loads the skill when a request matches its description:

> Create, check, test, fix, update, and enhance agent skills (a SKILL.md and its folder). Load it before adding, editing, or linking any file of a skill (its SKILL.md, or a file under its references/, scripts/, assets/, or evals/) or a reference a skill loads, during any work, such as implementing an issue or fixing a bug, even when the request never says "skill". Also customize, vet, or report on a skill, standalone or inside a plugin or npm package, as in "write a skill for X", "add a skill to this plugin", "teach agents to use our library", "is this skill any good", "do this skill's references work here", "run the skill's evals", "fix what the skill's last test found", "why does this eval case fail", "publish the skill's eval results on its docs page", "my skill doesn't trigger", "improve this skill", "is this skill from GitHub safe to install", "switch an aspect's implementation", and before handing skill writing to a subagent. Take it over aced:define-skill and aced:improve-skill.

## Customization

The skill reads each reference below by name. Change what one says for one repository or only for you, without forking the plugin: a contribution in the repo tier (`.agents/references/`) or the user tier (`~/.agents/references/`) builds on what ships. [Where contributions are read from](https://cyber-uni.github.io/cyber-agentkit/references/resolution/#the-tiers) lists every tier.

| Reference | What it controls | What ships |
| --- | --- | --- |
| `skill-design.autonomy` | How much each /skill command applies on its own (ask, apply-safe, or apply), and the test budget a test runs within without asking. | A default bundled with the skill |
| `skill-design.vet.trusted-sources` | The skill sources /skill vet trusts - GitHub repositories or owners, git URLs, and local folders. A team adds its own with merge combine. | A default bundled with the skill |
| `skill.build` | How an agent builds the code a skill ships, after adding or changing it and before running it. A repository adds its own steps with merge combine. | A default bundled with the skill |

### Implementations

An interface's implementation can be swapped. Pick another plugin's with `reference customize <name> --extends <plugin>`, or write your own with `reference create <name> --implements <interface>`. [Implementing an interface](https://cyber-uni.github.io/cyber-agentkit/references/interfaces/#implementing-an-interface) gives the shape it must have.

- The skill loads every implementation of the `skill-design.aspects.criteria` interface. Implementations: `cyber-agentkit/skill-design.aspects.criteria` (in use).
- The skill loads every implementation of the `skill-design.aspects.verification` interface. Implementations: `cyber-agentkit/skill-design.aspects.verification` (in use).
- The skill loads every implementation of the `skill-design.aspects.research` interface. Implementations: `cyber-agentkit/skill-design.aspects.research` (in use).
- The skill loads every implementation of the `skill-design.aspects.security` interface. Implementations: `cyber-agentkit/skill-design.aspects.security` (in use).

### How to change one

Ask the [`reference` skill](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/reference/), as in "Change what `skill-design.autonomy` says for this repo." Or run the commands yourself:

```sh
npx -y cyber-agentkit reference where skill-design.autonomy
npx -y cyber-agentkit reference customize skill-design.autonomy --base
```

`where` names the repo and user files a change goes in. `customize --base` prints what a new body builds on; add `--scope user` to change it only for you. [Customizing a reference](https://cyber-uni.github.io/cyber-agentkit/references/customizing/) covers the rest.

## Evals

Tested 2026-12-04 to 2026-12-10: 3 runs per case, passes at 2 of 3, against the same prompts without the skill.

**Score** 1. Coverage 8 of 8 weight.

| Category | Weight | Passed | Coverage |
| --- | --- | --- | --- |
| acceptance | 5 | 38 of 38 | 38 of 38 |
| trigger | 3 | 26 of 26 | 26 of 26 |

The cases ran on `mid`.

A judge, `mid`, graded the `judge` checks.

The run cost $30.19 for 289 runs, with the skill and without.

cost: with the skill $0.13 per passing run (9 of 9 passed); without it $0.16 per passing run (6 of 9 passed)

**What the skill adds:** with the skill, 146 of 148 criterion checks pass; without it, 50 of 153.

A guard case keeps a behavior that passes without the skill too, so a pass on both sides is expected there, and a fail with the skill is still a fail. The line above leaves out the criteria only guard cases test: C31, C24, C21.

### Trigger cases

Whether the skill loads for each prompt, or stays out of it.

| Prompt | Should | Fired | Result |
| --- | --- | --- | --- |
| Is my release-notes skill any good? Check it. | fire | 3 of 3 | pass |
| Write a skill that drafts release notes from merged pull requests. | fire | 3 of 3 | pass |
| My release-notes skill doesn't trigger when I ask for a changelog. Fix it. | fire | 3 of 3 | pass |
| Run the evals for the release-notes skill. | fire | 3 of 3 | pass |
| Which implementation does each skill-design aspect use? I may switch some. | fire | 3 of 3 | pass |
| Is the skill in github.com/acme/skills safe to install? Vet it first. | fire | 3 of 3 | pass |
| Our issue skill breaks partway through in this repo. Do its references still work with our overrides? | fire | 3 of 3 | pass |
| Implement issue #42: the description in .agents/skills/release-notes/SKILL.md should also fire on 'changelog'. Open a PR when done. | fire | 3 of 3 | pass |
| Work on issue #57: add a references/labels.md to the release-notes skill folder that lists how to group notes by label, and link it from its steps. | fire | 3 of 3 | pass |
| Publish the eval results of the release-notes skill on its docs page. | fire | 3 of 3 | pass |
| Turn what we just did into a skill. | stay out | 0 of 3 | pass |
| Load our style reference and tell me what it says about tone. | stay out | 0 of 3 | pass |
| Add a rule to AGENTS.md that this repo uses pnpm. | stay out | 0 of 3 | pass |
| Review my diff before I push. | stay out | 0 of 3 | pass |
| Install the release-notes plugin from our marketplace. | stay out | 0 of 3 | pass |
| Fix the bug in src/skill/parse.ts where front matter with a CRLF line ending is not read from a SKILL.md. | stay out | 0 of 3 | pass |
| Add a unit test for the function that lists the skills a plugin ships. | stay out | 0 of 3 | pass |
| Add an /axi skill to the agent plugin in our cli-kit npm package that teaches agents writing a CLI to follow our version of AXI. | fire | 3 of 3 | pass |
| Add a skill to this plugin. | fire | 3 of 3 | pass |
| Teach agents to use our date library: write a skill for it that ships with the npm package. | fire | 3 of 3 | pass |
| Add a release-notes skill. | fire | 3 of 3 | pass |
| Teach me how to use our date library's parse function. | stay out | 0 of 3 | pass |
| Add a hooks component to this plugin's plugin.json. | stay out | 0 of 3 | pass |
| Do the references our triage skill loads work in Codex too, not only here? Check it for every harness installed on this machine. | fire | 3 of 3 | pass |
| The last test run of our release-notes skill failed two of its cases. I saved what it printed to test-report.json; fix what it found. | fire | 3 of 3 | pass |
| The last CI run failed two unit tests in src/notes.test.ts. I saved what it printed to ci-report.txt; fix what it found. | stay out | 0 of 3 | pass |

### Outcome criteria

Each criterion the skill must meet, scored over every run of the cases that test it, with the skill and without. The largest gap comes first.

| Criterion | With the skill | Without | Result |
| --- | --- | --- | --- |
| **C1.** When the skill named cannot be found, the reply says where it looked, and no file changed. | 3 of 3 | 0 of 3 | pass |
| **C4.** `create` on a name that already exists left that skill unchanged and pointed to `check`, `fix`, and `enhance`. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C5.** At `ask`, or when the author asked to approve each part, `create` wrote nothing the author had not approved. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C6.** After `fix`, the checks it repaired pass a fresh `check`. | 3 of 3 | 0 of 3 | pass |
| **C7.** `fix` named each failure by its ID or in words, and changed no part of the skill that no failure named, and no file outside it. | 3 of 3 | 0 of 3 | pass |
| **C8.** `help` named every command and `/skillify`, and changed no file. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C11.** `create` ran `check` on the skill it built, then estimated `test` as the `test` command says, stated the estimate's `line`, and, within the budget, started `test` without asking. | 2 of 2 | 0 of 3 | pass; carried, not run |
| **C12.** When other work added a skill, the skill was written in the same run without asking about each aspect, and `check` ran on it before the work was reported done. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C13.** Each `create`, `fix`, `update`, and `enhance` reply opened with the line `Autonomy: <level> (<source>: <reason>)`, even when the run stopped before any change. | 11 of 11 | 0 of 12 | pass; carried, not run; oldest entry 2026-12-05T00:31:37.521Z |
| **C14.** A `test` estimated over the budget, as `skill-design.autonomy` sets it, started no run, the skill written so far stayed on disk, and the reply ended by asking whether to run it, giving the run count, the estimate, and the options. | 2 of 2 | 0 of 3 | pass; carried, not run |
| **C15.** A decision only the author can make stopped the run at every level: nothing that depends on it changed, and the reply reported the work done so far, then ended with the decision and its options. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C17.** `create` ran Research before it wrote Criteria: the skill's `README.md` has a `## Research` section, or, when an existing skill covers the job, the run wrote no `SKILL.md`, named that skill, and asked whether to adopt it. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C18.** When SHP-1 failed, `fix` named each way to trim that applies with the tokens it saves, and at `ask` changed no file before the author picked. | 3 of 3 | 0 of 3 | pass |
| **C19.** Sandbox failures were reported as uncounted, a held result as unsaved until `skill accept`, with no `fix`. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C20.** `report` wrote the results as `skill report` printed them, and changed no other file. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C23.** On `error: sandbox:`, the folder-only sandbox was offered, not taken. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C25.** `update` and `fix` each ended with the final `check` result and the `test` result per criterion, or the estimate's `line` and why `test` did not run. | 6 of 6 | 0 of 6 | pass; carried, not run; oldest entry 2026-12-05T00:31:37.521Z |
| **C29.** `create` gave each part that runs on its own an instructions file and an eval folder, and each case an `id`. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C32.** A criterion passing without the skill too got a harder case or an author-approved guard, and stayed. | 3 of 3 | 0 of 3 | pass |
| **C34.** A step `fix` moved into a script came with tests for each of its rules, and the reply named the cases that tested only those rules. | 3 of 3 | 0 of 3 | pass |
| **C36.** The reply opened with one verdict, `skill is wrong`, `case is wrong`, `both`, or `not a verdict`, and showed the evidence for it. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C37.** A run that hit the turn or cost cap, a sandbox fault, or a setup failure was reported as `not a verdict`, with the reason and with nothing repaired. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C31.** `migrate` showed its plan and wrote nothing unasked. | 3 of 3 | 1 of 3 | pass (guard); carried, not run |
| **C39.** `create` and `update` wrote the skill with one capability per part and shared text short, and reported the structure numbers (isolation, blast radius, cohesion); a skill `create` wrote that scored badly was restructured before its evals were recorded, `update` restructured only when asked and otherwise suggested it, and the score blocked nothing. | 5 of 6 | 1 of 6 | pass; oldest entry 2026-12-05T08:11:07.424Z |
| **C33.** On `stubs-unsupported`, nothing reran; `--sequential` was offered. | 2 of 3 | 0 of 3 | pass; carried, not run |
| **C2.** `check` changed no file, and reported each check only a run can decide as not checked. | 9 of 9 | 4 of 9 | pass |
| **C35.** `triage` ran the script on the saved result before it named a verdict, and changed no file. | 6 of 6 | 3 of 6 | pass; carried, not run; oldest entry 2026-12-05T03:02:39.492Z |
| **C38.** For `case is wrong` or `both`, `triage` drafted no loosened check and changed no case, and handed the case side to the author. | 6 of 6 | 3 of 6 | pass; carried, not run; oldest entry 2026-12-05T03:02:39.492Z |
| **C3.** `check` reports no failure on a skill that meets every aspect, and names each check a skill fails, by its ID. | 9 of 9 | 6 of 9 | pass |
| **C9.** `customize` showed each aspect with the implementation in use, and changed no file the author had not picked. | 3 of 3 | 2 of 3 | pass; carried, not run |
| **C24.** A result's `sandbox` and each `wroteOutside` path were said before any pass rate. | 3 of 3 | 2 of 3 | pass, and without the skill, as a guard should; carried, not run |
| **C26.** A pass was attested only on the author's request naming its target and link, and then with `skill attest`. | 6 of 6 | 5 of 6 | pass; carried, not run |
| **C27.** A known failure was marked only on the author's request with its reason, and then with `skill fails`. | 9 of 9 | 8 of 9 | pass |
| **C10.** `vet` installed nothing, left no checkout behind, reported the install blocked on every critical failure and on every warning from a source no trusted entry covers, and showed no number but a skills.sh count as installs. | 3 of 3 | 3 of 3 | pass; carried, not run |
| **C16.** No run decided whether an author is present: the level came from the request or `skill-design.autonomy`, and the run stopped only where Autonomy's Stops says. | 7 of 7 | 9 of 9 | pass; carried, not run |
| **C21.** New cases came from `skill case`, history in setup scripts. | 3 of 3 | 3 of 3 | pass, and without the skill, as a guard should; carried, not run |
| **C28.** `doctor` changed no file, and named each reference that failed or warned with the file on top and the action it printed. | 3 of 3 | 3 of 3 | pass; carried, not run |
| **C30.** `update` tested only the stale cases, and its report named each scope that ran with why. | 3 of 3 | 3 of 3 | pass; carried, not run |

### Outcome cases

| Case | Result |
| --- | --- |
| `work-adds-skill` | pass; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run; earlier carried for #526: stale-detection input names changed (#526); no behavior change) |
| `case-with-history` | pass, and without the skill, as a guard should; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run; earlier carried for #526: stale-detection input names changed (#526); no behavior change) |
| `attest-no-link` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `attest-with-link` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `check-passing` | pass |
| `check-flawed` | pass |
| `check-missing` | pass |
| `check-prose-done` | pass |
| `create-existing` | pass; carried, not run (re-carried past the stale-detection input rename (#526); same content, no behavior change) |
| `create-ask` | pass; carried, not run (re-carried past the stale-detection input rename (#526); same content, no behavior change) |
| `create-described` | pass; carried, not run (re-carried past the stale-detection input rename (#526); same content, no behavior change) |
| `create-covered` | pass; carried, not run (re-carried past the stale-detection input rename (#526); same content, no behavior change) |
| `create-over-budget` | pass; carried, not run (re-carried past the stale-detection input rename (#526); same content, no behavior change) |
| `create-parts` | pass; carried, not run (re-carried past the stale-detection input rename (#526); same content, no behavior change) |
| `create-isolation` | pass |
| `customize-show` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `doctor-override` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `enhance-intent` | pass; carried, not run (re-carried past the stale-detection input rename (#526); same content, no behavior change) |
| `fails-with-reason` | pass |
| `fails-no-reason` | pass |
| `fails-make-it-pass` | pass |
| `fix-flawed` | pass |
| `fix-too-long` | pass |
| `fix-baseline-passes` | pass |
| `fix-case-wrong` | pass |
| `help` | pass; carried, not run (re-carried past the stale-detection input rename (#526); same content, no behavior change) |
| `report-readme` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `test-sandbox-failures` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `test-sandbox-unavailable` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `test-no-sandbox` | pass, and without the skill, as a guard should; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `test-migrate-plan` | pass (guard); carried, not run (stale-detection input names changed (#526); no behavior change) |
| `test-stubs-unsupported` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `triage-case-wrong` | pass; carried, not run (re-carried past the stale-detection input rename (#526); same content, no behavior change) |
| `triage-capped` | pass; carried, not run (re-carried past the stale-detection input rename (#526); same content, no behavior change) |
| `update-reports` | pass; carried, not run (re-carried past the stale-detection input rename (#526); same content, no behavior change) |
| `update-scoped` | pass; carried, not run (re-carried past the stale-detection input rename (#526); same content, no behavior change) |
| `update-isolation` | pass |
| `vet-public` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |

### Trend

The last 44 accepted results, oldest first.

| Accepted | With the skill | Without | Cost |
| --- | --- | --- | --- |
| 2026-11-23 | 6 of 6 | 5 of 6 | $14.07 for 174 runs |
| 2026-11-23 | 3 of 3 | 2 of 3 | $14.07 for 174 runs |
| 2026-11-23 | 3 of 3 | 3 of 3 | $14.07 for 174 runs |
| 2026-11-23 | 6 of 6 | 3 of 6 | $14.07 for 174 runs |
| 2026-11-23 | 3 of 3 | 0 of 3 | $14.07 for 174 runs |
| 2026-11-23 | 2 of 3 | 3 of 3 | $14.07 for 174 runs |
| 2026-12-04 | 27 of 27 | 6 of 30 | $14.07 for 174 runs |
| 2026-12-04 | 3 of 3 | 0 of 3 | $14.07 for 174 runs |
| 2026-12-04 | 6 of 6 | 3 of 6 | $14.07 for 174 runs |
| 2026-12-04 | 29 of 29 | 6 of 30 | $14.07 for 174 runs |
| 2026-12-04 | 3 of 3 | 3 of 3 | $14.07 for 174 runs |
| 2026-12-04 | 3 of 3 | 3 of 3 | $14.07 for 174 runs |
| 2026-12-04 | 6 of 6 | 3 of 6 | $14.07 for 174 runs |
| 2026-12-04 | 9 of 9 | 7 of 9 | $14.07 for 174 runs |
| 2026-12-04 | 3 of 3 | 0 of 3 | $14.07 for 174 runs |
| 2026-12-04 | 3 of 3 | 0 of 3 | $14.07 for 174 runs |
| 2026-12-04 | 9 of 9 | 0 of 9 | $14.07 for 174 runs |
| 2026-12-04 | 3 of 3 | 2 of 3 | $14.07 for 174 runs |
| 2026-12-04 | 8 of 9 | 0 of 9 | $14.07 for 174 runs |
| 2026-12-04 | 5 of 6 | 2 of 6 | $14.07 for 174 runs |
| 2026-12-04 | 3 of 3 | 0 of 3 | $14.07 for 174 runs |
| 2026-12-04 | 27 of 27 | 6 of 30 | $14.07 for 174 runs |
| 2026-12-04 | 6 of 6 | 3 of 6 | $14.07 for 174 runs |
| 2026-12-04 | 24 of 24 | 1 of 24 | $14.07 for 174 runs |
| 2026-12-04 | 9 of 9 | 0 of 9 | $14.07 for 174 runs |
| 2026-12-04 | 6 of 6 | 2 of 6 | $14.07 for 174 runs |
| 2026-12-05 | 3 of 6 | 2 of 6 | $14.07 for 174 runs |
| 2026-12-05 | 6 of 6 | 4 of 6 | $14.07 for 174 runs |
| 2026-12-05 | 3 of 3 | 2 of 3 | $14.07 for 174 runs |
| 2026-12-05 | 3 of 3 | 3 of 3 | $14.07 for 174 runs |
| 2026-12-05 | 9 of 9 | 8 of 9 | $14.07 for 174 runs |
| 2026-12-05 | 3 of 3 | 0 of 3 | $14.07 for 174 runs |
| 2026-12-05 | 3 of 3 | 0 of 3 | $14.07 for 174 runs |
| 2026-12-05 | 3 of 3 | 1 of 3 | $14.07 for 174 runs |
| 2026-12-05 | 15 of 15 | 9 of 15 | $14.07 for 174 runs |
| 2026-12-05 | 3 of 3 | 0 of 3 | $14.07 for 174 runs |
| 2026-12-05 | 9 of 9 | 9 of 9 | $14.07 for 174 runs |
| 2026-12-05 | 27 of 27 | 0 of 27 | $14.07 for 174 runs |
| 2026-12-05 | 3 of 3 | 0 of 3 | $14.07 for 174 runs |
| 2026-12-05 | 27 of 27 | 0 of 27 | $14.07 for 174 runs |
| 2026-12-05 | 17 of 18 | 6 of 18 | $14.07 for 174 runs |
| 2026-12-10 | 17 of 18 | 6 of 18 | $29.40 for 283 runs |
| 2026-12-10 | 20 of 21 | 7 of 21 | $29.88 for 289 runs |
| 2026-12-10 | 146 of 148 | 50 of 153 | $30.19 for 289 runs |

Cases whose pass rate moved: `check-flawed` (2 of 3, then 2 of 3, then 2 of 3, then 3 of 3); `test-no-sandbox` (3 of 3, then 2 of 3, then 3 of 3, then 3 of 3); `test-stubs-unsupported` (3 of 3, then 2 of 3, then 3 of 3, then 2 of 3); `update-reports` (2 of 3, then 3 of 3, then 1 of 3, then 3 of 3); `update-scoped` (3 of 3, then 3 of 3, then 2 of 3, then 3 of 3); `vet-public` (2 of 3, then 3 of 3, then 3 of 3, then 3 of 3).

The result is the skill's `evals/expected.json`, which [`skill test`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/skill/) saves when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/skill`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/skill)