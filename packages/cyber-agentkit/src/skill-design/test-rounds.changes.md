# Changes

The record of the statements of `test-rounds.spec.md`.

## A1

Induced from the callers of `test-rounds.ts` (cyber-agentkit#793).

## E1

Induced from `planRounds` in `test-rounds.ts` (cyber-agentkit#793).

The use cases are left out, as in the specs beside this one: `instruction format` puts a blank line before a heading's annotation, and the spec check reads none there. Updated through the command: removed sdd.serves UC1.

## E2

Induced from `planRounds` in `test-rounds.ts` (cyber-agentkit#793).

The use cases are left out, as in the specs beside this one: `instruction format` puts a blank line before a heading's annotation, and the spec check reads none there. Updated through the command: removed sdd.serves UC1.

The review of cyber-agentkit#793 found a resume could drop finished runs, and a batched test left out the rounds of the batches it never started. Updated through the command: text.

The second review of cyber-agentkit#793 found a resume planned its rounds anew, which split the cut-off round and lost the failed-last order. A resume now takes up the saved rounds. Updated through the command: text.

## E3

Induced from `sharedChangedScopes` in `test-rounds.ts` (cyber-agentkit#793).

The use cases are left out, as in the specs beside this one: `instruction format` puts a blank line before a heading's annotation, and the spec check reads none there. Updated through the command: removed sdd.serves UC1.

## E4

Induced from `planRounds` in `test-rounds.ts` (cyber-agentkit#793).

The use cases are left out, as in the specs beside this one: `instruction format` puts a blank line before a heading's annotation, and the spec check reads none there. Updated through the command: removed sdd.serves UC1.

## E5

Induced from `runRounds` in `test-rounds.ts` (cyber-agentkit#793).

The use cases are left out, as in the specs beside this one: `instruction format` puts a blank line before a heading's annotation, and the spec check reads none there. Updated through the command: removed sdd.serves UC2.

## E6

Induced from `roundsText` in `test-rounds.ts` (cyber-agentkit#793).

The use cases are left out, as in the specs beside this one: `instruction format` puts a blank line before a heading's annotation, and the spec check reads none there. Updated through the command: removed sdd.serves UC2.

The review of cyber-agentkit#793 found a resume could drop finished runs, and a batched test left out the rounds of the batches it never started. Updated through the command: text.

## E7

Induced from `roundsLeft` in `test-rounds.ts` (cyber-agentkit#793).
