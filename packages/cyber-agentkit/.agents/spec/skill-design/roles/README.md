---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.skill-skill: ../../../../skills/skill/SKILL.md
---

# skill-design/roles — each hand-off to a subagent names one role, and one list gives every role its tier and effort

Part of [skill-design](../README.md). Its What, non-goals, key terms, actors, every-command criteria, and aspect
contract apply here; IDs are shared across the parent and its children.

## What

`/skill` hands some work to a fresh subagent: writing a skill, deciding the `read` checks, running evals, judging a
run. The model each one gets is stated in several places, and the work that most needs a strong model, finding why a
case keeps failing, has no role at all. It runs in whatever session invoked the skill, so on a mid-tier session a
failing case gets more changes to the case and no search for the cause. Nobody can tell from the report which model,
or how hard it thought, did which part.

This spec gives every hand-off one **role**, lists the roles in one place with a default tier and effort each, lets a
repository or a user change them, and makes the report say what each role ran on. Roles name tiers and efforts, never
one harness's model names; the harness in use resolves them.

### The roles

The defaults the plugin ships. A blank effort leaves the harness's own.

| Role | Work | Commands that name it | Tier | Effort |
| --- | --- | --- | --- | --- |
| `writer` | drafts or rewrites a skill, an instructions file, or a reference | `create`, `skillify`, `update`, `enhance`, and the repair step of `fix` | `mid` | `medium` |
| `read-checker` | decides the `read` checks of `check`, from a fresh context | `check`, and any command that runs it | `mid` | `low` |
| `triager` | reads a failing result and finds its cause, before anything is changed | `fix` (cause-finding), `test` when asked why a case fails, `enhance` when it works from a failure | `top` | `high` |
| `judge` | grades a run against its rubric | `test`, only when the author names a judge | `mid` | `medium` |
| `runs` | runs each eval case as a user would | `test` | `mid` | none |

`runs` carries no default effort: a run measures the skill as users meet it, and a changed effort changes what is
measured. A case can state its own tier and effort for `runs`, and an eval file can state them for all its cases (UC32); the
`judge` is never stated by a case. The triager starts on its tier when the invoking session is below it; when the session is already at or above
it, the triager is that session and no subagent starts.

## Key terms

- **K13** (assumed) **Role.** The part a subagent plays in one hand-off: `writer`, `read-checker`, `triager`, `judge`, or `runs`.
  Each command names the role it hands work to.
  <!-- ail -->
- **K14** (assumed) **Effort.** How hard a model thinks, apart from its tier: `low`, `medium`, `high`, `xhigh`, or `max`. "extra
  high" and "extra-high" are accepted as `xhigh`. A role may carry no effort, which leaves the harness's own.
  <!-- ail -->
- **K15** (assumed) **Role list.** The reference `skill-design.roles`: one entry per role, each with a tier and an optional effort. It is a named reference, so repository, local, and user tiers customize it as they do `skill-design.autonomy`.
  <!-- ail -->
- **K17** (assumed) **Run declaration.** The `tier`, `effort`, or list of tiers an eval case or eval file states for the runs of
  its cases. It uses the names of the roles (K13, K14) and extends the `runs` role for that case. The existing
  `model` a case may name (a model, not a tier) is the same kind of declaration and wins over the tier.
  <!-- ail -->
- **K18** (assumed) **Run row.** One run, result, and report row of one case on one tier. A case with a list of tiers has one
  row per entry; a case with one tier has one row.
  <!-- ail -->
- **K16** (assumed) **Fallback.** A role that could not run as listed: the harness cannot express its effort, cannot resolve its
  tier, or cannot start a subagent. The role runs as close as it can, and the report says what changed.
  <!-- ail -->

## Non-goals

- **N8.** Choosing a model by name. A role holds a tier (`low`, `mid`, `top`); the harness's tier table resolves it.
- **N9.** Moving a run or the judge to a stronger model, or a higher effort, to make a case pass. The tooling never
  does it; an author editing a case may (UC30.6, UC32.5).
- **N11.** Choosing the judge per case. A case picks the model that runs the skill, never the model that scores it.
- **N10.** Roles for work `/skill` does in the invoking session with no hand-off, such as `vet` or `doctor`.

## Actors

A10, A11, and A18, in the [parent](../README.md).

## Use cases

### **UC30** (induced) — Hand work to a role (A10)

<!-- ail sdd.from: skill-skill -->

- **Trigger:** a command reaches a step that goes to a fresh subagent.
- **Entry points:** skill (primary): every `/skill` command that names a role in the table above.
- **Inputs:** the role; the role list as it resolves for this repository and user; the invoking session's tier.
- **Success:** the subagent starts on the role's tier and effort, as the harness resolves them, and the report names,
  for each role used, its tier, its effort, and the model it resolved to.
- **Extensions:**
  - **UC30.1** (assumed) The harness cannot express the role's effort. The role runs on its tier at the harness's own effort,
    and the report says it fell back, and from which effort.
    <!-- ail -->
  - **UC30.2** (assumed) The harness does not know its tiers. The role runs on the harness's default, and the report says so, as
    `test` does today (UC6.21).
    <!-- ail -->
  - **UC30.3** (assumed) No subagent can start. The invoking session does the work, and the report names the role and says so.
    <!-- ail -->
  - **UC30.4** (assumed) The invoking session is already at or above the triager's tier. No subagent starts; the session
    triages, and the report says the session was the triager.
    <!-- ail -->
  - **UC30.5** (assumed) A writer's drafts fail `check` twice. The next writer starts one tier up (`low`, `mid`, `top`) at the same
    effort, never on a tier that failed; after two failures on `top`, the command stops and reports it.
    <!-- ail -->
  - **UC30.6** (assumed) A `runs` or `judge` case fails. The role stays as listed, on the same tier and effort. A rerun on a
    stronger tier or higher effort is a diagnosis, reported beside the default's result, which stays the result of the
    test (as UC6.21).
    <!-- ail -->
  - **UC30.7** (assumed) A `read` check fails. The `read-checker` stays as listed; the check is not rerun on a stronger tier.
    <!-- ail -->

### **UC31** (induced) — Customize the roles (A18)

<!-- ail sdd.from: skill-skill -->

- **Trigger:** a team or user wants a role on a different tier or effort.
- **Entry points:** skill (primary): `/skill customize`, which hands the entries to the `reference` skill's Customize
  mode on `skill-design.roles`.
- **Inputs:** a tier, an effort, or both, per role; the tier of the reference (`repo`, `local`, or `user`).
- **Success:** the next hand-off for that role uses the new tier and effort, and every other role keeps its entry.
  An entry names only what it changes; the rest comes from the next tier down, as the `reference` spec composes it.
- **Extensions:**
  - **UC31.1** (assumed) An entry names a role the list does not define, a tier other than `low`, `mid`, or `top`, or an effort
    other than the five names. The entry is ignored, the default for that part is used, and the report names the entry.
    <!-- ail -->
  - **UC31.2** (assumed) An effort is written as "extra high" or "extra-high". It is read as `xhigh`.
    <!-- ail -->
  - **UC31.3** (assumed) The author names a model for one command, as `test --model` does today. That wins over the role list
    for that command's hand-offs; the report names it.
    <!-- ail -->

### **UC32** (induced) — Declare the tier and effort of an eval case (A11)

<!-- ail sdd.from: skill-skill -->

- **Trigger:** an author knows a case needs a stronger or a cheaper model, or wants to know how a case fares on one.
- **Entry points:** skill (primary): the eval file the skill's `test` and `report` read, by editing a case or the file's top
  level (the places that already hold a case's `model`, and the file's `runs` and `threshold`).
- **Inputs:** a tier, an effort, or both, on a case or on the eval file; the names K13 and K14 give.
- **Success:** each case's runs start on the tier and effort that win by the precedence below, the harness resolves
  them, and the report shows the model each case actually ran on.
- **Precedence, highest first:** the case, then the eval file, then the `runs` entry of `skill-design.roles` (UC31),
  then the default: `mid` and no effort. A part is resolved on its own, so a case that names only an effort takes its
  tier from the next level down.
- **Extensions:**
  - **UC32.1** (assumed) A declaration names a tier other than `low`, `mid`, or `top`, or an effort other than the five names. The
    declaration is ignored, the next level down is used, and the report names it. "extra high" and "extra-high" read
    as `xhigh`.
    <!-- ail -->
  - **UC32.2** (assumed) A case declares a list of tiers. Each entry is one run row with its own runs, result, and report row,
    and a single tier is a list of one. Running a list waits for a later build; until then a list longer than one is
    reported as not run, naming the entries left, and runs nothing.
    <!-- ail -->
  - **UC32.3** (assumed) The harness cannot express the effort or resolve the tier. The run falls back as in K16 and the row
    says so.
    <!-- ail -->
  - **UC32.4** (approved) The author names a model for the test, or for the case. A case's own model or tier wins over a model named for the test (R161). A model named for the test wins over a tier the file declares, a case's model wins over any declared tier, and the report names the model used.
    <!-- ail from: Council 2026-12-24 Q21 -->
    <!-- ail sdd.decided-by: Council 2026-12-24 Q21 -->
  - **UC32.5** (assumed) A case failed. The declaration stays as written: the tooling never changes a case's tier or effort in
    response to an outcome. The author can raise it by editing the case, and the next result is a new result.
    <!-- ail -->
  - **UC32.6** (assumed) The judge. A case or file that declares a judge is not read for it; the `judge` stays the role the
    repository or user sets (UC31), so results on different models are graded alike.
    <!-- ail -->

## Criteria

**One list**

- **R202** (induced) The roles are `writer`, `read-checker`, `triager`, `judge`, and `runs`, listed in one reference,
  `skill-design.roles`, each with a tier and an optional effort, and every command that hands work to a subagent names
  one of them.
  <!-- ail sdd.from: UC30, UC31 -->
- **R203** (induced) The shipped defaults are the table under "The roles".
  <!-- ail sdd.from: UC30 -->
- **R204** (induced) A role entry names a tier, never a model of one harness.
  <!-- ail sdd.from: UC30, UC31 -->
- **R205** (induced) The effort names are `low`, `medium`, `high`, `xhigh`, and `max`; "extra high" and "extra-high" are
  read as `xhigh` (UC31.2).
  <!-- ail sdd.from: UC31 -->

**Triager**

- **R206** (induced) Triage, and the cause-finding step of `fix`, go to the `triager`. When the invoking session is
  below the triager's tier, the subagent starts on that tier; otherwise the session is the triager.
  <!-- ail sdd.from: UC30, UC30.4 -->
- **R207** (induced) The triager finds the cause before any case, fixture, or prompt is changed, and hands the writer the
  cause with the change it points to.
  <!-- ail sdd.from: UC30 -->

**Rules that stay**

- **R208** (induced) A `runs` or `judge` hand-off never moves to a stronger tier or a higher effort because a case failed.
  <!-- ail sdd.from: UC30.6 -->
- **R209** (induced) After two drafts fail `check`, the writer moves up one tier at the same effort and never back to a
  tier that failed; after two failures on `top` the command stops.
  <!-- ail sdd.from: UC30.5 -->
- **R210** (induced) A `read-checker` never moves to a stronger tier or a higher effort because a check failed.
  <!-- ail sdd.from: UC30.7 -->

**Declaring a tier and effort per case**

- **R215** (induced) An eval case may declare `tier`, `effort`, or both for its runs, and an eval file may declare them for
  all its cases as top-level `tier` and `effort` beside `runs` and `threshold`, with the names of K13 and K14; "extra high" and "extra-high" are read as `xhigh`.
  <!-- ail sdd.from: UC32 -->
- **R216** (induced) Each part resolves on its own, highest first: the case, the eval file, the `runs` entry of
  `skill-design.roles`, then the default (`mid`, no effort).
  <!-- ail sdd.from: UC32 -->
- **R217** (approved) A case's own model or tier wins over a model named for the test, as R161 says. A model named for the test wins over a tier the eval file declares, and a case's model wins over any declared tier. A case keeps its `model` key beside the new `tier` key; when both are present `model` wins, and the report names the one used.
  <!-- ail from: Council 2026-12-24 Q21 -->
  <!-- ail sdd.from: UC32.4; sdd.decided-by: Council 2026-12-24 Q21 -->
- **R218** (induced) The report shows, for each case row, the tier and effort it asked for and the model it actually
  ran on, or that it fell back (R214).
  <!-- ail sdd.from: UC32, UC30 -->
- **R219** (induced) A case or an eval file never sets the `judge`; the judge comes from the role list only.
  <!-- ail sdd.from: UC32.6 -->
- **R220** (induced) A case's tier may be a list, a single value being a list of one. Each entry is one run row with its own
  runs, result, and report row, and the pass or fail of each is reported per model, never combined into one.
  <!-- ail sdd.from: UC32.2 -->
- **R221** (induced) Until the build that runs a list, a list longer than one is reported as not run, names its entries,
  and starts no run.
  <!-- ail sdd.from: UC32.2 -->
- **R222** (induced) The tooling never changes a case's declared tier or effort, or the judge, in response to an
  outcome. Only an edit to the case changes it. This restates R208.
  <!-- ail sdd.from: UC32.5, UC30.6 -->
- **R223** (induced) A declaration that cannot be read is ignored, its part falls back a level, and the report names it.
  <!-- ail sdd.from: UC32.1 -->

**Customizing**

- **R211** (induced) A tier or effort set at the `repo`, `local`, or `user` tier of `skill-design.roles` changes that role's next hand-off and no other role's. An entry changes only the parts it names.
  <!-- ail sdd.from: UC31 -->
- **R212** (induced) An entry the list cannot read is ignored, its part falls back to the default, and the report names it.
  <!-- ail sdd.from: UC31.1 -->

**Report**

- **R213** (induced) The report of a command names each role it used with its tier, its effort (or "harness default"), and
  the model the harness resolved them to.
  <!-- ail sdd.from: UC30 -->
- **R214** (induced) When a role fell back (K16), the report says which role, what was asked, and what ran.
  <!-- ail sdd.from: UC30.1, UC30.2, UC30.3 -->

## Open questions

- **Q1.** The issue's example gives the `read-checker` `low` at `low`; `read` checks run on `mid` today. The table keeps
  `mid` at `low` effort, because `read` checks judge prose against a criterion and a `low` model was never measured on
  them. Recommendation: keep `mid`, and move to `low` only after the evals show it decides the same.
- **Q2.** Should the `judge` default to a higher tier than `runs`, so a judgment is never weaker than the run it grades?
  Today both are `mid`. Recommendation: keep `mid` until a case shows the judge failing on its own.
- **Q3.** Should `vet` hand its source reading to a role (a `read-checker`, since a hostile skill is read by a fresh
  context)? It runs in the session today (N10). Recommendation: leave it for a separate design.

## References

- Design record: issue [#544](https://github.com/cyber-uni/cyber-agentkit/issues/544);
  [0010](../../design/decisions/0010-skill-subagent-roles.md).
- The rules this spec gathers: the model tier of `runs` and `judge` ([test](../test/README.md) UC6.21, R161), the
  fresh subagent for `read` checks ([check](../check/README.md)), and the writer's step-up (`/skill`'s Rules).
- Eval case format the declarations extend: a case's own `model` and the file's `runs` and `threshold`
  ([test](../test/README.md) UC6.21, R161); the saved result already names each case's model and `actualModel`.
- Customizing a named reference across tiers: [customize](../customize/README.md) UC10 and
  [reference](../../reference/README.md).
