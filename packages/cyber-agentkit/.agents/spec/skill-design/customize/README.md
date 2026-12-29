---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.skillify: ../skillify/README.md
  ail.imports.fix: ../fix/README.md
  ail.imports.instruction-model: ../../instruction-model/README.md
  ail.imports.skill-design: ../README.md
  ail.imports.skill-customize: ../../../../skills/skill/references/customize.md
---

# skill-design/customize — a team chooses each aspect's implementation and how much each command applies on its own

Part of [skill-design](../README.md). Its What, non-goals, key terms, actors, every-command criteria, and aspect
contract apply here; IDs are shared across the parent and its children. Retired IDs: R61.

## Use cases

### **UC8** — Choose an implementation for one aspect (A13, A17)

<!-- ail sdd.from: skill-customize -->

(derived)

- **Trigger:** a team wants a different rule for one step of designing a skill, such as its own trigger check, and
  keeps the rest.
- **Entry points:** skill (primary): `/skill customize [aspect]`, which hands the pick to the `reference` skill's
  Customize mode. Code: `reference customize skill-design.aspects.<aspect>`.
- **Inputs:** the aspect; the pick, as in [reference UC9](../../reference/write/README.md); the tier, `repo` for the whole
  repository, `local` for the customizer alone in this repository, or `user` for the customizer alone in every one.
- **Success:** the next `/skill` command uses the pick for that aspect and leaves every other aspect as it was. Picking,
  extending, tiers, and what happens when a picked plugin is missing are as in reference UC9 and UC18.
- **Extensions:** none, beyond reference UC9 and UC18; at run time a pick that cannot be found falls back to the
  default, as in UC1.3.

### **UC9** — Choose for every aspect at once (A14, A16)

<!-- ail sdd.from: skill-customize -->

(derived)

- **Trigger:** a team adopts `skill-design` and wants to choose an implementation for each aspect in one pass, or see
  which one each aspect uses.
- **Entry points:** skill (primary): `/skill customize`, which lists through the `reference` skill's Find mode and hands
  the picks to its Customize mode. Code: `reference customize` and
  `reference implementations` on `skill-design.aspects.*`.
- **Inputs:** the wildcard `skill-design.aspects.*`; for customize, a pick per aspect or one plugin for all of them;
  the tier.
- **Success:** one command writes a pick for each aspect the wildcard matches, and one command lists each aspect with
  the implementation it uses and the ones available. The wildcard is the `reference` spec's family ([reference UC24](../../reference/interfaces/README.md)),
  which owns its behavior; this spec states only the goal (N5).
- **Extensions:**
  - **UC9.1** (assumed) One plugin is picked for all aspects and does not implement some of them. Those aspects keep their
    current pick, and the result names them.
    <!-- ail -->

### **UC10** — Set how much each command applies on its own (A15)

<!-- ail sdd.from: skill-customize -->

(derived)

- **Trigger:** a team or user wants commands to apply more, or less, without asking.
- **Entry points:** skill (primary): `/skill customize`, which hands the levels to the `reference` skill's Customize
  mode on `skill-design.autonomy`.
- **Inputs:** a level (K7) per command; the tier.
- **Success:** each command acts at its level. With no setting, each run derives its level from the situation and
  states it with the reason: with an author present, `create` is `apply`, `fix` is `apply-safe`, and `enhance` is `ask`; with
  none, as in a dispatched session, the command does the work and reports each decision. `check` and `test` `check` and `test` change nothing at any level. To customize the `skill-design` references,
  the author picks them from one list instead of being asked about each in turn. The setting lives outside the `aspects` segment, so the aspect wildcard
  never matches it.
- **Extensions:**
  - **UC10.1** (assumed) A level is set for `check` or `test`. It has no effect, and `/skill` says so.
    <!-- ail -->
  - **UC10.2** (assumed) A level names no known value. That command uses its default, and `/skill` says so.
    <!-- ail -->

## Criteria

**Autonomy (UC10)**

- **R90** (derived) With no setting and an author present, `create` is `apply`, `fix` is `apply-safe`, and `enhance` is
  `ask`.
  `skillify` has no level of its own: the `create` it runs acts at `create`'s level.
  <!-- ail sdd.from: UC10 -->
- **R150** (derived) Each `create`, `fix`, and `enhance` run states its level, whether the author, the reference, or the
  situation set it, and why, before its first change. With no author present and no level set, it takes `apply`
  (`apply-safe` on a skill from an installed plugin), finishes without asking, and reports each decision it made and
  whether `check` and `test` showed it safe.
  <!-- ail sdd.from: UC10 -->
- **R62** (derived) At `apply-safe`, a command applies only the changes after which `check` and `test` pass with no
  criterion worse, and asks about the rest; with no author present, it reports the rest. At `apply`, it applies every
  change except those R74 keeps for the author, and reports each one.
  <!-- ail sdd.from: UC10 -->
- **R74** (derived) A decision only the author can make (R13, R41, or removing or weakening a criterion) stops
  the run at every level, whatever else the level applies on its own, with the Stop outcome R167 states. With no
  author present, nothing that depends on it is applied, and the run reports the work done so far and the decision.
  <!-- ail sdd.from: skillify#UC2, UC10, fix#UC4.3 -->
- **R63** (derived) A level set for `check` or `test` has no effect, and `/skill` says so.
  <!-- ail sdd.from: UC10.1 -->
- **R64** (derived) A level that names no known value leaves that command to derive its level, and `/skill` says so.
  <!-- ail sdd.from: UC10.2 -->
- **R151** (derived) The `skill` test cases cover a run with an author present and a run with none.
  <!-- ail sdd.from: UC10 -->
- **R65** (derived) The level is read from the reference `skill-design.autonomy`, which the wildcard
  `skill-design.aspects.*` does not match.
  <!-- ail sdd.from: UC10 -->
- **R66** (derived) `/skill customize` lists the `skill-design` references, and the author picks which to
  customize in one answer instead of being asked about each in turn.
  <!-- ail sdd.from: UC8, UC9, UC10 -->
- **R92** (derived) `/skill customize` shows each swappable aspect with the implementation in use and the ones
  available, and each command's autonomy level, before it asks.
  <!-- ail sdd.from: UC8, UC9, UC10 -->
- **R93** (derived) `/skill customize` writes through the `reference` skill: every file it changes is one
  `reference customize` writes for the same picks, and it writes no reference file itself.
  <!-- ail sdd.from: UC8, UC9, UC10 -->

**Aspects and implementations (UC8, UC9)**

- **R68** (derived) After a pick for one aspect, the next command uses it for that aspect, and every other aspect behaves as
  before.
  <!-- ail sdd.from: UC8, skill-design#UC11 -->
- **R69** (derived) One `customize` on `skill-design.aspects.*` writes a pick for every aspect it matches, and one
  `implementations` on it lists each aspect with the implementation it uses and the ones available.
  <!-- ail sdd.from: UC9 -->
- **R70** (derived) When one plugin is picked for every aspect and lacks some, those aspects keep their current pick, and
  the result names them.
  <!-- ail sdd.from: UC9.1 -->

## Open questions

None.
