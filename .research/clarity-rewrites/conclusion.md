# Clarity rewrites

## Last updated

January 2027

## Question

Which kinds of clarity rewrite do reviews in this repository keep making, and what short set of rules do they come down to?

## Verdict

The 21 kinds of rewrite found so far come down to eight rules. Six of them (C1, C2, C4, C5, C6, and C8) agree with the rules in [instruction-wording](../instruction-wording/conclusion.md). C3 and C7 come only from our own reviews. The examples are almost all from specs, so each rule says where an agent instruction differs.

These rules make text clearer, not shorter. The 33 rewrites of [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741) made their statements 26% longer in total (E03). Almost none of the rewrites was tested on an agent.

The record itself is in [topic.md](./topic.md). Where it should live for good, and which tool should apply the rules, is for the owner to decide. See the proposals below.

## The rules

| Id | Rule | Before | After | Entries | Related rule | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| C1 | Put one behavior in one rule, and one outcome in one goal. | Format the file, and keep the comments in order, and warn when a key is unknown. | Three rules, one for each. | K1, K9 | W4 | Medium |
| C2 | Say a fact in one place. Everywhere else, use its name or point to it. | Three rules each explain which comments belong to a heading. | One rule defines "the heading's comments". The others use the term. | K2, K3 | W5 | Medium |
| C3 | Say the result wanted, not the syntax, message, or command that happens to give it. | The message lists the full path of each match. | The report gives the full path of each match. | K5, K6, K7, K8 | None | Medium for specs, low for instructions |
| C4 | Leave one reading. Name the thing meant, and say "both", "all", or "any". | Give the budget line or the reason. | Give the budget line and the reason. | K10 to K15 | W6 | Medium |
| C5 | Define a term by what it is. Put the list after it, as examples. | A warning is a problem R11, R12, or R13 describes. | A warning is a problem that is reported and does not fail the check. R11 gives an example. | K16 | W5 | Medium |
| C6 | Write "such as" only when there are more cases. When there is one, name it. | A notice, such as a cut region. | There is one notice: a cut region. | K17 | W12 | Low to medium |
| C7 | Say what happens in the exception. A bare pointer to another rule is not enough, and a pointer covers only what that rule says. | Old files stay valid, except as R60 says. | Old files stay valid, except that a file written before the rename no longer validates (R60). | K18, K19 | None | Low to medium |
| C8 | Remove what no longer helps the reader: a stale name, past versions, a rule that repeats its parent. | Use `report` (was `summary` until May). | Use `report`. | K4, K20, K21 | W7 | Medium |

The examples in this table are shortened for reading. The real pairs are in the record.

## Where an instruction differs from a spec

- **C3 stops at text that must be exact.** An agent that has to run one command, or write one fixed format, needs it literally. Anthropic advises exact scripts for fragile steps (E04). Use C3 for what the agent should achieve, and keep the literal where a variation would break something.
- **C2 costs more when files load one at a time.** An agent that reads one section may not see a definition kept in another file. Define the term in the file that uses it, or make the reference one the agent loads.
- **C7 and C2 pull apart.** C2 says to point, and C7 says that a pointer is not enough. Point for a definition. For an exception, state the effect and then point.
- **C5 keeps examples.** It changes what comes first, and it is no reason to drop them.

## Proposals for the owner

None of these has been decided or built.

- **P1, home of the record (proposed):** keep the record here, in `.research/clarity-rewrites/`. It is evidence for maintainers, it grows by small edits, and users of the tools do not need it. The alternative is a file beside the language design. That puts it nearer to the rules but mixes a log with a design.
- **P2, home of the rules (proposed):** when a tool applies them, move the eight rules to a reference document that ships with the package, so that a team can extend or override them. This topic would then point to it.
- **P3, which tool applies them (proposed):** the review that `/ail` does when it edits or judges an instruction, as checks a model reads for. `instruction format` changes only layout, and `instruction check` covers only structure, since [cyber-agentkit#654](https://github.com/cyber-uni/cyber-agentkit/issues/654) leaves paragraph wording out. The prose tool is a weaker fit, because it merges versions of a text and does not judge one.
- **P4, show, do not apply (proposed):** the tool shows before, after, and reason, and the author accepts each one. A rewrite can change meaning, and one study found that a model's rewrite of a skill lowered a small model's success (W14).
- **P5, a script for candidates (proposed):** a script could point at a few forms for the reviewer to read, such as "such as", "another", "both", "and/or", and a term defined twice. It would warn and never fail, since each form has good uses.
- **P6, how the record grows (proposed):** a pull request that rewrites for clarity lists the pairs in its description, as [cyber-agentkit#735](https://github.com/cyber-uni/cyber-agentkit/pull/735) did, and a new kind is added to the record in the same pull request.

## Confidence

Medium. The kinds are real and recur: outcome over syntax alone accounts for 12 of the 33 rewrites in one pull request. That the rewritten text works better for an agent is mostly untested.

## Strongest support

- The two pull requests that list their rewrites with reasons (E01).
- One measured case: changing "or" to "and" took an eval from 2 of 3 runs to 3 of 3 (E02).
- The drafting standards and studies behind W4 to W7 in [instruction-wording](../instruction-wording/conclusion.md).

## Strongest counterevidence

- Two other wordings of one line were measured and neither beat the original, so nothing was changed (E02).
- The rewrites cost tokens (E03).
- Most entries come from two pull requests on closely related specs, so they may reflect a narrow set of habits.

## Not supported

- That these rules raise compliance in general.
- That the list is complete. Rewrites that a pull request did not describe are not in it.

## Thin evidence

- C6 and C7 rest on two entries or fewer each.
- No entry comes from an `AGENTS.md` file.

## Recheck triggers

- A clarity rewrite that fits none of the eight rules.
- An `instruction compare` run on one of the rules.
- A decision on P1 to P6.
