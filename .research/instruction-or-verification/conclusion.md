# Instruction or verification

## Last updated

January 2027

## Question

For each rule of a skill, when does it belong in the instruction the working agent reads, and when in a check run afterwards, such as a subagent that grades one aspect of the finished work?

## Verdict

Most rules are not a choice between the two. Sort each rule by what happens if it is missed and by what it takes to see the miss:

1. A rule about an action that cannot be undone goes in a gate that runs before the action. A later check finds the damage but cannot undo it (E07).
2. A rule a script can decide goes in a script. Scripts did best in the one study that compared a script, the prompt alone, and a model critic (E06), and fixed what prompting could not in two others (E07, E08).
3. A rule that shapes the approach, or that is costly to redo, stays in the instruction.
4. A rule that needs judgement, can be seen in the finished work, and is cheap to repair can move to a grader. This is the only group where the issue's idea applies.

No study was found that moves the same rule from an instruction to a single-aspect grader and compares the two. The case for group 4 is put together from three separate results. Following falls as the number of simultaneous rules grows, in most studies (E01, E02). Agents follow about 60% of real project instructions when only told (E04). And an independent reviewer finds misses that the worker does not see in its own work (E09, E10). Each has evidence against it.

A single-aspect grader is not a reliable gate by itself. Model graders are mostly too lenient, so they miss real faults (E12). On some tasks they are no better than chance (E14), and several graders on the same model make the same mistakes (E15). Splitting a check by aspect helps most when the work is a long agent run, and little or not at all when it is a short text (E13). Use a grader to find things to fix. Do not take its pass as proof.

Moving rules to graders rarely saves money. It adds a call that reads the work from the start, while an instruction is read from cache at a tenth of the price (E17). On the example in `topic.md`, one grader pays for itself only when it takes about 1,400 tokens of rules out of the worker's context. What the move can buy is quality on rules the worker tends to miss.

## How to decide, rule by rule

Ask in order, and stop at the first yes.

| Id | Question | Then | Confidence |
| --- | --- | --- | --- |
| D1 | Does the agent already do this without being told? Remove the rule and run the evals. | Drop it. | Medium |
| D2 | Would a miss do harm that cannot be undone: delete, publish, send, spend, leak? | Block it before the action, with a permission or a hook. Also tell the agent, in one line, so it plans around the block. | High |
| D3 | Can a script decide it from the files or the command? | Write the script, lint rule, or test. Tell the agent the command to run, not each rule. | High |
| D4 | Does it change which approach the agent takes, or would a late finding mean redoing most of the work? | Instruction. | Medium (inference) |
| D5 | Does deciding it need something only the worker sees, such as the conversation or why a choice was made? | Instruction. Ask the worker to report it if a check must see it. | Medium |
| D6 | Can a reader judge it from the finished work, and is the fix local? | Grader, one aspect each. Leave the goal in the instruction in one line. | Medium (inference) |
| D7 | None of these? | The rule is probably too vague to follow or to check. Reword it, or drop it. | Low (inference) |

Then ask whether the rule needs both places. It does when it goes against the model's habit (such rules were followed 3.6 to 7.4 points less, E04), or when evals show it is missed and a miss is costly.

Two rules keep the split honest:

- **The worker knows what it will be graded on.** Anthropic says that everything a grader checks should be clear from the task (E16). A rule found only in the grader turns into rework on every run. One line naming the aspect is enough.
- **A rule has one home.** The instruction names the aspect and points to it, and the grader holds the detail. Otherwise the two copies drift.

## Trade-offs

| | In the instruction | In a script or gate | In a single-aspect grader |
| --- | --- | --- | --- |
| Context of the worker | Every rule, every run | None, apart from its error messages | One line per aspect, plus the findings |
| Work quality | Guides the work from the start. Falls with many rules in most studies | Exact for what it covers | Finds misses after the fact. Lenient |
| Latency | None added | Seconds | One review and one repair round. Parallel graders take as long as the slowest |
| Model cost | Low, since it is cached | None | One more reading of the work per grader, plus the repair |
| A missed rule | Nobody notices | Caught, every time it applies | Often caught. A pass is weak evidence |
| A false alarm | None | Rare, and fixed once | Costs a repair round, and may make correct work worse |

## Confidence

Medium. D2 and D3 are well supported. D4, D6, and D7 are our inference from studies of neighbouring questions.

## Strongest support

- ContextCov: compliance of 88.3% with generated executable checks, 67.0% with the rules in the prompt only, and 50.3% with a model critic (E06). https://arxiv.org/abs/2603.00822
- Runtime contracts: no violations in 104 enforced runs. Checks after the work repaired edits but could not undo commands (E07). https://arxiv.org/abs/2611.19549
- "Rethinking Verification in Agent Harnesses": an independent critic gained 5.9 to 9.5 points on Terminal-Bench and 3.9 to 6.6 on SWE-bench, for at most 1.25 times the cost (E09). https://arxiv.org/abs/2610.34577
- RuVerBench: on agentic coding, judges lost accuracy once a call held four or five rubrics (E13). https://arxiv.org/abs/2606.29920

## Strongest counterevidence

- The same ContextCov result: a model critic did worse than simply telling the agent. Moving a rule from the instruction to a model grader can lower compliance.
- Rule count does not always matter. Claude Code showed no detectable effect of file size from 25 to 500 lines (E03), and another study found results stable from 0 to 50 rules (E03).
- Anthropic tried several judges, one per component, for its research system, and found one judge with one prompt the most consistent (E16). Its later eval guide recommends one isolated judge per dimension. Both come from the same vendor.
- One study of per-criterion judging found a gain too small to be significant, at about three times the input tokens (E12).
- Claude Code's current guide says that running out of context is rarely the problem now (E17), which weakens the context argument for moving rules out.

## Not supported

- That single-aspect graders can replace instructions in general.
- That adding graders keeps helping. Four critics gained 3.1 points over one, at 1.33 times the total cost (E09), and votes on the same model share their errors (E15).
- That an agent can grade its own work instead. Self-correction without outside feedback did not help on reasoning tasks (E10, older models), and an independent checker gained 12 points where the worker running the same checklist gained 4, on the one model tested (E10).

## Thin evidence

- No direct test of the move itself, and none on skills.
- Most critic studies measure whether the task succeeded, with general critics, not whether style or process rules were met.
- Latency was rarely reported.
- The harm from false alarms in a repair loop was measured only in other kinds of task (E11).

## Recheck triggers

- A study that compares the same rule told, graded, and both.
- Our own comparison on one skill, as sketched in `topic.md`.
- A new model generation. Anthropic found that an evaluator stopped paying off once the model could do the task alone (E16).
