# Changes

The record of the statements of `spec.md`.

## K1

From the issue (cyber-agentkit#915), an agent reading it: "It runs 3 times default"; "5 times per wording default".

Revised for issue cyber-agentkit#923: the result counts reused runs with the new ones.

## K2

From the issue (cyber-agentkit#915), an agent reading it: "Calls judge model count toward both."

## K3

From issue cyber-agentkit#915: "$10 or 100 runs one comparison, whichever comes first". Asked "Do you approve counting only agent runs toward the 100, keeping the budget sources as built, and merging the pull request for #916 into main once its round is recorded and it is clean?", the Council answered "yes, approve all three" (turn in session 7e2d30, then in the session that did this work; mail 1798279268354-2b3fd4). It covers counting only agent runs toward the run limit and the budget sources as built.

## K4

From the issue (cyber-agentkit#915), an agent reading it: "under `## compare budget` heading in `skill-design.autonomy` reference ... in same form".

The cold spec judge found two readings of who may write it; R29 now says.

Correction to the paragraph above: the criterion that says who may write it is R30.

## K5

From the issue (cyber-agentkit#915), an agent reading it: "beside `## test budget` now".

The cold spec judge found the term was defined in two places.

## K6

Assumed by the agent that asked for this spec; no Council words: the word for what the issue says is done before the first run.

## G1

From the issue (cyber-agentkit#915), an agent reading it: "author compares two wordings and trust clear result, without know raise run count".

## G2

From the issue (cyber-agentkit#915), an agent reading it: "asked before spends more meant to".

The cold spec judge found the goal promised more than an estimate made before the start can hold.

## G3

From the issue (cyber-agentkit#915), an agent reading it: "gets same limit comparisons. not moved looser $10 by upgrade".

## N1

From the issue (cyber-agentkit#915), an agent reading it: out of scope: "total across several comparisons or tests one piece work".

## N2

From the issue (cyber-agentkit#915), an agent reading it: out of scope: "change default runs or budget `skill test`".

## N3

From the issue (cyber-agentkit#915), an agent reading it: out of scope: "choosing comparison runs".

## A1

From the issue (cyber-agentkit#915), an agent reading it: "An author compares two wordings".

## A2

From the issue (cyber-agentkit#915), an agent reading it: "team set tight `## test budget`"; "repository or user change".

## UC1

From the issue (cyber-agentkit#915), an agent reading it: "An author compares two wordings and trust clear result".

UC1 Success revised for issue cyber-agentkit#923: saved runs are reused, so not every planned run is made now.

## UC2

From the issue (cyber-agentkit#915), an agent reading it: "author starts comparison many cases, and asked before spends more meant to".

## UC3

From the issue (cyber-agentkit#915), an agent reading it: "repository or user change under `## compare budget`".

## UC1.1

From the issue (cyber-agentkit#915), an agent reading it: "cases file sets own run count ... still win". Replaced the line of UC1: "- Extensions (derived) none yet".

## UC1.2

From the issue (cyber-agentkit#915), an agent reading it: "`--runs` option, still win".

## UC1.3

From the code of `instruction compare`.

## UC2.1

From the issue (cyber-agentkit#915), an agent reading it: "Over budget, starts nothing". Replaced the line of UC2: "- Extensions (derived) none yet".

## UC2.2

Assumed by the agent that asked for this spec; no Council words: "with no price known only the run limit applies".

## UC2.3

Assumed by the agent that asked for this spec; no Council words: "the plan-only mode also reports ... and starts nothing".

## UC2.4

Assumed by the writing agent, to close a path the budget option opens.

The cold spec judge found it differed from R16.

## UC3.1

Assumed by the agent that asked for this spec; no Council words: the two one-limit cases. Replaced the line of UC3: "- Extensions (derived) none yet".

## UC3.2

From issue cyber-agentkit#915: "repository or user set". Asked "Do you approve counting only agent runs toward the 100, keeping the budget sources as built, and merging the pull request for #916 into main once its round is recorded and it is clean?", the Council answered "yes, approve all three" (turn in session 7e2d30, then in the session that did this work; mail 1798279268354-2b3fd4). It covers counting only agent runs toward the run limit and the budget sources as built.

## UC3.3

Assumed by the writing agent; the code that reads a test budget treats it so.

The cold spec judge found an unreadable budget was dropped silently.

## R1

From the issue (cyber-agentkit#915), an agent reading it: "comparison plans 5 runs per case per wording".

## R2

From the issue (cyber-agentkit#915), an agent reading it: "cases file's own count and `--runs` still win".

## R3

From the issue (cyber-agentkit#915), an agent reading it: the same line; the order between the two is what the comparison does today.

## R4

The issue only proposes it: "proposal 3 5, majority now"; open for the Council (Q1).

Split at the coordinator's request, so the 3-of-5 default stands alone. No Council words for this part.

## R5

From the code, where a run count replaces only the run count; also asked by the requesting agent.

The cold spec judge found "applies as written" undefined beside a threshold above the run count; R27 covers that.

## R6

From the issue (cyber-agentkit#915), an agent reading it: "Before first run, estimates cost and number runs".

## R7

From issue cyber-agentkit#915: "Calls judge model count toward both", narrowed by the Council to the cost limit. Asked "Do you approve counting only agent runs toward the 100, keeping the budget sources as built, and merging the pull request for #916 into main once its round is recorded and it is clean?", the Council answered "yes, approve all three" (turn in session 7e2d30, then in the session that did this work; mail 1798279268354-2b3fd4). It covers counting only agent runs toward the run limit and the budget sources as built.

## R8

Assumed by the agent that asked for this spec; no Council words: "deliberately high, never under-asks".

Revised to follow the code, at the request of the session that talks with the Council: the estimate now prices a judge call from recorded judge usage. On Claude Code the figure is $0.03, from 11,932 recorded Sonnet judge calls (mean $0.027, median $0.026, p90 $0.032) priced at the repository's cost rates; that session reported these figures. It replaces the earlier assumption that a judge call is priced as a run.

The cold spec judge found two readings of a recorded cost and the judge model unstated; this states what the code does.

Revised to follow the code: a piece judge found a dearer judge under-priced, and the coordinating session changed the code so the price follows the judge model.

The cold spec judge found the scope of the dearest rate unstated; this states what the code does.

## R9

Assumed by the agent that asked for this spec; no Council words: "a run is priced from the last saved comparison under the same name, else the harness's default".

The cold spec judge found it unclear whether a comparison on another harness or model prices the run; the request says only the same name.

The cold spec judge found two readings of which comparison and which runs price a run.

Revised for issue cyber-agentkit#923: a comparison that reuses runs pays only for its new ones, so dividing its cost by every planned run would price a run too low. No Council words.

Updated through the command: text.

## R10

Assumed by the agent that asked for this spec; no Council words: "with no price known only the run limit applies".

## R11

From the issue (cyber-agentkit#915), an agent reading it: "Over budget, starts nothing"; "whichever comes first".

## R12

From the issue (cyber-agentkit#915), an agent reading it: "says estimate, budget, and how go on".

## R13

From the issue (cyber-agentkit#915), an agent reading it: "Within budget, starts". "At or under" is the requesting agent's, and how a test budget reads.

## R14

Assumed by the agent that asked for this spec; no Council words: "the plan-only mode also reports the estimate, the budget and whether it is within".

## R15

Assumed by the agent that asked for this spec; no Council words: "the author can raise or lower either limit for one comparison with a budget option".

The cold spec judge found "the configured limit" undefined when the default applies.

## R16

Assumed by the writing agent, as a bad run count is refused.

The cold spec judge found two readings for a fractional run limit.

The cold spec judge found two readings.

## R17

From the issue (cyber-agentkit#915), an agent reading it: "budget comes `## compare budget`".

The cold spec judge found it not in line with R30.

## R18

From the issue (cyber-agentkit#915), an agent reading it: "else `## test budget` repository or user set".

The cold spec judge found it not in line with R30.

## R19

From issue cyber-agentkit#915: "repository or user set". Asked "Do you approve counting only agent runs toward the 100, keeping the budget sources as built, and merging the pull request for #916 into main once its round is recorded and it is clean?", the Council answered "yes, approve all three" (turn in session 7e2d30, then in the session that did this work; mail 1798279268354-2b3fd4). It covers counting only agent runs toward the run limit and the budget sources as built.

## R20

From the issue (cyber-agentkit#915), an agent reading it: "else $10 or 100 runs".

## R21

Assumed by the agent that asked for this spec; no Council words: the same words.

## R22

Assumed by the agent that asked for this spec; no Council words: "gives the same effective budget skill test would use".

## R23

Assumed by the writing agent; a test budget is read so today.

The cold spec judge found the budget was dropped silently. Telling the author is the writing agent's assumption.

## R24

The tiers are named as the reference spec names them; the issue names only repository and user. Asked "Do you approve counting only agent runs toward the 100, keeping the budget sources as built, and merging the pull request for #916 into main once its round is recorded and it is clean?", the Council answered "yes, approve all three" (turn in session 7e2d30, then in the session that did this work; mail 1798279268354-2b3fd4). It covers counting only agent runs toward the run limit and the budget sources as built.

## R25

From the issue (cyber-agentkit#915), an agent reading it: done when: "documentation covers new default, budget, and setting".

Updated through the command: text.

The cold spec judge found "published documentation" too loose; issue #915 asks for the readme and the website.

## R26

From the code of `instruction compare`.

## N4

Assumed by the writing agent; no Council words. The cold spec judge found the winner neither specified nor excluded.

## UC1.4

The cold spec judge found the path uncovered; from the code that reads a comparison.

## UC2.5

Assumed by the writing agent; no Council words.

The cold spec judge found the same of R29.

## R27

From the code, which caps what a criterion needs at the runs that can count. The cold spec judge found the path uncovered.

## R28

From the same code. The cold spec judge found the path uncovered.

## R29

Assumed by the writing agent; no Council words. The issue asks only for the estimate before the first run.

The cold spec judge found "runs to its end" broken by the usage limit.

## R30

A shipped compare budget would otherwise override a test budget the team set. Asked "Do you approve counting only agent runs toward the 100, keeping the budget sources as built, and merging the pull request for #916 into main once its round is recorded and it is clean?", the Council answered "yes, approve all three" (turn in session 7e2d30, then in the session that did this work; mail 1798279268354-2b3fd4). It covers counting only agent runs toward the run limit and the budget sources as built.

## R31

Assumed by the writing agent; no Council words. The cold spec judge found a zero limit undefined.

## R1.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R2.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R3.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R4.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R5.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R6.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R6.2

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R7.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R7.2

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R8.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

The test that decides a judge call's price is now its own, apart from the run price's.

## R9.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R9.2

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R10.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R11.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R11.2

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R12.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R12.2

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R13.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R13.2

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R14.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R15.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R16.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R17.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R17.2

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R18.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R19.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R19.2

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R20.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R21.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R22.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R23.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R23.2

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R24.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R26.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R27.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R28.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R29.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R30.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R31.1

The edge the Write that implements issue cyber-agentkit#915 drew from how the code is split: planning the runs, estimating against the budget, and the command that joins them.

## R25.1

The edge for the documentation test of issue cyber-agentkit#915: the criterion is about published pages, so no piece is called and an integration test reads them.

## R32

From the issue (cyber-agentkit#915), done when: "The documentation says how to choose the run count". The cold spec judge found it had no criterion.

The cold spec judge found it did not say which documentation.

Revised for issue cyber-agentkit#923: "The documentation says to add the missing runs to an unclear 3-run round, in place of the advice to start a fresh 5-run round, and to fix the final count before running."

## R33

From the code of the budget's resolution. The cold spec judge found project sections unstated. No Council words.

The cold spec judge found it in conflict with the shipped-budget criteria and silent on folders below; its source is the budget module's code spec.

## R33.1

The edge for project sections, drawn from how the budget module resolves them.

## R32.1

The edge for the documentation test of the run-count guidance of issue cyber-agentkit#915: the criterion is about published pages, so an integration test reads them.

## R34

Split out of R4; issue cyber-agentkit#915 proposes it. Asked "3 of 5 as the default for instruction compare?", the Council answered "ok" (2026-12-26): in session 7e2d30, relayed by mail 1798274828953-464fe6, then as a turn in the session that did this work. It covers the 3 of 5 default only, not the majority at other run counts or any other statement.

## R34.1

The edge for the criterion split out of R4; the same test decides both.

## R8.2

The test of the price by judge model.

## R35

Issue cyber-agentkit#923: "Going from 3 to 5 runs makes 2 new runs per case" in `instruction compare`, and "The result counts all 5." No Council words.

## R36

Issue cyber-agentkit#923: "When any of those changed, all runs are new." The harness, leaving its version out, and a result that records nothing settle points the issue leaves open; no Council words.

## R37

Issue cyber-agentkit#923: "A comparison never adds runs to one wording only."

## R38

The behavior before cyber-agentkit#923, which asks only for reuse when the count grows. No Council words.

## R39

Settles the question cyber-agentkit#923 leaves to design, "whether to skip the added runs of a case whose verdict they cannot change". No Council words.

## R40

Issue cyber-agentkit#923: "the estimate of a comparison count and price only the new runs". Judge calls follow, as only new runs are judged. No Council words.

## R41

Issue cyber-agentkit#923: "The result and the report say how many runs were reused, from which result, and how many are new."
