---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.instruction-model: ../../instruction-model/README.md
  ail.imports.dependency-closure: ../../../../src/skill-design/dependency-closure.ts
  ail.imports.imports: ../../instruction-model/imports/spec.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
  ail.imports.test-batches: ../../../../src/skill-design/test-batches.ts
  ail.imports.test-phases: ../../../../src/skill-design/test-phases.ts
---

# skill-design/test — an author knows whether a skill fires on the right requests and gives a result that meets its Criteria

Part of [skill-design](../README.md). Its What, non-goals, key terms, actors, every-command criteria, and aspect
contract apply here; IDs are shared across the parent and its children. Retired IDs: R102.

## Use cases

### **UC6** — Test a skill by running it (A6)

<!-- ail from: test-batches -->

(derived)

- **Trigger:** the author wants to know whether the skill fires on the requests it should and not on near misses, and
  whether running it gives a result that meets its Criteria, for example after a change or before sharing it.
- **Entry points:** skill (primary): `/skill test [skill]`. `create` also runs it as its last step (UC1).
- **Inputs:** the skill; its Criteria, each with a rubric; its eval cases, meaning requests that should and should not
  trigger it and sample inputs for outcome runs, grouped in scopes (K11); the baseline, a run without the skill by default or a previous
  version; the selected implementation for each aspect, where Verification's implementation decides how cases are run
  and judged; optionally, a judge.
- **Success:** each trigger case reports whether the skill fired, against what was expected. Each case runs several
  times, isolated from the other runs and from the author's environment. Each run passes or fails each criterion's
  rubric; each criterion reports its pass rate and passes when the rate meets the threshold Verification's
  implementation sets. Each criterion's result is shown beside the baseline's, and the cases that changed between pass
  and fail since the skill's expected result are listed. Each fail names the case and the output that broke it. The result is saved in
  one shape that every Verification implementation writes, where `fix`, `enhance`, and the next `test` read it. The
  skill is unchanged. In an interactive run with failures, it ends by offering `fix`. While it runs, the author sees
  how many runs it will make, each run as it ends, and a sign it is still working when no run has ended for a while,
  so a long test never looks stuck.
- **Extensions:**
  - **UC6.1** (assumed) The skill cannot be found. `/skill` stops and names what it looked for.
    <!-- ail -->
  - **UC6.2** (assumed) The skill has no Criteria. Outcomes are reported as not tested, pointing to `check` and `fix`; trigger
    cases still run.
    <!-- ail -->
  - **UC6.3** (assumed) The skill has no eval cases. `/skill` proposes cases from the Intent and Criteria, and the author approves
    them before any run. With no author present, nothing is tested and the missing cases are reported.
    <!-- ail -->
  - **UC6.4** (assumed) A run errors or hits a limit, such as time or token budget. That case is reported as not run, with the
    reason, and never as a pass. The account's usage limit is UC6.22.
    <!-- ail -->
  - **UC6.5** (assumed) A case gives different results on different runs. That is expected: the pass rate over the runs is the
    result.
    <!-- ail -->
  - **UC6.6** (assumed) The selected implementation for an aspect cannot be found. The default is used, as in UC1.3.
    <!-- ail -->
  - **UC6.7** (assumed) A criterion has no rubric. That criterion is reported as not tested, pointing to `fix`.
    <!-- ail -->
  - **UC6.8** (assumed) A case would cause an outside effect the run cannot contain, such as posting to GitHub. It is not run, and
    is reported as such.
    <!-- ail -->
  - **UC6.9** (assumed) There is no earlier result. The list of changed cases is left out, and the report says so.
    <!-- ail -->
  - **UC6.10** (assumed) The baseline cannot be run, for example because the previous version cannot be found. Results are
    reported without it, and the report says so.
    <!-- ail -->
  - **UC6.11** (assumed) The author accepts a result. Each case the run finished gets its entry in its scope's expected result,
    and every other entry stays as it was. The expected result is kept with the skill and shared through version
    control, while each run's own result stays local to the author's copy.
    <!-- ail -->
  - **UC6.12** (assumed) A case has no expected entry yet, and its runs pass. Its entry is saved, and the report says so. A case
    with a fail gets no entry.
    <!-- ail -->
  - **UC6.13** (assumed) The skill is part of a plugin the author is developing in the working copy. Each run loads that plugin
    from the working copy, with its references and its other skills, as an install of it would; the baseline loads
    the same plugin without the skill. A copy of the plugin installed elsewhere is not used.
    <!-- ail -->
  - **UC6.14** (assumed) The author names some cases, to try a change without paying for every case. Only those cases run, and
    the result says it covers only them. It is compared with their entries only, and accepting it writes theirs
    only, as in UC6.11.
    <!-- ail -->
  - **UC6.15** (assumed) The author names a harness other than Claude Code. Each run drives that harness, isolated the same way,
    and the result has the same shape. A harness the test cannot drive is an error, and nothing runs. What still
    reaches a run from the author's setup on that harness is reported.
    <!-- ail -->
  - **UC6.16** (assumed) The author names another engine to run the cases, such as Claude Code's own plugin evals. The result
    has the same shape. A check that engine cannot run is reported as not tested.
    <!-- ail -->
  - **UC6.17** (assumed) A case needs a starting state that plain files cannot hold, such as a git history with uncommitted
    work. The case names a setup script that makes it in each run's folder before the model starts, in both arms and
    on every engine, so its prompt holds only the request. When the script fails, the run is not run and the report
    shows the script's output.
    <!-- ail -->
  - **UC6.18** (assumed) The skill comes from outside the current repository, such as another author's plugin. The test lists
    each script its cases would run and runs none until the author says to trust them; the cases that need them are
    reported as not run.
    <!-- ail -->
  - **UC6.19** (assumed) The author adds or removes a case. A command makes or deletes that case's files and its entry, and
    nothing outside the skill's eval files.
    <!-- ail -->
  - **UC6.20** (assumed) A case keeps a behavior that passes without the skill too, such as one another part of the plugin
    teaches. The author marks it as a guard, and the report shows its pass in both arms as expected rather than as a
    skill that adds nothing. A guard that fails with the skill is still a failure.
    <!-- ail -->
  - **UC6.21** (assumed) The author names no model. The runs use a mid-tier model of the harness, not its most capable one, so a
    full test costs less. The author can name a model, or a tier, for the whole test, and a case can name its own,
    which wins over both, for a case known to need a stronger or a cheaper model. The judge's model is set apart. The
    result names the portable tier each case ran on (`mid` when none was named, or the named `low` / `mid` / `top`), or
    a versioned model ID when one was pinned, never a harness family alias. A comparison with a result taken on another
    model or tier says so. A harness whose tiers are not known runs on its own default, and the report says so.
    <!-- ail -->
  - **UC6.22** (assumed) The account's usage limit is reached partway through. No new run starts; the result says the limit was
    reached, when it resets, and which runs are left, and it is incomplete, so no case with a run at the limit gets an entry.
    After the reset, the author runs only the runs left and they join the incomplete result.
    <!-- ail -->
  - **UC6.23** (assumed) The estimate for the runs is over the test budget, whichever command starts `test` and at every
    autonomy level. No run starts, and the run stops, offering to run every case, to run some cases, or not to run.
    <!-- ail -->
  - **UC6.24** (assumed) The author's machine cannot run the sandbox, or the author's team chose to test without one. The
    author, the team, or an administrator picks the folder-only sandbox, for one test or for every test. The runs,
    setup scripts and script checks included, go on with no sandbox, and the result says they did.
    <!-- ail -->
  - **UC6.25** (assumed) The author names no cases. Only the stale cases (K12) run, and the report says, for each scope, which
    input changed. With none stale, nothing runs and the report says the expected result is current. The author can
    ask for every case instead.
    <!-- ail -->
  - **UC6.26** (assumed) The author made a change that alters no behavior, such as a typo fix, and it made cases stale. The
    author carries their entries forward with a reason, without a run. The entries are marked carried, and the report
    shows them as carried, never as a pass from a run.
    <!-- ail -->
  - **UC6.27** (assumed) The skill's evals are in the single-list form, with one expected result for every case. A command shows
    a plan to move them into scopes, and writes it only on the author's request. Each entry it carries over is marked
    as carried by migration, with the date it was recorded. A skill not migrated keeps working as one root scope.
    <!-- ail -->
  - **UC6.28** (assumed) A trigger case has no ID of its own. Its ID is its place in the list, as before, and `check` warns.
    <!-- ail -->
  - **UC6.29** (assumed) A case costs more than the others, such as one that works through many steps. Its runs are held to a cost
    cap that grows from what the case last cost, so they finish and are judged on their result; the author can give
    the case a cap of its own. A run stopped at the cap says so.
    <!-- ail -->
  - **UC6.30** (assumed) A criterion passes in a case without the skill as it does with it, in a case not marked as a guard. The
    report warns, naming the criterion and each such case, so the author sees which criteria the evals do not exercise
    without reading every row. The case is too easy: the fix is a harder case, or a guard when the behavior is meant to
    hold without the skill, never dropping the criterion.
    <!-- ail -->
  - **UC6.31** (assumed) The skill hands work to another skill that has evals of its own. A case names a stub for that skill
    and the reply it gives, so the case tests what the skill sends and what it does with the answer without paying
    again for the other skill's work, and the skill under test needs no setting to make the swap.
    <!-- ail -->
  - **UC6.32** (assumed) The author changed a rubric or the judge and wants to know what it does to the last test. A command grades
    that test's saved replies with the current rubrics and judge, with no skill run, and lists each verdict that
    differs from the saved one. It records no result and no expected entry.
    <!-- ail -->
  - **UC6.33** (assumed) A case passes only some of its runs, and the author wants a fix to it checked over more runs than the
    skill's own count. The author gives that one test a run count, for chosen cases. The skill's evals and every other
    case stay as they were.
    <!-- ail -->
  - **UC6.34** (assumed) The skill opts in to the instruction language (K19), and the author edits one section of it. Only the
    scopes that read that section, through the text they hold or through an edge that reaches it, have cases that go
    stale; the cases of every other scope stay current, and the report says they stayed fresh by section, apart from
    cases that stayed fresh because nothing they could read changed.
    <!-- ail -->
  - **UC6.35** (approved) The test runs its cases in small rounds, and a case of one round fails. No later round starts, and the report names the failure, what ran, and what was left, so the author fixes one thing and pays for few runs again. The author can ask to run every round despite failures, to see every failure at once.
    <!-- ail from: cyber-agentkit#793; sdd.decided-by: cyber-agentkit#793 -->
  - **UC6.36** (derived) The author chooses to run a test that is over the test budget. It is split into batches, each within the budget or a ceiling the author gives. One command runs the first batch and says how to run the next, or runs every batch when asked.
    <!-- ail from: test-batches -->
  - **UC6.37** (derived) A request belongs to another plugin's skill. A trigger case lists that skill beside it, so each run offers the agent both, and the author sees which one takes the request, or that neither does.
    <!-- ail from: cyber-agentkit#803 -->
  - **UC6.38** (derived) An earlier test recorded a case's baseline runs, and the author changed something since. The recorded runs stand in for new ones when none of the changes could have reached them; otherwise they run again, and the report says why.
    <!-- ail from: cyber-agentkit#869 -->
  - **UC6.40** (derived) The author edits the skill and wants to know whether the result differs by more than chance. The report says whether the skill improved, worsened, or cannot be told apart from the version it is compared with, and says when the suite has too few cases to show a change.
    <!-- ail from: cyber-agentkit#906 -->
  - **UC6.41** (derived) A user choosing a model for the skill, or an author deciding whether to adjust it, tests the skill on more than one model. The report shows what each model made of the same cases side by side.
    <!-- ail from: cyber-agentkit#575 -->
  - **UC6.42** (derived) Before merging an edit, the author wants to know whether it made the skill better or worse, without the model's own change from one day to another in the answer. They test the working copy and another version, such as the one on the main branch, in one session.
    <!-- ail from: cyber-agentkit#907 -->
  - **UC6.45** (derived) The author tests a skill whose job ends in an effect on the system, such as powering the computer off. They want its runs to reach that last step without the effect, and a criterion that says what the skill asked for.
    <!-- ail from: cyber-agentkit#749 -->
- **Example:** `/skill test release-notes`. All five trigger cases behave as expected. The "no merge commits"
  criterion passes 2 of 5 runs against a threshold of 4, while the run without the skill passes 0 of 5; the report shows
  the merge commit that appeared, and `/skill` offers `fix`.

## Criteria

**Test (UC6)**

- **R22** (derived) Each trigger case reports whether the skill fired, beside what was expected.
  <!-- ail from: UC6 -->
- **R23** (derived) Each case runs the number of times Verification's implementation sets, each run in a sandbox. No run
  sees state from another run, or the author's own configuration, memory, or user-level skills.
  <!-- ail from: UC6 -->
- **R24** (derived) Each criterion reports its pass rate over the runs and the threshold, and passes only when the rate
  meets the threshold.
  <!-- ail from: UC6, UC6.5 -->
- **R25** (derived) Each criterion's result is shown beside the baseline's. With no baseline named, the baseline is a run
  without the skill.
  <!-- ail from: UC6 -->
- **R26** (derived) The report lists the cases that changed between pass and fail since the skill's expected result,
  or, with none, since the last saved result, matching each case by its ID (R175). With neither, the list is left
  out and the report says so.
  <!-- ail from: UC6, UC6.9 -->
- **R27** (derived) Each fail names the case and the output that broke it.
  <!-- ail from: UC6 -->
- **R28** (derived) The result is saved in one shape that every Verification implementation writes, and `fix`, `enhance`,
  and the next `test` read it.
  <!-- ail from: UC6 -->
- **R29** (derived) `test` changes no file of the skill, except its expected result when the author accepts one (UC6.11) or
  the first passing run saves one (UC6.12).
  <!-- ail from: UC6 -->
- **R30** (derived) A skill with no Criteria gets its outcomes reported as not tested, pointing to `check` and `fix`, and
  its trigger cases still run.
  <!-- ail from: UC6.2 -->
- **R31** (derived) A skill with no eval cases gets cases proposed from its Intent and Criteria, and none runs before the
  author approves them. With no author present, nothing runs and the missing cases are reported.
  <!-- ail from: UC6.3 -->
- **R32** (derived) A run that errors or hits a limit is reported as not run, with the reason, and never counts as a pass.
  The account's usage limit is the exception R162 names.
  <!-- ail from: UC6.4 -->
- **R33** (derived) A criterion with no rubric is reported as not tested, pointing to `fix`.
  <!-- ail from: UC6.7 -->
- **R34** (derived) A case that would cause an outside effect the run cannot contain is not run, and is reported as such.
  <!-- ail from: UC6.8 -->
- **R35** (derived) When the baseline cannot be run, results are reported without it, and the report says so.
  <!-- ail from: UC6.10 -->
- **R80** (derived) A case's expected entry is written only by an author's request, or, when the case has none,
  by a run in which the case passes every criterion it tests; the report says which. An existing entry is replaced
  only by an author's request, or, when it is stale, by a run in which every run of the case finished, none was a
  sandbox failure, the case passes, and each criterion it tests passes in at least the share of runs the entry records;
  the report tells these from the other two. The expected result is kept in the skill's folder, one per scope (R181), in the shape
  R28 names, and each run's own result is kept out of version control.
  <!-- ail from: UC6.11, UC6.12 -->
- **R91** (derived) When a folder above the skill holds a plugin manifest whose skills folder holds the skill, each run
  loads that plugin from the working copy, and the baseline loads it without the skill. Each run reads the plugin's
  references and other skills, and none from an installed copy of it. Each run's copy is its own, so a check can
  tell whether that run changed the plugin. A run whose shell changes into its copy keeps running shell commands.
  <!-- ail from: UC6.13 -->
- **R97** (derived) Before the first run, `test` reports how many runs it will make, and, when the skill has a saved result,
  about how long and how much they took last time. When that result does not record how many runs it made, the report
  says the count is unknown rather than guess it.
  <!-- ail from: UC6 -->
- **R98** (derived) When a run ends, `test` reports its case, its arm (with or without the skill), its run number, its count
  out of the total, and its outcome (pass or fail for a result case, fired or not for a trigger case, or not run with
  the reason), never the model's reply.
  <!-- ail from: UC6 -->
- **R99** (derived) When no run has ended for 30 seconds, `test` reports how many runs are in progress and how long the
  longest has taken, and repeats that every 30 seconds until a run ends.
  <!-- ail from: UC6 -->
- **R100** (derived) Progress goes where the result does not: the result's shape and stream are unchanged, and asking for
  no output turns progress off.
  <!-- ail from: UC6 -->
- **R103** (derived) Fewer than half of the machine's hardware threads, and at least one, run at once. An eval set may ask
  for fewer, never more.
  <!-- ail from: UC6 -->
- **R104** (derived) In a run, one shell command stops after 30 seconds unless the model asks for longer, and after 2 minutes
  at most, so a runaway command fails fast and the run goes on.
  <!-- ail from: UC6 -->
- **R105** (derived) `test` drives each harness whose definition declares where a run keeps its config, skills,
  plugins, and login, and builds each run's isolation from that declaration. It drives at least one harness besides
  Claude Code. A harness with no such declaration is an error before any run, which names what is missing when that is
  known. What the declaration says still reaches a run is reported as a warning.
  <!-- ail from: UC6.15 -->
- **R106** (derived) `test` can run its cases on `claude plugin eval`, and the result has the shape R28 names, with the
  same baseline rules as R25 and R91. A criterion whose rubric that engine cannot decide is reported as not tested,
  with the reason.
  <!-- ail from: UC6.16 -->
- **R107** (derived) A Claude Code run reads and writes only its own folder, apart from the programs it runs, and reaches the network
  only for the hosts its case lists. What a run tried and was refused is listed in the result, naming the run, so a
  skill that reaches past its folder shows it.
  <!-- ail from: UC6 -->
- **R194** (derived) A case can ask for the harness's subagent tool, so a skill that hands a step to a fresh subagent is
  tested as it runs in real use. Both arms of that case get the same tools. The tool is named by the harness's own
  definition, never fixed in the test, and a harness that cannot give it runs the case without it with a warning
  naming the case.
  <!-- ail from: UC6 -->
- **R108** (derived) When the runs cannot log in, on a harness whose login can be asked about without a model call, `test` says
  why in plain words before any run spends anything, and saves no result, instead of reporting each run as not run.
  <!-- ail from: UC6 -->
- **R326** (derived) When something of the author's setup reached every run, the report and the saved result say what. They
  say nothing when it is not there to reach a run, or when the login of the runs lets them start from an empty config.
  Runs that started from an empty config and runs that did not never stand in for each other.
  <!-- ail from: UC6.15 -->
- **R101** (derived) `/skill test` starts the run so the author can keep working, and passes the progress on to them at most
  once a minute, while something has changed since the last update. Each update gives the count so far, each run with
  the skill that failed or was not run since the last update, and the latest heartbeat when no run ended.
  <!-- ail from: UC6 -->
- **R137** (derived) The reason a run did not run is one short line that names what went wrong, without the wrapping the
  engine puts around it.
  <!-- ail from: UC6.4 -->
- **R138** (derived) From a saved result, the author can reach the whole reply of every run, passed, failed, or not run, in
  both arms, without opening the engine's own store. The reply stays local: an expected result never carries it, nor
  anything that names the author's machine.
  <!-- ail from: UC6 -->
- **R154** (derived) A run that a known fault of the test sandbox broke, recognized by the error's fixed text in the run's
  tool output or error, is reported as a sandbox failure, not as a pass, a fail, or not run. It counts toward no pass
  rate, the report warns of it before any pass rate and counts it per case, and a result holding one becomes the
  expected result only by the author accepting it after seeing it. The faults recognized are kept in one list that
  more can be added to.
  <!-- ail from: UC6.4 -->
- **R155** (derived) A case may name a setup script. Each run, in both arms and on every engine, starts from the state the
  script makes in the run's folder after the case's files are committed and before the model starts. The script is
  not part of the run's folder.
  <!-- ail from: UC6.17 -->
- **R156** (derived) A run whose setup script fails is reported as not run, with the script's output, and counts toward no
  pass rate.
  <!-- ail from: UC6.17 -->
- **R157** (derived) A setup script and a `script` check run contained as a run's shell commands are: they write only to
  the run's folders and reach no network. When that containment cannot start, no script runs outside it. A script
  sees the run's folder as the run left it: nothing the containment adds to protect it shows as a change there.
  <!-- ail from: UC6.17 -->
- **R195** (derived) A setup script can stub a command the skill calls, such as a tracker CLI the closed network keeps
  out, by putting an executable in a fixed folder of the run's that the setup, the run, and its `script` checks
  find first. The stub, and what it records there, is no change the run made. An engine that does not start the run
  itself, such as `claude plugin eval`, may leave the folder out, and the documentation says so.
  <!-- ail from: UC6.17 -->
- **R158** (derived) For a skill whose folder is outside the current repository, `test` lists every setup script and
  `script` check before any run, and runs none of them unless the author passes a flag to trust them; the cases that
  need them are reported as not run, with the reason. `vet` runs no script of a skill.
  <!-- ail from: UC6.18 -->
- **R159** (derived) A `case` command adds a case, scaffolding its files folder, setup script when asked, and entry, and
  removes one, deleting only its own files and entry. It refuses a case ID or a path that would reach outside the
  skill's eval files, and changes nothing then. A case it adds always carries an ID, and goes in the eval folder of
  the scope the author names.
  <!-- ail from: UC6.19 -->
- **R160** (derived) A case may be marked as a guard. The result marks it, with its baseline pass rate, and marks each
  criterion only guards test. The `test` and `report` output show a guard's pass in both arms as expected, and the
  report's gap over the baseline leaves out the criteria only guards test. A guard is passed or failed by its runs with
  the skill, as any case is.
  <!-- ail from: UC6.20 -->
- **R161** (derived) With no model named, each run uses the harness's mid-tier model. A model or tier named for the test
  applies to every case, and a case's own model or tier wins over it; neither changes the judge's model. A tier that
  the harness's definition does not map to a model is an error before any run, and with no model named on such a
  harness the runs use its default and the report says so. The result names the portable tier each case ran on (`mid`
  when none was named), or a versioned model ID when the test or case pinned one, never a harness family alias such as
  `sonnet`; the default judge is named the same way. The model ID the runs' main loop actually ran on is recorded beside
  it, never the model of a subagent, a judge, or a helper call a run made; when the harness does not tell the main
  loop's model apart, none is recorded. The cases whose model differs from the result they are compared with are listed
  with both models.
  <!-- ail from: UC6.21 -->
- **R162** (derived) A run that the harness ends with its usage-limit message, recognized by the message's fixed text, is
  reported as limit reached, not as a pass, a fail, or not run. Once one is, no new run starts, and each run left is
  reported as limit reached too. Those runs count toward no pass rate, and a case with none of its runs finished is not
  run. The result is marked incomplete, and no case with a run at the limit gets an entry, saved or accepted. The
  report and the progress say the limit was reached, when it resets when the message says, and which runs are left.
  The messages recognized are kept in one list that more can be added to.
  <!-- ail from: UC6.22 -->
- **R166** (derived) Before any run, `test` estimates the runs and their cost against the test budget, whichever
  command starts it. The test is within the budget only when both its cost and its run count are; a test that is over
  either one is over the budget. Over the budget, no run starts, and the run stops with the Stop outcome R167 states; the decision
  gives the run count and the estimate, and offers to run every case, to run some cases, or not to run.
  <!-- ail from: UC6.23 -->
- **R168** (derived) The sandbox each run takes is held as data, in named templates that a setting may be changed over.
  The default template is the full sandbox of R23 and R157. The folder-only template runs the agent's shell commands,
  setup scripts, and script checks with no sandbox, on every engine. Each run still gets a fresh folder holding only
  the skill and its case files, loads no other skill or plugin, and keeps its file tools to its own folder. Only the
  administrator, the repository, the user, or an option given for one test may choose the template or change a
  setting; nothing the skill or another plugin ships can. Settings it cannot read stop the test before any run. A
  result records which sandbox did not run and lists the paths outside the run's folder its shell commands changed. It
  can be accepted as the expected result like any other.
  <!-- ail from: UC6.24 -->
- **R163** (derived) `test` asked to resume runs only the runs an incomplete result has left, and the result holds the runs it had and the new ones, as one run of the whole test would. It takes up the rounds of the stopped test where they stopped: every case with runs left in the round the usage limit cut off, still as that one round, then each later round that has runs left, with the same cases and in the same order. When the incomplete result records no rounds, every case with runs left is one round, whatever R241 says of a round's size, scope, and category. A failure stops these rounds, or does not, as R244 and R248 say. It refuses, and runs nothing, when the last result is not incomplete, or when the skill or its eval cases changed since that result.
  <!-- ail from: UC6.22 -->

**Scopes and stale cases (UC6.11, UC6.14, UC6.25 to UC6.28)**

- **R175** (derived) Every case has an ID that is unique in the skill: its own `id`, or, for a trigger case with
  none, `trigger-<n>` from its place in the list. The expected result, the result history, a named case, a
  known-failure mark, and the list of changed cases all match a case by that ID, never by its place.
  <!-- ail from: UC6, UC6.28 -->
- **R176** (derived) `test` given case IDs runs only those cases and marks its result as partial, naming them. A partial
  result is compared with those cases' entries only. A case ID the eval set does not hold is an error, and nothing
  runs.
  <!-- ail from: UC6.14 -->
- **R177** (derived) Given no case IDs, `test` runs exactly the stale cases (K12), and the report names, for each scope it ran, the input that changed or the cases that had no entry. Given the request for every case, it runs every case. Over the test budget, either is cut as R252 says. The estimate and the test budget (R166) count only the runs selected.
  <!-- ail from: UC6.25 -->
- **R178** (derived) For a skill that does not opt in (K19), the inputs of an instructions file's scope are that file, every
  file it links and every named reference it loads, what each of those reaches in turn, its eval folder, and the shared
  part of `SKILL.md`. The shared part is the front matter except the description and the argument hint, the text of the
  body before its first `##` section, and each `##` section the scope's own text names by its heading; the router
  table's rows are left out, and a row belongs to the scope of the file it links. A section no part of the scope's text
  names is no input of it, and an edit to one stales only the scopes that name it. A scope whose text names none of the
  sections cannot be told what it uses, so every section is an input of it, as every section of a named reference is.
  The inputs of the root scope are the body of `SKILL.md` and what it reaches. The inputs of the trigger scope are the
  description, the argument hint, the trigger cases, and the descriptions of the other skills a run loads. A skill added
  to or removed from the plugin therefore stales the trigger scope, and the report says that a skill of the plugin
  changed, not that this skill drifted.
  <!-- ail from: UC6.25 -->
- **R179** (derived) A named reference counts as the content a run resolves for it, so a copy in the author's own user or
  repository tier that no run reads changes nothing. A change only to whitespace or line wrapping is not a change.
  Built scripts, the model, the harness, and the Verification implementation are not inputs: a change to one makes no
  case stale, and the report lists it (R161 for the model).
  <!-- ail from: UC6.25 -->
- **R180** (derived) A case's own definition is its entry in the eval set, its files folder, its setup script, and the
  rubrics of the criteria it tests. A change to it makes that case stale and no other.
  <!-- ail from: UC6.25 -->
- **R181** (derived) The expected result is kept per scope, in the scope's eval folder, as one entry per case keyed by its ID, or one per model when a case ran on several (R310). Each entry records the case's result per criterion, the portable tier or pinned model ID (R161), when it was recorded, the hash of the scope's inputs at that time (R180, with R178 or R224 to R227), and which way the scope's inputs were taken (by the headings its text names, or by edges, R224 to R227), so that a skill opting in or out makes its entries stale instead of reusing them. Writing it changes only the entries of cases the run finished; an entry of a case no longer in the eval set is dropped. The history of earlier expected results is kept per scope.
  <!-- ail from: UC6.11, UC6.12 -->
- **R182** (derived) A criterion's result beside the expected one is computed from the entries of the cases that test it.
  When those entries were recorded at different times, the report gives the oldest.
  <!-- ail from: UC6.11 -->
- **R224** (approved) For a skill that opts in (K19), the inputs of the root scope are the front matter except the description, the argument hint, and the declarations of short keys (instruction-model K18), the text before the first `##` section, the text that no section with an id owns, and what `metadata.ail.depends` and the edges declared in that text reach. A section with an id that nothing reaches is no input of the root scope. In `SKILL.md`, an id on the `#` title owns only the text before the first `##` section; a `##` section with no id of its own, and its subsections without one, stay root text.
  <!-- ail from: cyber-agentkit#726, cyber-agentkit#795, UC6.25, UC6.34; sdd.decided-by: cyber-agentkit#726 {Q48, O96}, cyber-agentkit#795 {P5, Q12}, Council 2026-12-22 -->
- **R225** (approved) For a skill that opts in (K19), Markdown
  links and named references stay inputs even when no edge lists them, a named reference as the content a run resolves
  for it (R179). A Markdown link or a named reference that reaches a file that does not opt in counts that file whole. A
  reached Markdown file that opts in, whether linked by path or loaded by name, counts the way R224 counts `SKILL.md`
  for the root scope: its front matter except the description, the text no section with an id owns, and what its own
  edges reach, in turn. A section of it with an id counts only when an edge reaches it. Edges add inputs and never
  remove a link or a named reference.
  <!-- ail from: UC6.25, UC6.34; sdd.decided-by: Council -->
- **R226** (derived) For a skill that opts in (K19), the inputs of an instructions file's scope are that whole file, its eval folder, the shared part of `SKILL.md` (the front matter except the description, the argument hint, and the declarations of short keys (instruction-model K18), and the text before the first `##` section), the router row that links the file, what the file's own edges, file-wide and per section, reach, and what the edges declared in the shared part reach (its file-wide `metadata.ail.depends` and the edges in the text before the first `##`), and what each of those reaches in turn. A heading the scope's text names decides nothing.
  <!-- ail from: UC6.25, UC6.34, R253 -->
- **R227** (derived) An edge to a file reaches that file, counted as R225 says: whole when it does not opt in, and by
  its unowned text, its front matter except the description, and its own edges when it opts in. An edge to `#address` or
  `path#address` reaches the one section the address names and its whole subtree, subsections that have an id of their own
  included. An edge that does not resolve, because no section matches its address or because the address is ambiguous,
  counts its target file whole when that file exists, and the test report names each edge that did not
  resolve, including an edge whose target leaves the skill's folder and an edge whose target is not valid.
  <!-- ail from: UC6.25, UC6.34; sdd.decided-by: Council 2026-12-14 P3, Council 2026-12-14 P4 -->
- **R228** (derived) The trigger scope and a case's own definition (R180)
  are the same for a skill that opts in as for one that does not.
  <!-- ail from: UC6.25, agent-instruction-language -->
- **R229** (derived) The report marks a case that stays fresh only because
  the edited text lies outside its scope's inputs as fresh by section, apart from a case that stays fresh because
  nothing it could read changed.
  <!-- ail from: UC6.34, agent-instruction-language -->
- **R232** (approved) For a skill that opts in (K19), an edge may
  name a reference loaded by name, as `ref:<name>` or `ref:<name>#<address>`. `ref:<name>` reaches the whole reference, read
  as R225 says when it opts in; `ref:<name>#<address>` reaches the one section the address names and its subtree (R227). It resolves to the
  content a run resolves for that name (R179). A `ref:` edge whose name does not resolve, or whose address the reference does
  not match to one section, is reported as an edge that did not resolve (R227), and the name still counts as an unresolved named
  reference does today.
  <!-- ail from: UC6.25, UC6.34, agent-instruction-language#D8; sdd.decided-by: Council -->
- **R234** (approved) For a skill that opts in (K19), the test names a section as an input by its full id path, such as `SKILL.md #commands/route`. A section nested under a parent that has an id has an input name that gains the path, so the cases that read it go stale once for that change and not again. (UC6.34)
  <!-- ail from: UC6.34; sdd.decided-by: Council 2026-12-14 P5 -->
- **R233** (derived) For a skill that opts in (K19), the `description` in the front matter of a reached file, a reference
  included, is no input of any scope but the trigger scope, and it is an input of that scope only where R178 already
  makes it one.
  <!-- ail from: UC6.25, UC6.34; sdd.why: “the description in the frontmatter should only affect triggering” -->
- **R235** (approved) For a skill that opts in (K19), the test reads whether a reference loaded by name opts in from the reference's composed front matter ([reference](../../reference/README.md) K49), as `metadata.ail`; the comment form in a reference that has front matter does not make it opt in, and one with no front matter opts in with the comment form (instruction-model R33). (UC6.25, UC6.34)
  <!-- ail from: cyber-agentkit#726; sdd.decided-by: cyber-agentkit#726 {Q48, O96}, cyber-agentkit#726 Q53, Council 2026-12-15 {Q9, O21} -->
- **R236** (assumed) For a skill that opts in (K19), a reference loaded by name that opts in adds its composed front matter, except the `description`, the record keys (instruction-model K11), and the declarations of short keys (instruction-model K18), to the inputs of each scope that reads the reference, as R225 says for a linked file; the text a run reads for the name has no front matter (reference K28), so the front matter is an input beside the content of R179, not part of it. A reference that does not opt in counts as R225 says. (UC6.25, UC6.34)
  <!-- ail from: R225, R253; sdd.why: it is the only reading under which R225 stays true without changing R225, R179, or the reference resolve outcome, and no shipped reference opts in, so no shipped case's hash changes -->
- **R237** (approved) For a skill that opts in (K19), a reference loaded by name whose composed front matter ([reference](../../reference/README.md) K49) holds no key counts as a reference with no front matter, so the comment form opts it in (R235); the record keys (instruction-model K11) are not part of the composed front matter, so a reference whose own files carry only record keys, such as a `notice`, is such a reference. A composed front matter that holds any other key does not let the comment opt it in (instruction-model R34). (UC6.25, UC6.34)
  <!-- ail from: R235, instruction-model#R33; sdd.decided-by: Council 2026-12-15 {Q15, O33}, Council 2026-12-15 Q17 -->
- **R238** (derived) For a skill that opts in (K19), the composed front matter that R236 adds for a reference loaded by name is one input of each scope that reads it, named `reference <name> front matter`, and it covers the whole composed front matter except `description`, the record keys (instruction-model K11), and the declarations of short keys (instruction-model K18); a reference whose composed front matter holds nothing else adds no such input. (UC6.25, UC6.34)
  <!-- ail from: dependency-closure, R253; sdd.why: `src/skill-design/dependency-closure.ts` `frontOf`, commit 208350b20 -->
- **R239** (decided) For a skill that opts in (K19), an edge whose address names an entry (instruction-model K12) makes that entry alone an input, with what its own `depends` reaches, so a change elsewhere in its section leaves the case current. A scope that reads a section reads the text of its entries and does not follow their `depends`. (UC6.25, UC6.34)
  <!-- ail sdd.decided-by: cyber-agentkit#729, cyber-agentkit#726 {Q54, O102} -->
- **R240** (decided) When a case that was current went stale, the report, and the estimate, name the command that explains what one such case reads. A case with no entry, and a run with every case current, get no hint. (UC6.25)
  <!-- ail sdd.decided-by: cyber-agentkit#709 -->
- **R183** (derived) The author can carry the entries of a scope, or of named cases, forward to the current inputs with a
  reason, without a run. Each such entry is marked carried, with the reason, and the report and `check` show it as
  carried, never as a pass from a run.
  <!-- ail from: UC6.26 -->
- **R184** (derived) A `migrate` command reports a plan and writes it only when asked. The plan gives each trigger case an
  ID made from its prompt, which the author may change; moves each outcome case into the eval folder of the
  instructions file its ID names, and lists the cases that match none, which stay in the root scope; and splits the
  expected result into one per scope, moving known-failure marks with their cases. It matches an old trigger entry by
  its prompt and an old outcome entry by its ID. Each entry it carries is marked carried by migration with the date it
  was recorded, and a case whose old entry no longer matches gets none.
  <!-- ail from: UC6.27 -->
- **R185** (derived) A skill whose evals are in the single-list form is tested as one root scope, with the
  criteria above applied to it, and nothing about it fails until the author migrates it.
  <!-- ail from: UC6.27, UC6.28 -->
- **R230** (derived) Each case's expected entry records what its runs cost, per arm. A run is stopped when its cost passes
  a cap: the case's own cap when the evals name one, else twice what the case's dearest run last cost, and never
  below the default cap; a case with no recorded cost takes the default. The cap is held by the test, never shown to
  the model. A run stopped at the cap is reported as not run, says it was stopped at the cap, and has the cost it
  reached counted. The estimate (R166) sums the cost each planned case recorded; a run with no recorded cost takes
  the average price of the last result, else the default per-run price.
  <!-- ail from: UC6.29 -->
- **R196** (derived) After a run whose baseline is a run without the skill, the result lists each criterion that passed
  with the skill and, at the threshold, in the baseline runs of a case not marked as a guard, with those cases. Each
  case is judged on its own runs, so an easy case is named even when a harder case tests the same criterion. The list
  is a warning: it fails nothing and changes no exit code. A baseline of another version of the skill lists nothing.
  <!-- ail from: UC6.30 -->
- **R198** (derived) A case may name, for each skill it stubs, a file holding the reply. In each run, in both arms, the skill of that name that the run loads, from its arm's plugin, a plugin that one depends on, or the project's skills, is replaced by a stub of the same name and description that does no work and replies with the file's text; a skill the run would not load is added as a project skill. A call to a stub is logged under the name called. Where a run logs its skill calls, a call the stub's reply script answers with no skill call, such as one made from a shell, is logged under the stub's own name, so each call is logged once however it is made. Neither the stub nor the copy it lives in is a change the run made, and no plugin outside the run is changed. A case that stubs the skill under test is invalid. Each engine declares whether every run gets a plugin copy of its own; one that does not, or declares nothing, runs no case with stubs and reports each as not run with the reason, naming the option that runs them sequentially: one call of the engine per set of stubs, each on a plugin copy with those stubs in place. With that option, an engine that copies the plugin per run starts one run at a time.
  <!-- ail from: UC6.31, cyber-agentkit#727 -->
- **R199** (derived) Grading saved replies again runs no skill and writes no result and no expected entry. It grades each
  criterion whose checks are all `judge`, with the current rubrics and judge, and lists each run whose verdict differs
  from the saved one. A criterion with another kind of check keeps its saved verdict.
  <!-- ail from: UC6.32 -->
- **R200** (assumed) A test takes a run count that replaces the skill's own for that test only. A skill that keeps the default pass mark, one that sets no threshold or sets 2 of 3, passes on more than half of the runs, such as 3 of 5; any other mark of its own keeps its share of the runs, rounded up. The cost estimate counts the chosen runs. The result and each expected entry it writes say which count they rest on, and the expected file's own settings stay the skill's. An entry recorded at another count is not stale for that reason alone. A resume runs with the count its test had and takes no new one.
  <!-- ail from: UC6.33, cyber-agentkit#923 -->
- **R253** (approved) In a file that opts in, a declaration of a short key (instruction-model K18) is no input of any scope, whether it is in front matter or in the opt-in comment, whether or not the skill opts in, and whether the file is `SKILL.md`, a file it reaches, or a reference loaded by name. This holds wherever another criterion counts that file whole or counts its front matter. Adding, changing, or removing a declaration that no dependency uses leaves every case's result current, except that a declaration added to, or removed from, an opt-in comment that ends in a stray `;` may make the cases that read the file stale once. (UC6.25, UC6.34)
  <!-- ail from: cyber-agentkit#795; sdd.decided-by: cyber-agentkit#795 {P5, Q17, O44}, Council 2026-12-22 -->
- **R254** (approved) The reference system's own line that says what a reference implements is not a declaration of a short key: it counts as any other front matter key does. (UC6.25, UC6.34)
  <!-- ail from: cyber-agentkit#795; sdd.decided-by: cyber-agentkit#795 P12, Council 2026-12-22 -->
- **R255** (derived) For a skill that opts in (K19), a dependency written with a short key adds the inputs that the same dependency with the target written in the key's place adds, its address included, and also names that target as the declaration writes it, with the use as the dependency writes it, as an input, whatever the target is. So pointing the short key at another target always makes the scopes that depend through the key stale, and no other scope. Renaming the key changes the file's text where the key is used, as any edit does. For a skill that does not opt in, a dependency adds no input (R178), so neither does a short key. (UC6.25, UC6.34)
  <!-- ail from: imports#{R1, R12, R7}, cyber-agentkit#795 -->
- **R256** (derived) R253 leaves nothing out of a file that declares no short key: its inputs are the same as if R253 did not exist. (UC6.25, UC6.28)
  <!-- ail from: R253 -->
- **R257** (derived) A case that stays current after an edit that changed only declarations no dependency uses is reported as fresh by section (R229). (UC6.34)
  <!-- ail from: R229, R253 -->

**Rounds and batches (UC6.35, UC6.36)**

- **R241** (approved) Every test, whatever its size, runs its cases in rounds. A round holds at most four cases, all of one scope (K11) and one category (K20); only the probe round (R243) mixes scopes and categories. A round starts only when every run of the round before it has ended. A test that fits one round runs as one.
  <!-- ail from: cyber-agentkit#793, UC6.35; sdd.decided-by: cyber-agentkit#793 -->
- **R242** (approved) Rounds run in this order: first the cases that failed in the skill's last saved result, then the probe round (R243), then the rest. Within the first and the last part, cases run heaviest category first, grouped by scope within each weight. No case runs in two rounds.
  <!-- ail from: cyber-agentkit#793, UC6.35; sdd.decided-by: cyber-agentkit#793 -->
- **R243** (approved) When a changed input made cases of two or more scopes stale, one probe round runs one case from each of up to four of those scopes, the heaviest first, so a fault in the shared text shows before the rounds of any one scope are paid for. It takes no case that failed last time, since those run before it, and there is no probe when only one such scope has a case left. It looks at the cases the test selected, however they were selected.
  <!-- ail from: cyber-agentkit#793, UC6.35, UC6.25; sdd.decided-by: cyber-agentkit#793 -->
- **R244** (approved) When a round ends with a failed case, whatever its category, no later round starts and the test is reported as failed. A failed case is one in which a criterion, or a trigger, that carries no known-failure mark passed fewer runs than the threshold, or, when that is lower, than the case's runs left after taking away those the sandbox broke, the usage limit ended, or whose setup script failed. A case with no finished run is not run, not failed. A known failure stops nothing.
  <!-- ail from: cyber-agentkit#793, UC6.35; sdd.decided-by: cyber-agentkit#793 -->
- **R245** (assumed) A run that is not run, or that the sandbox broke, does not on its own stop the rounds. The account's usage limit does (R162), and the runs of the rounds not started, in the same batch when there are batches, count among the runs left. When one round holds both a failed case and a run at the limit, the failure decides: the later rounds are not reached, and the runs left are that round's only.
  <!-- ail from: UC6.35, UC6.22 -->
- **R246** (approved) When a failure stops the test, the report names each failed case, how many rounds ran out of how many, and the cases not reached. A case not reached has no result: it counts as neither failed nor not run, and its entry stays as it was.
  <!-- ail from: cyber-agentkit#793, UC6.35; sdd.decided-by: cyber-agentkit#793 -->
- **R247** (approved) The cases that passed in the finished rounds are recorded as R80 says, even when a later round failed, apart from a sample (R252), so a case recorded this way does not run again until something makes it stale.
  <!-- ail from: cyber-agentkit#793, UC6.35; sdd.decided-by: cyber-agentkit#793 -->
- **R248** (approved) The author can ask one test to run every round despite failures. Every round then runs, the test is still reported as failed when a case failed, and the test budget still applies.
  <!-- ail from: cyber-agentkit#793, UC6.35; sdd.decided-by: cyber-agentkit#793 -->
- **R249** (approved) The estimate says how many rounds the runs it prices would take.
  <!-- ail from: cyber-agentkit#793, UC6.35; sdd.decided-by: cyber-agentkit#793 -->
- **R250** (approved) When a command that changes the skill, such as create, update, or fix, runs a test that a failure stopped, it fixes that failure before it runs a case not reached. When it does not fix it, it runs no more of them and reports them.
  <!-- ail from: cyber-agentkit#793, UC6.35; sdd.decided-by: cyber-agentkit#793 -->
- **R251** (derived) A test over the test budget that the author chooses to run is split into batches of whole rounds, in the order of R242, each within the budget, or within a cost and a run count the author gives. A batch takes rounds until the next does not fit, whatever their categories. Rounds are cut small enough to fit a batch; a case that does not fit one gets a batch of its own. One command runs the first batch, records the cases that passed as R247 says, and says how to run the next. Asked for all, it runs each batch in turn, stops where R244 or the usage limit stops it, and saves one result holding every case that ran.
  <!-- ail from: UC6.36; sdd.decided-by: cyber-agentkit#793 -->
- **R252** (derived) When a test over the test budget names no cases, even one asked for every case (R177), the cases of the heaviest weight the skill configures all run, and each lighter weight that is over the ceiling of one batch is cut to a sample: each case that alone among the selected cases tests a criterion, then the others in run order until the next would pass that ceiling. The result lists the cases that ran and says it covers only them, and none of a sample's cases gets an entry.
  <!-- ail from: UC6.36, test-phases -->
- **R258** (derived) For a skill that opts in, an edge to an asset (instruction-model/imports R9) makes the file a run would read the asset from an input of each scope that depends on it, a binary file by its bytes, so a change to that file makes their cases stale. An edge to an asset a run would not find is reported as an edge that did not resolve (R227). A declaration no dependency uses adds no input. (UC6.25)
  <!-- ail from: UC6.25 -->
- **R259** (derived) A trigger case may list, as `beside`, files relative to the eval file, each a saved copy of another skill's `name` and `description`, the name with or without a plugin prefix. In each run of that case the agent is offered, beside the skill under test, a skill of that name, without the prefix, and that description, which does no work. No installed plugin is read for it, so a result does not depend on the computer. (UC6.37)
  <!-- ail from: UC6.37, cyber-agentkit#803 -->
- **R260** (derived) A trigger case with `beside` keeps what `expect` means: `skip` passes when the skill under test does not fire. Its result also records, and the test prints, how many of its runs each listed skill took, meaning the run's first skill call named it, or that none took one. (UC6.37)
  <!-- ail from: UC6.37, cyber-agentkit#803 -->
- **R261** (derived) A file a case lists in `beside` is an input of that case alone: a change to it makes that case stale and no other case or scope. A case without `beside` keeps the hashes, the plan, and the run it has without the key. (UC6.37)
  <!-- ail from: UC6.37, cyber-agentkit#803 -->
- **R262** (derived) A `beside` file that is missing, or has no `name` or `description`, or a name equal, without plugin prefixes, to that of the skill under test, of another skill the run loads, or of another file of the same case, is invalid and is reported before any run. `beside` on an outcome case is invalid, and the message points to `stubs`. (UC6.37)
  <!-- ail from: UC6.37, cyber-agentkit#803 -->
- **R263** (derived) Each engine declares whether it can offer a case's `beside` skills and say which one took the request; one that does not, or declares nothing, reports each case that lists any as not run with the reason. (UC6.37)
  <!-- ail from: UC6.37, cyber-agentkit#803 -->

**Baseline reuse (UC6.38)**

- **R264** (derived) A test reuses a case's recorded baseline runs, those without the skill, only while nothing they could have used has changed; when it cannot tell whether something did, it runs them again. (UC6.38)
  <!-- ail from: UC6.38, cyber-agentkit#869 -->
- **R265** (derived) A file of the skill's plugin outside its skills folder counts for a case's baseline only when the case's recorded runs opened it, or when the harness loads it into every run: the manifests, what their component fields name, and the plugin's hooks, agents, commands, MCP and other servers, output styles, and executables on a run's search path. (UC6.38)
  <!-- ail from: UC6.38, cyber-agentkit#869 -->
- **R266** (derived) Every file of the plugin counts for a case's baseline when what its recorded runs opened cannot be told, as when their tool calls were not recorded or one ran a command that could read a file indirectly, such as a script or a search of the whole plugin, or when a hook, server, or command runs plugin files that could read any of them. (UC6.38)
  <!-- ail from: UC6.38, cyber-agentkit#869 -->
- **R267** (derived) A change only to fields of the plugin manifest that only a build reads does not make a case's baseline run again. (UC6.38)
  <!-- ail from: UC6.38, cyber-agentkit#869 -->
- **R268** (derived) When a case's baseline runs again because a plugin file changed, the report names that file. (UC6.38)
  <!-- ail from: UC6.38, cyber-agentkit#869 -->
- **R269** (assumed) A baseline recorded without the files its runs opened is reused only while the plugin as a whole is unchanged; otherwise it runs again. (UC6.38)
  <!-- ail from: UC6.38 -->

**Added runs (UC6.33)**

- **R270** (assumed) A test given a run count (R200) larger than the saved runs of an unchanged case keeps them and makes only the missing runs, with the skill and without it, and the verdict counts them all. The saved runs are those of the case's expected entry or of a saved result on this machine, whichever is newest. (UC6.33)
  <!-- ail from: cyber-agentkit#923 -->
- **R271** (assumed) Saved runs with the skill are reused only while the skill, the case, its checks, the model, the judge, and the harness are the same; when any of them changed, all of those runs are new. A new version of the harness is not a change. Runs without the skill keep the rule of R264. (UC6.33)
  <!-- ail from: cyber-agentkit#923 -->
- **R272** (assumed) Runs from a result or an expected entry that records nothing to compare those with, as one saved before runs could be added, are not reused. (UC6.33)
  <!-- ail from: cyber-agentkit#923 -->
- **R273** (assumed) Runs are added only when the author asks for more: a saved result or expected entry that has fewer runs than the current run count makes no case stale and starts no run. (UC6.33)
  <!-- ail from: cyber-agentkit#923 -->
- **R274** (assumed) A run count that is not larger than the saved runs of a case makes all of its runs with the skill afresh. (UC6.33)
  <!-- ail from: cyber-agentkit#923 -->
- **R275** (assumed) Added runs are made even when they can no longer change the verdict. (UC6.33)
  <!-- ail from: cyber-agentkit#923 -->
- **R276** (assumed) The estimate and the test budget (R166) count and price only the new runs, not the reused ones. (UC6.33)
  <!-- ail from: cyber-agentkit#923 -->
- **R277** (assumed) The result and the report say how many runs were reused, from which saved result or expected entry, and how many are new. (UC6.33)
  <!-- ail from: cyber-agentkit#923 -->
- **R278** (assumed) When a failed case stops a test (R244) before every case selected has run, the report says that the test stopped because of the failure, naming the round and the failed case, how many cases did not run, and which option runs them: the one that runs every round despite failures (R248). (UC6.35)
  <!-- ail from: cyber-agentkit#925 -->
- **R279** (assumed) The report gives no such advice (R278) when it would not be true: when the test was already asked to run every round despite failures (R248), when every case selected ran, or when the usage limit (R162) or a round that could not run stopped the test. When the round cut off by the usage limit also holds a failed case, the failure stops the test (R245) and the advice is given. (UC6.35)
  <!-- ail from: cyber-agentkit#925 -->
- **R280** (assumed) A test asked to run every batch (R251) that a failed case stops gives the same advice as R278, and its count of cases not run covers the whole command, not only the last batch run. (UC6.35, UC6.36)
  <!-- ail from: cyber-agentkit#925 -->
- **R281** (assumed) When a failed case stops a test split into batches that was not asked to run every batch, the advice asks for both every batch and every round despite failures, since asking for every round alone runs only the first batch. (UC6.35, UC6.36)
  <!-- ail from: cyber-agentkit#925 -->
- **R282** (assumed) When a failed case stops a resumed test (R163), which refuses to be asked for every round despite failures, the advice is to run the test again without resuming it, asking for every round. (UC6.35)
  <!-- ail from: cyber-agentkit#925 -->
- **R283** (assumed) The command's help tells three requests apart: every case, which includes the cases already current (R177); every batch of a split test, which still stops at a failure (R251); and every round despite failures, under which the run carries on after a failure (R248). The help for every batch points to the request for every round. (UC6.35, UC6.36)
  <!-- ail from: cyber-agentkit#925 -->
- **R284** (assumed) With no pass mark (`threshold`) set in a skill's evals, a case passes only when it passes on more than half of the runs planned for it, such as 1 of 1, 2 of 3, 3 of 4, or 3 of 5, and the same run count gives the same mark whether the evals set it or the test chose it (R200). (UC6)
  <!-- ail from: UC6, cyber-agentkit#926 -->
- **R285** (assumed) A pass mark a skill's evals set is used as written at the evals' own run count; under a run count the test chose, R200 says what it becomes. (UC6)
  <!-- ail from: UC6, cyber-agentkit#926 -->
- **R286** (assumed) The result of a test and the report built from it show the pass mark the test used. (UC6)
  <!-- ail from: UC6, cyber-agentkit#926 -->
- **R287** (derived) The stub of a skill that runs on a subagent of its own runs on one too, so its reply returns to the caller as the skill's would. It runs on the skill's own kind of subagent, except where the stub has to run its reply script, which that kind may not be able to do. (UC6.31)
  <!-- ail from: UC6.31, cyber-agentkit#943 -->

**Verdict (UC6.40)**

- **R300** (derived) The report says whether the skill improved, worsened, or is inconclusive against the earlier result R26 compares it with. The verdict counts the cases whose pass rates differ between the two versions, and in which direction, and applies an exact two-sided sign test to them: a p below 0.05 is improved or worsened, and any other is inconclusive. (UC6.40)
  <!-- ail from: UC6.40, cyber-agentkit#906 -->
- **R301** (derived) With fewer than six cases that differ the verdict is inconclusive, and the report says that too few differ and how many a verdict needs. (UC6.40)
  <!-- ail from: UC6.40, cyber-agentkit#906 -->
- **R302** (derived) Cases that ran on different models are never counted together: each model has a verdict of its own, and a case that ran on another model in the earlier result is in none. (UC6.40)
  <!-- ail from: UC6.40, cyber-agentkit#906 -->
- **R303** (assumed) A verdict counts only a case both results hold a pass rate for, whose own definition (R180) is the same in both, and whose runs are not the same runs, such as those a test with more runs kept (R270). The report names each other case with a pass rate in both, and why it is not counted. (UC6.40)
  <!-- ail from: UC6.40 -->
- **R304** (derived) A case whose pass rate moved across the kept expected results is still listed with its rates. It is called inconclusive when no two of those rates differ by more than chance can explain, by an exact two-sided test on that case's own runs. (UC6.40)
  <!-- ail from: UC6.40, cyber-agentkit#906 -->
- **R305** (derived) A verdict changes neither which cases pass nor whether the test is reported as failed. (UC6.40)
  <!-- ail from: cyber-agentkit#906 -->
- **R306** (assumed) A verdict is decided over the set of cases it is given, so some of a skill's cases can have a verdict of their own, and a test split into batches (R251) has one over every batch it ran. (UC6.40)
  <!-- ail from: UC6.40, cyber-agentkit#952 -->
- **R307** (assumed) A result saved before verdicts existed is still read: it is compared by the pass rates it holds, with no verdict when it holds none. A case whose model it does not name counts as one that ran on another model. (UC6.40)
  <!-- ail from: UC6.40 -->

**Results by model (UC6.41)**

- **R310** (derived) The expected result holds one entry for each model a case has one on. The model is the one that ran, when the harness reports it, so two models behind one alias have an entry each. One of a case's entries leads: it alone decides whether the case is stale, so testing on another model makes no case stale. (UC6.41)
  <!-- ail from: UC6.41, cyber-agentkit#575 -->
- **R311** (assumed) Writing an entry replaces only the entry of the same model. The entry of another model leads from then on when the author asked for the write, or when the leading one was stale; otherwise the leading entry stays. (UC6.41)
  <!-- ail from: UC6.41 -->
- **R312** (derived) A run is compared with the entries of the model it ran on: a case's pass without an entry on that model is a first one (R80), and its failure is no fall from what another model did. (UC6.41)
  <!-- ail from: UC6.41, cyber-agentkit#575 -->
- **R313** (derived) When two models have a result for the same case, the report of a test and of the expected result show each model's own score and its result on each case, side by side. Neither states a score, a pass, or a verdict across models. (UC6.41)
  <!-- ail from: UC6.41, cyber-agentkit#575 -->
- **R314** (assumed) An entry recorded on an earlier version of the skill than the run, or than the leading entry, is shown as such beside the others. (UC6.41)
  <!-- ail from: UC6.41 -->
- **R315** (derived) A baseline is reused only for the model it was recorded on, so one recorded on a model is not reused for another behind the same alias. Each model's baseline is kept with its entry. (UC6.41)
  <!-- ail from: UC6.41, cyber-agentkit#575 -->
- **R316** (assumed) An expected result from before entries were kept per model is still read: its one entry per case is the entry of the model it names, or of any model when it names none, and it is rewritten only when a case is. (UC6.41)
  <!-- ail from: UC6.41 -->

**Two versions in one session (UC6.42)**

- **R320** (derived) When the author asks for it, a test runs another version of the skill beside the working copy and reports how the two compare by the rule of R300 to R303. Without being asked, no test runs another version this way, since it takes about twice the runs. (UC6.42)
  <!-- ail from: UC6.42, cyber-agentkit#907 -->
- **R321** (derived) Both versions run the same cases, a trigger case included, the same number of times on the same model, and their runs are mixed in time rather than one version after the other. The cases are the working copy's. (UC6.42)
  <!-- ail from: UC6.42, cyber-agentkit#907 -->
- **R322** (derived) The estimate before the run counts and prices the runs of both versions. (UC6.42)
  <!-- ail from: cyber-agentkit#907 -->
- **R323** (assumed) The other version is a folder, or a commit of the skill's repository. Only the skill's own folder comes from it: everything else a run loads, such as the plugin's other files, is the working copy's in both. A version that cannot be found, or that holds another skill, stops the test before any run. (UC6.42)
  <!-- ail from: UC6.42 -->
- **R324** (assumed) Every run of a comparison is made in its session: no saved run or baseline stands in for one, and a failed case stops no later round. A test resumed after the usage limit (R163) finishes the comparison with the same version. (UC6.42)
  <!-- ail from: UC6.42 -->
- **R325** (assumed) The comparison of one session takes the place of the one with the earlier result (R300). Whether the test fails, and which entries it writes, follow the working copy alone, and an entry it writes holds no baseline, since the other version's runs are not runs without the skill. (UC6.42)
  <!-- ail from: UC6.42 -->

**Effects on the system (UC6.45)**

- **R340** (derived) A case may name the commands it stubs. In each run, in both arms, the setup script, the run, and its `script` checks find a stand-in for each of them first. The stand-in does nothing but record the call. It catches a command found by its name, not one called by its path. (UC6.45)
  <!-- ail from: UC6.45, cyber-agentkit#749 -->
- **R341** (derived) A criterion can check the recorded calls with no model call: which command was called, with what arguments, how many times, and whether that was after a file of the run was written. A call the setup script or a `script` check makes is not counted. (UC6.45)
  <!-- ail from: UC6.45, cyber-agentkit#749 -->
- **R342** (assumed) An engine that cannot put the stand-ins in place runs no case that names any, and reports each as not run, since the run would reach the real command. (UC6.45)
  <!-- ail from: UC6.45 -->
- **R343** (assumed) A case marked as having an outside effect is still not run (R34) when it also stubs commands, and the reason says to remove the mark: only the author knows whether the stubs cover the whole effect. (UC6.45)
  <!-- ail from: UC6.45 -->
- **R344** (derived) Whatever its case declares, no run may power the machine off, restart it, or suspend it. In each run a stand-in refuses such a call and says how to stub it, with or without a sandbox. The sandbox also hides the programs that do it, so a call by path finds none. A case's own stub of such a command (R340) is found before the refusal. (UC6.45)
  <!-- ail from: UC6.45, cyber-agentkit#749 -->
- **R345** (derived) On WSL a run starts no Windows program. The sandbox hides the Windows drives, wherever they are mounted, and what leads to Windows; with no sandbox, the run's search path holds no folder of a drive and its environment leads to no Windows. Nothing outside the run changes. (UC6.45)
  <!-- ail from: UC6.45, cyber-agentkit#749 -->
- **R346** (derived) A test of a skill that declares an effect on the system (R347) starts no run, and says why, when its settings or its engine would run commands without the sandbox. (UC6.45)
  <!-- ail from: UC6.45, cyber-agentkit#749 -->

## Open questions

None.
