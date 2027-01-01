# Changes

The record of the statements of `exec-package.spec.md`.

## E1

From cyber-agentkit#757, which sets the order. The version is read from the folder, since a harness's record can differ from it.

## E2

From cyber-agentkit#757, "Use `presentHarnesses({ all: true })` (or equivalent)". Every harness is read rather than the present ones: an install record is usable when the harness's command is not on `PATH`. The running harness first is an assumption; the issue sets no order among harnesses.

## E3

One broken plugin folder must not stop a skill that another copy can serve.

## E4

From cyber-agentkit#757, which falls back to `npx`. Not asking is an assumption: an agent's terminal has nobody to answer, and the issue's own bootstrap passes `-y`.

## E5

From cyber-agentkit#757.

## E6

Kept from upx, which never guesses.

## E7

A package name or an argument can come from a skill, so no shell may read it. upx waits for the command without an event loop, and a signal then ends the caller and leaves the command running, so the command is started here instead. On Windows, which has no signals to pass on, upx starts it.

## E8

A skill reads stdout as the package's answer.
