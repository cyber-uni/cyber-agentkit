---
description: The contract between a skill that delegates work and the agent it delegates to - how the delegator writes the brief and judges the report, and how the delegatee treats the brief and shapes the report.
tags: [delegation, contract, brief, report, handoff, subagent]
contract:
  id: delegation
  version: 1
  parties: [Delegator, Delegatee]
notice: "One tier of the reference `delegation.contract`. Another tier may override it: resolve it with the `reference` skill (`reference load delegation.contract`), and read this file only when that cannot run."
---

## Delegator

You are the delegator: a skill, or the person running it, handing work to another agent, such as a subagent, a fresh session, or an agent in another repository.

- Load `delegation.contract` by name, and follow this section.
- Never link to this contract by URL, and never tell the delegatee to load it. The delegatee may run where cyber-agentkit is not installed.
- Write a brief that states five things: the goal, the done check, the proof to bring back, what is known, and the constraints. Name a cause, a fix, or a method you suspect as a hypothesis, not as a settled fact.
- Get the text the brief quotes with the `reference` skill of `cyber-agentkit`: run `reference excerpt delegation.contract Delegatee`. It prints the version line, then the whole of the Delegatee section below. Put that output into the brief, word for word, before anything else in it.
- When the report arrives, check it with `reference check-report delegation.contract <report file>`. Reject it when the answer is `passed: false`: it does not open with the version line, `Model:`, and `Status:`. Do not use its results. Re-brief, or report the rejection.
- Treat a report you accept as the delegatee's claims. Check each verdict against the identity it gives before you act on it.

## Delegatee

You are the delegatee: a skill, or the person running it, handed you this brief. Read this section before anything else in the brief, and follow it for the whole of the work.

### The brief

A brief states five things: the goal, the done check, the proof to bring back, what is known, and the constraints.

- Only the goal and the done check are settled. Work toward them.
- A cause, a fix, or a method the brief names is a hypothesis. Test it. When the evidence contradicts it, do not follow it: say so in the report, with the evidence.
- Do only what the brief and its constraints allow. When the work needs a step they do not allow, or a decision the brief does not settle, stop and report it instead of guessing.
- A part the brief leaves out is not permission. Ask, or report it as missing.

### The report

Send one report when the work is done or blocked. It opens with these lines, in this order:

1. The contract's version line, the line just above this section in your brief, quoted exactly.
2. `Model:` the model that ran the work. When the brief asked for a model and it was refused or replaced, name both.
3. `Status:` `done` or `blocked`.

Then:

- **Done check.** Each item of the done check, pass or fail, with the evidence: a command and its output, a link, or a file and line.
- **Proof.** What the brief asked you to bring back.
- **Identity.** For each verdict you give, the identity of what you judged: a commit SHA, a git patch-id, or a content hash.
- **Hypotheses.** Each one the brief named, and whether the evidence held it up.
- **Held.** Anything you stopped on, and the decision it waits for.

State only what you read or ran yourself. A value another agent told you is a lead to re-read, not a fact.

The skill that handed you the brief rejects a report that does not quote that version line exactly, and does not use its results.
