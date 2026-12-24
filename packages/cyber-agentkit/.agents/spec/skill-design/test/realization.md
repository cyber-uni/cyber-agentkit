---
metadata:
  ail: "1.0"
  ail.implements.test: ./README.md
  ail.imports.rounds: ../../../../src/skill-design/test-rounds.ts
  ail.imports.batches: ../../../../src/skill-design/test-batches.ts
  ail.imports.phases: ../../../../src/skill-design/test-phases.ts
  ail.imports.runner: ../../../../src/skill-design/skill-test.ts
  ail.imports.command: ../../../../src/skill-design/skill.command.ts
  ail.imports.skill: ../../../../skills/skill/references/test.md
  ail.imports.stale-cases: ../../../../src/skill-design/stale-cases.ts
  ail.imports.input-hashes: ../../../../src/skill-design/input-hashes.ts
  ail.imports.declaration-text: ../../../../src/instruction-language/declaration-text.ts
  ail.imports.dependency-closure: ../../../../src/skill-design/dependency-closure.ts
---

# Realization: skill-design test

The pieces, in `src/skill-design/`: the rounds (`test-rounds.ts`), the batches (`test-batches.ts`), the lighter-case
sample (`test-phases.ts`), the runner (`skill-test.ts`), and the command (`skill.command.ts`); and the `skill` skill's
instructions.

## R163

- **R163.1** (induced) command -> rounds: [rounds intent](../../../../src/skill-design/test-rounds.spec.md#intent). Tests: vitest tests `src/skill-design/test-rounds.test.ts#E7`.
  <!-- ail sdd.from: rounds -->
- **R163.2** (induced) command -> runner: integration test `src/skill-design/skill-test.command.test.ts` `R163: a resume takes up the rounds where the limit stopped them, failed-last order included`.
  <!-- ail sdd.from: command -->

## R177

- **R177.1** (induced) command -> runner: integration test `src/skill-design/skill-test.command.test.ts` `runs every case the first time, then only the cases of the scope whose instructions changed, and says why`.
  <!-- ail sdd.from: command -->

## R181

- **R181.1** (induced) runner -> stale-cases: [stale cases intent](../../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/declaration-inputs.test.ts#E4`.
  <!-- ail sdd.from: stale-cases -->

## R224

- **R224.1** (induced) runner -> inputs: [scope inputs intent](../../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/declaration-inputs.test.ts#E14`.
  <!-- ail sdd.from: input-hashes -->

## R226

- **R226.1** (induced) runner -> inputs: [scope inputs intent](../../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/declaration-inputs.test.ts#E14`.
  <!-- ail sdd.from: input-hashes -->

## R236

- **R236.1** (induced) runner -> inputs: [scope inputs intent](../../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/declaration-inputs.test.ts#E15`.
  <!-- ail sdd.from: input-hashes -->

## R238

- **R238.1** (induced) runner -> inputs: [scope inputs intent](../../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/declaration-inputs.test.ts#E15`.
  <!-- ail sdd.from: input-hashes -->

## R241

- **R241.1** (induced) command -> rounds: [rounds intent](../../../../src/skill-design/test-rounds.spec.md#intent). Tests: vitest tests `src/skill-design/test-rounds.test.ts#E1`.
  <!-- ail sdd.from: rounds -->

## R242

- **R242.1** (induced) command -> rounds: [rounds intent](../../../../src/skill-design/test-rounds.spec.md#intent). Tests: vitest tests `src/skill-design/test-rounds.test.ts#E2`.
  <!-- ail sdd.from: rounds -->

## R243

- **R243.1** (induced) command -> rounds: [rounds intent](../../../../src/skill-design/test-rounds.spec.md#intent). Tests: vitest tests `src/skill-design/test-rounds.test.ts#E3`.
  <!-- ail sdd.from: rounds -->
- **R243.2** (induced) command -> rounds: integration test `src/skill-design/skill-test.command.test.ts` `R243: probes one case of each scope a shared change made stale before the rest`.
  <!-- ail sdd.from: command -->

## R244

- **R244.1** (induced) runner -> rounds: [rounds intent](../../../../src/skill-design/test-rounds.spec.md#intent). Tests: vitest tests `src/skill-design/test-rounds.test.ts#E5`.
  <!-- ail sdd.from: rounds -->
- **R244.2** (induced) command -> runner: integration test `src/skill-design/skill-test.command.test.ts` `R244: fails the command on an unmarked failure in the lightest category too`.
  <!-- ail sdd.from: command -->

## R245

- **R245.1** (induced) command -> runner: integration test `src/skill-design/skill-test.command.test.ts` `R245: hands over the rounds left after the usage limit, and a resume runs them in rounds`.
  <!-- ail sdd.from: runner -->

## R246

- **R246.1** (induced) command -> rounds: [rounds intent](../../../../src/skill-design/test-rounds.spec.md#intent). Tests: vitest tests `src/skill-design/test-rounds.test.ts#E6`.
  <!-- ail sdd.from: rounds -->
- **R246.2** (induced) command -> runner: integration test `src/skill-design/skill-test.command.test.ts` `R246, R247: names what failed and what was not reached, saves what passed, and runs the failure first next time`.
  <!-- ail sdd.from: runner -->

## R247

- **R247.1** (induced) command -> runner: integration test `src/skill-design/skill-test.command.test.ts` `R246, R247: names what failed and what was not reached, saves what passed, and runs the failure first next time`.
  <!-- ail sdd.from: command -->

## R248

- **R248.1** (induced) command -> runner: integration test `src/skill-design/skill-test.command.test.ts` `R248: runs every round with --keep-going, and still fails`.
  <!-- ail sdd.from: command -->

## R249

- **R249.1** (induced) command -> rounds: integration test `src/skill-design/skill-test.command.test.ts` `R249: says in --estimate how many rounds the runs it prices take`.
  <!-- ail sdd.from: command -->

## R250

- **R250.1** (induced) skill -> skill: [test instructions](../../../../skills/skill/references/test.md). Tests: skill cases `test-stopped-round`.
  <!-- ail sdd.from: skill -->

## R251

- **R251.1** (induced) batches -> rounds: [rounds intent](../../../../src/skill-design/test-rounds.spec.md#intent). Tests: vitest tests `src/skill-design/test-rounds.test.ts#E4`.
  <!-- ail sdd.from: rounds -->
- **R251.2** (induced) command -> batches: integration test `src/skill-design/test-batches.test.ts` `R251: puts whole rounds in each batch, within the run ceiling, in round order`.
  <!-- ail sdd.from: batches -->

## R252

- **R252.1** (induced) command -> phases: integration test `src/skill-design/test-phases.test.ts` `runs every load-bearing case in a lighter phase, then a budget prefix of the rest`.
  <!-- ail sdd.from: phases -->

## R253

- **R253.1** (induced) runner -> inputs: [scope inputs intent](../../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/declaration-inputs.test.ts#E14`, `src/skill-design/declaration-inputs.test.ts#E15`, `src/skill-design/declaration-inputs.test.ts#E16`.
  <!-- ail sdd.from: input-hashes -->
- **R253.2** (induced) inputs -> declaration-text: [declaration text intent](../../../../src/instruction-language/declaration-text.spec.md#intent). Tests: vitest tests `src/instruction-language/declaration-text.test.ts#E1`.
  <!-- ail sdd.from: declaration-text -->

## R254

- **R254.1** (induced) runner -> inputs: [scope inputs intent](../../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/declaration-inputs.test.ts#E15`.
  <!-- ail sdd.from: input-hashes -->

## R255

- **R255.1** (induced) inputs -> closure: [closure intent](../../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/short-key-inputs.test.ts#E22`, `src/skill-design/short-key-inputs.test.ts#E23`, `src/skill-design/short-key-inputs.test.ts#E24`, `src/skill-design/short-key-inputs.test.ts#E26`.
  <!-- ail sdd.from: dependency-closure -->

## R256

- **R256.1** (induced) runner -> inputs: [scope inputs intent](../../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/declaration-inputs.test.ts#E14`.
  <!-- ail sdd.from: input-hashes -->
- **R256.2** (induced) inputs -> declaration-text: [declaration text intent](../../../../src/instruction-language/declaration-text.spec.md#intent). Tests: vitest tests `src/instruction-language/declaration-text.test.ts#E2`.
  <!-- ail sdd.from: declaration-text -->
- **R256.3** (induced) runner -> inputs: integration test `src/skill-design/pinned-hashes.test.ts` `R256: are the ones recorded before short keys, however the skill and its reference opt in`.
  <!-- ail sdd.from: input-hashes -->

## R257

- **R257.1** (induced) runner -> stale-cases: [stale cases intent](../../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/declaration-inputs.test.ts#E4`.
  <!-- ail sdd.from: stale-cases -->

## R258

- **R258.1** (induced) inputs -> dependency-closure: [dependency closure intent](../../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/asset-inputs.test.ts#E27`.
  <!-- ail sdd.from: dependency-closure -->
