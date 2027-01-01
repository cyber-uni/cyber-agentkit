# Instruction or verification (January 2027)

## Question

When does a rule belong in a skill's instruction, and when in a verification step run on the finished work by separate subagents that each grade one aspect?

Asked in [cyber-agentkit#684](https://github.com/cyber-uni/cyber-agentkit/issues/684).

## Scope

In scope: rules in skills and instruction files for coding agents, and four places a rule can live: the instruction, a gate before an action, a script after the work, and a model grader after the work.

Out of scope: how to word a rule, how evals are ordered and scored (see [eval-system-priority](../eval-system-priority/conclusion.md)), and building any of this.

## How it was done

Every source in `evidence.md` was opened and read on 2027-01-01. For the long papers that means the abstract, the results used here, and the limits. Claims from search results alone were left out. No agent runs were made. The cost example is arithmetic on published prices.

## Findings

### Does the number of rules matter?

Mostly yes in tests made for the purpose, and no in two tests inside coding agents.

| Study | Setting | Result |
| --- | --- | --- |
| E01 | 500 keyword rules in one report | The best model followed 68% at 500. Some models held until a threshold and then fell. |
| E01 | Up to 10 text or 6 code rules, 10 models | Following fell steadily with the count. |
| E02 | 1 to 20 rules stacked | .96 with one rule. At 20, between .200 and .604 by model. Part of the fall comes from rules that conflict. |
| E02 | 10 to 160 rules, 5 models | No reply met every rule from 80 rules on. |
| E03 | Claude Code files of 25 to 500 lines | No detectable effect on one simple rule. |
| E03 | 0 to 50 rules on SWE-bench tasks | Task success stayed stable. |

The two groups measure different things. The first asks for every rule at once in one reply. In the second, most of the rules do not apply at a given moment, or the measure is task success. A skill is closer to the second group when it loads only what the current step needs, and closer to the first when it ends in one document that has to meet 30 rules at once.

So the lever is how many rules apply at the same time, not how long the file is. That is our inference. Loading a reference only for its step is then a cheaper first move than a grader. The studies of loading on demand agree in part: it helps with large skills, and gains little for short ones that are always needed (E05).

### How often is a told rule followed?

A study of 2,053 real instructions from project files found a mean compliance of 59.8%, with 54.4% of them followed in every commit they applied to and 37.3% in none (E04). Of the instructions that leave something to check in the files, 62.9% could be turned into scripts. Another benchmark found between 72.1% and 85.9% by model, and 3.6 to 7.4 points less when a rule went against the model's default (E04).

Two points follow. "Told" is not "done", so a rule that matters needs some check. And the split between always and never means the rules to move can be found by measuring, rule by rule, instead of by guessing.

Only 12% of the rules in one corpus oblige or forbid an action at all (E04). The rest describe the project or the process. Those cannot move to a check, since there is nothing to check.

### Gates and scripts

- ContextCov turned project rules into executable checks and reached 88.3% compliance, against 67.0% for the prompt alone and 50.3% for a model that reflected on the work over five rounds (E06).
- Runtime contracts blocked violations during the run, with none in 104 runs. Without rules, between 21% and 55% of runs had one. Prompted rules removed every edit to protected test files in one study, but not recursive deletes. Checks after generation repaired edits but could not undo commands already run (E07).
- The gap between enforcement and prompting in that paper's last study was 17 points and not significant (p = 0.12). The gap to having no rules was.
- In a security operations case, the same policy text in the prompt moved two vendors' models in opposite directions. A script that checked the plan removed 466 forbidden actions without losing any needed one (E08).
- When the facts needed to apply a rule were not in view, putting the policy in the prompt cut violations from 95.3% to 40.7%, with a range from 25% to 85% by model (E08). The check has to hold the facts as well as the rule.

### Independent review

One study compared 17 ways to add verification to coding agents (E09). Telling the agent to verify gave small gains that depended on the model. Gates at the end gave larger ones, at up to 1.60 to 1.76 times the cost for the designs that reject unfinished work. An independent critic gave 5.9 to 9.5 points on Terminal-Bench at 1.13 to 1.25 times the cost, and 3.9 to 6.6 on SWE-bench at 1.00 to 1.04 times. The measure was whether the task succeeded, and the critics were general, not one per aspect.

Independence seems to be what matters. With the same policy and checklist, a separate verifier helped more than the worker checking itself (E10). Anthropic reports that agents praise their own work, that a separate evaluator is still generous, and that it is far easier to tune it to be strict than to make the worker strict (E16).

What the critic's report says also matters. In math problems, stating each verdict plainly lowered wrongly accepted answers by 10.7 points compared with showing scores (E11).

### How reliable is a single-aspect grader?

The evidence for splitting by aspect is mixed.

- For: on agentic coding runs, each judge tested lost accuracy, often by double digits, once one call held four or five rubrics (E13). Anthropic's parallelization advice and its eval guide say the same (E16).
- Against: on deep-research reports, the same study found small and mixed changes (E13). In a study of expert-graded answers, judging one criterion at a time ranked first, but the gain was not significant, and it used about three times the input tokens (E12). Anthropic's research system did better with one judge (E16).

Whether split or not, model graders share these weaknesses:

- **They are lenient.** Nearly all errors in E12 were false passes.
- **They can have no signal.** Four security agents labelled 48.5% of paired samples correctly, which is chance. They flagged most of the code that had already been fixed (E14).
- **Their errors agree.** Two models that were both wrong gave the same wrong answer about 60% of the time (E15). Votes from one model therefore add less than they seem to.
- **Combining can help recall.** Joining several reviews raised a code review F1 score by up to 43.67% (E15), while in E14 joining raised true and false alarms alike.

Compared with a told rule, then: a told rule is followed 60 to 86% of the time on average. No study gives a matching figure for one rule checked by one grader and then repaired. Any claim that the grader is better has to be measured per rule.

### What a move costs

An example with Anthropic's published ratios (E17): a cache write costs 1.25 times the input price, a cache read 0.1 times, and, for the model on the price row read, output 5 times.

- **Keep the rules in the instruction.** S tokens of rules over 50 model turns cost S x (1.25 + 49 x 0.1), or 6.15 S.
- **Move them to one grader on the same model.** The grader reads 6,000 tokens of work and writes 500: 6,000 + 5 x 500 = 8,500. Its own rules, system prompt, and the repair round come on top.
- **Break-even.** S is about 1,400 tokens for each grader.

At roughly 40 tokens a rule, that is about 35 rules per grader. A grader for three or four rules costs more than telling the worker. A cheaper grader model lowers the number, and a longer run lowers it too, while a larger piece of work raises it. The assumptions are ours, and only the ratios are sourced.

Parallel graders each read the same work again. One study writes the run down once as a short ledger and lets each check read that, for 4.9 times fewer tokens over eight policies (E10).

### When a rule is missed

Cost of a miss decides more than any rate. For a style slip, one missed in ten is fine, and a grader, or nothing, will do. For a deleted folder, no rate is good enough, and only a gate before the action helps. That is why D2 comes before the others.

## What this means for skills

These are notes for the owner to weigh. Nothing here has been built or decided.

### Design

- Write each rule with where it is decided: a gate, a script, the worker, or a grader. This repository already does this for its skill checks, where each check is a `script` or a `read` check. The `read` checks of a skill the session wrote already go to a fresh subagent.
- Keep in the instruction: goal, order of steps, choices, boundaries, and the names of the aspects graded.
- Before a grader, try the cheaper moves: drop the rule, script it, or load it only for the step it serves.
- Group graders by what they have to read, not one per rule. An aspect with a few related rules keeps each judgement focused and shares the cost of reading.

### Checking

- Give a grader the work and its aspect, not the worker's reasoning. Let it answer "unknown" (E16), and ask for a quote or a line for each finding.
- Ask for faults against the stated rules only. A reviewer asked to find problems will find some.
- Allow one repair round, then report what is left. This limit is our inference from the cost of repeated rounds.
- Use a different model for a second opinion where one is wanted, since same-model votes agree in error.

### Evals

- Seed known faults, and measure both what the grader misses and what it flags wrongly. A grader that has never failed anything has not been tested.
- Test the whole path: worker, grader, and repair. A grader that is right but whose findings are ignored changes nothing.
- To decide on a move, compare three versions of a skill on the same cases: rule told, rule graded, and both. Record whether the rule is met at the end, task success, tokens, and time. Start with the rules that evals show as missed.

### A first experiment

Take one skill that ends in a written result and has at least ten judgement rules. Measure each rule as it is now. Rules met in every run stay or are dropped. For the rest, compare told, graded, and both, with five runs per case. This needs paid runs, so it is a proposal and was not done.

## What would change the answer

A direct comparison, ours or published. If graded rules are met no more often than told rules, D6 should fall away, and graders should be kept for second opinions on costly work.
