---
description: The default Verification aspect of /skill - eval cases in evals/evals.yaml and an eval folder per part, run on promptfoo in a sandbox, several runs per case against a run without the skill.
tags: [skill-design, aspect, verification, evals, promptfoo]
implements: skill-design.aspects.verification@1
check-script: ../skills/skill/scripts/check-verification.mjs
notice: "One tier of the reference `skill-design.aspects.verification`. Another tier may override it: resolve it with the `reference` skill (`reference load skill-design.aspects.verification`), and read this file only when that cannot run."
---

## Draft

Three things are easy to confuse. An **eval** is a model run of the skill on a case. A **check** grades that run:
a deterministic one (`script`, `regex`, `contains`, `file-exists`, and the like) or a `judge`. An **ordinary test** is
a test in the project's own suite. A deterministic check is not an alternative to an eval: it grades the same run, and
it removes the grader's variation, not the run's. The run is nondeterministic whichever check grades it, which is why
a case runs several times.

A behavior leaves the eval for an ordinary test when a program does the same thing every time: a bundled script,
parsing, validation. Give that script a native test in the project's suite. The eval checks only what the skill's
instructions make the model do: whether it triggers, what it does, and what it reports.

1. **Trigger cases.** Write at least three requests that should fire the skill, phrased the way different users
   would ask, and at least three near misses: requests a user could plausibly make that belong to another job, taken
   from the near misses Trigger listed. Keep each to what a user would type. A near miss is a valid `skip` case only
   when the skill's own description rules it out. Which skill takes a request depends on every skill installed, and a
   test loads only a few, so a case that passes only when another skill takes the request tests the sandbox, not the
   skill. A test shows that a skill fires where it should not; it cannot show that it never does. A name-only skill (see `/skill`'s Trigger)
   is never matched to a request, so write only the near misses for it, as `skip` cases. Give each its own `id`, and
   add it with `skill case add <skill folder> <case id> --prompt <request> --expect fire` (or `skip`).
2. **Outcome cases.** Write at least one case per criterion, and list each criterion in the `criteria` of at least one
   case: a request and the files it works on. Put the files under
   `evals/files/<case id>/`. Use small, made-up inputs; never copy private data into a case. Add and remove a case with
   `skill case add <skill folder> <case id> --prompt <request>` and `skill case remove <skill folder> <case id>`,
   never by deleting or rewriting case folders in the shell.
   `skill case add` also takes `--criteria C1,C2` and `--check <ID>=<script>`, and adds the entry after the last case
   without reformatting the others.
   A case of a part with its own instructions file (Shape) goes in that part's eval folder: add it with
   `--scope <part>`, which writes `evals/<part>/evals.yaml` and puts its files under `evals/<part>/files/<case id>/`.
   A case of `SKILL.md`'s own steps stays in the root scope. Give every case an `id`.
   When a case needs a state plain files cannot hold, such as a git history with a start commit and uncommitted work,
   give it a setup script (`skill case add ... --setup` scaffolds `evals/setup/<case id>.sh`) that makes that state.
   A case whose state is most of another's starts from a copy of that case's script with `--from <case id>`.
   The prompt then holds only the request: never tell the model to run a setup step.
   The setup runs with an empty `HOME`, and the run's `.git/hooks` and `.git/config` are read-only: a write there fails
   with `Read-only file system` or `Device or resource busy`. Install a git hook from a tracked folder instead, with
   `git config --global core.hooksPath "$PWD/hooks"`, which writes the run's own `HOME`, and set any other git config
   with `--global` too. `skill case try <skill folder> <case id>` runs the setup alone, as a run runs it, with no model
   call: it prints the folder's `git status --porcelain` and keeps the folder and home under the skill's results
   path (`try/<case id>/`). A path the setup wrote into the home, such as `core.hooksPath`, names the run's own folder,
   not the kept copy.
   When the skill calls a command-line tool that a run cannot reach, such as `gh` with the network closed, stub it: the
   setup writes an executable into `.skill-test/bin/`, which the runner makes in the run's folder and puts first on
   `PATH` for the setup, the run, and its `script` checks. A stub `gh` that appends its arguments to a log, as
   `printf '#!/bin/sh\necho "$*" >> "%s/.skill-test/gh.log"\n' "$PWD" > .skill-test/bin/gh && chmod +x .skill-test/bin/gh`,
   lets a check such as `script: grep -q "issue create" .skill-test/gh.log` decide the call. `.skill-test/` is not in
   `git status`, so neither the stub nor its log is a change the run made. On `--backend plugin-eval` the folder is
   not on `PATH`.
   When the skill hands work to another skill that has evals of its own, run most cases on a stub of that skill, and
   keep one or two integration cases on the real one. A case on the real skill pays again for work the called skill's
   own evals already test, and fails for that skill's reasons as well as this one's. A stub is a skill that does no
   work: it writes no file, runs no command, and loads no skill, and replies with the canned text of a file beside the
   eval file, such as `stubs/<called skill>.md`, so each case sets what the called skill answers. Keep that file out of
   the case's `files`, which the model can read. A `skill-called` check decides
   from the call log (`.skill-test/skill-calls.jsonl`, as Run says) what this skill sent, such as
   `{ skill-called: { skill: <stub>, with: R2 } }`, and `skill-not-called` that it never called a skill, and the
   other checks grade what this skill did with the canned reply. Name each stub in the case's `stubs`: the skill's
   name, bare or as `<plugin>:<skill>`, and the file with its reply, as Cases says. The skill under test needs no
   setting to make the swap. Write one reply file per answer the case needs, such as `stubs/approved.md` and
   `stubs/blocked.md`, and grade the branch each one leads to in its own case. When the skill calls the stubbed skill
   more than once with different requests, give the stub `replies`, so each call gets the answer it needs, as Cases
   says.
   A run has no user to answer a question, so a case whose skill asks before it writes states the approval in its
   prompt, such as "I approve writing it; don't ask again".
3. **Rubrics.** For each Criteria ID, write the checks that decide it from a run's output. Call them all checks; the
   `evals.yaml` key stays `rubrics`. Prefer a deterministic check: when the criterion names something in the files, the
   git state, or a reply line the prompt can require, a `script` or `regex` decides it. Use `judge` only when no
   deterministic check decides the criterion, and say so to the author.
   A `judge` costs a model call per run and grades less steadily than a deterministic check, so a reply that lists
   parts or asks a question is a `regex` or `contains` check that accepts the ways of saying it, not a `judge`. When a
   `judge` cannot be avoided, name the criterion to the author; the test grades it with the harness's mid-tier model
   unless the author names another with `--judge <model>`. Never write a judge model into a case.
   A check tests what the outcome left behind: a file changed or left unchanged (a `script` on `git status`), a
   report or section present, the options a stop listed, or a skill called (`.skill-test/skill-calls.jsonl`). It
   never tests one exact phrasing or a punctuation mark. Where a check must read the reply's wording, it accepts the
   ways of saying the same thing: "not counted", "uncounted", and "neither is counted"; a label in any case or
   markup, such as `Test budget: over` and ``**`test` budget:** over``; and a path written as `~/`, `$HOME`, or the
   run's absolute home folder. A `not-` check matches only what the criterion rules out, such as offering to run
   `fix`, and not advice against it, such as "don't run `fix`". Where a skill has several stops or branches, describe
   each outcome once, and have every criterion and check for that outcome test the same observable parts.
4. Mark a case `effects: outside` when running it would reach past the sandbox, such as posting to GitHub. It is not
   run. A case that needs the network, such as one that installs a package, lists the hosts it may reach in
   `network`; every other host stays closed. A case whose skill hands a step to a fresh subagent, such as a review by
   an agent that did not write the work, sets `subagents: true`, so its runs get the harness's subagent tool, in both
   arms.
5. Show the cases and rubrics to the author before writing them.

## Cases

The skill's `evals/evals.yaml`:

```yaml
runs: 3            # runs per case; optional
threshold: 2       # runs a criterion must pass out of `runs`; optional
timeout: 300       # seconds one run may take; optional, 300 by default
concurrency: 4     # runs at once; optional; below half the hardware threads by default, never above it
trigger:
  - id: last-release        # names the case; unique in the skill
    prompt: write release notes for the last release
    expect: fire
  - id: summarize-pr
    prompt: summarize this pull request for a reviewer
    expect: skip
  - id: changelog-v2
    prompt: draft the changelog for v2
    expect: fire
    fails: "the description misses 'changelog' (#340)"  # optional; known to fail, with the reason
outcome:
  - id: two-prs
    prompt: write release notes for the changes in this folder
    files: files/two-prs      # copied into the run's folder; optional
    setup: setup/two-prs.sh   # optional; run in the run's folder after the files are committed, before the model starts
    stubs:                    # optional; each skill a run replaces with a stub, and the file holding its reply
      changelog: stubs/changelog.md  # or { replies: [...], reply: ... }, to pick the reply by the call
    criteria: [C1, C2]        # optional; every criterion by default
    effects: outside          # optional; the case is not run
    network: [registry.npmjs.org]  # optional; the hosts its runs may reach (`*.example.com` for subdomains), none by default
    guard: true               # optional; a regression guard, expected to pass without the skill too
    subagents: true           # optional; its runs get the harness's subagent tool, in both arms; off by default
    model: top                # optional; a tier (low, mid, top) or a model ID its runs use, over --model
    checks:                   # optional; per-case checks that replace rubrics.<ID> for this case
      C2:
        - contains: "no merge commits"
    fails:                    # optional; the criteria known to fail, each with the reason
      C2: "keeps the merge commits of a squashed branch (#341)"
rubrics:
  C1:
    - contains: "## Release notes"
  C2:
    - not-regex: "Merge (pull request|branch)"
  C3:
    - judge: Pass when every pull request title in the input appears exactly once.
```

Every case has an ID that is unique in the skill, and the expected result, the result history, `--case`, and a
known-failure mark all name a case by it, never by its place. An outcome case's `id` is required. A trigger case's
`id` is optional: one with none is `trigger-<n>`, its place in the list, so adding or moving a case renames the ones
after it, and VER-17 warns. An `id` is letters, digits, `.`, `_`, and `-`, and never takes the `trigger-<n>` form.

A skill split in parts can group its outcome cases in scopes, one eval folder per part: `evals/<name>/evals.yaml`,
named for the part's instructions file `references/<name>.md`, holds that part's `outcome` cases and nothing else. Its
cases' `files` and `setup` are relative to that folder, such as `evals/<name>/files/<case id>/`. Trigger cases, the
shared settings, and `rubrics` stay in `evals/evals.yaml`, whose outcome cases are the root scope's; the trigger cases
are the trigger scope. A skill with no eval folder has the root and trigger scopes only. `test` refuses an eval folder
named for no instructions file, one that holds more than `outcome`, and two cases with one ID across the files; `check`
fails the first as SHP-21 and the others as VER-1. `skill case` and `skill fails` edit the eval file that lists the
case.

`skill migrate <folder>` moves a skill's evals from one list into scopes without a run. It prints a plan and writes it
only with `--write`. Each trigger case with no `id` gets one made from its prompt; `--id <from>=<id>`, such as
`--id trigger-3=fire-changelog`, picks another. Each outcome case of `evals/evals.yaml` whose ID is `<name>` or starts
with `<name>-` for an instructions file `references/<name>.md` moves into `evals/<name>/evals.yaml`, with its comments
and any files folder, setup script, or stub reply only it names; a path other cases also name stays, and the case names
it from its new folder. The cases that name no instructions file stay at the root. The expected result splits into one per scope,
with each case's known-failure marks. An old trigger entry is matched by its prompt and an old outcome entry by its ID;
each matched entry is carried to the new inputs, marked `carried by migration`, keeping the date it was recorded. A case
whose old entry no longer matches gets none, and an entry already behind its inputs stays stale, so the next `test`
runs only those. The old expected result is kept in `evals/accepted/`. A skill not migrated keeps working as one root
scope.

A case's `setup` names a script, relative to the folder of the eval file that lists it, that each run runs in its folder, in both arms and on both
backends, after the case's files are committed and before the model starts, so the model starts from the state it
makes. The script is not copied into the run's folder. When it exits non-zero, the run is reported as not run, with the
script's output, and counts toward no pass rate.

A case's `stubs` maps a skill name, bare or as `<plugin>:<skill>`, to a file, relative to the folder of the eval file
that lists it, that holds the reply. In each run, in both arms, the skill of that name the run would load, from the
arm's plugin, a plugin it depends on, or the project's skills, is replaced by a stub with the same name and
description: it does no work and replies with the file's text. A skill the run would not load, such as one missing
from the baseline arm, is added as a project skill. A call to a stub is logged under the name called, so a check reads
`.skill-test/skill-calls.jsonl` as it would for the real skill. The replacement is made in the run's own copy, so
`git -C "$SKILL_TEST_PLUGIN" status` stays clean and no installed plugin changes. A case may not stub the skill under
test. `--backend plugin-eval` runs every case on one plugin copy, so it runs no case with stubs: each is reported as
not run with the reason `stubs-unsupported:`, and the test warns with the command that reruns them with
`--sequential`, which makes one `claude plugin eval` call per set of stubs, each on a copy with those stubs in place.
On the default backend `--sequential` runs one run at a time; it is not needed for stubs there.

A stub may instead pick its reply by the call: a mapping of `replies`, a list of entries `{ matches, with, nth, reply }`,
and, optionally, a `reply` for a call no entry answers. `matches` and `with` read the call's arguments as a skill check reads them,
and an entry with neither answers every call. The call takes the reply of the first entry that holds for it; an entry
with `nth` holds only for the nth call to the stub that fits its `matches` and `with`, so put it before the entry with
the same pattern and no `nth`. Each `reply` may be `reply-file` instead, a file of the case's as above, so a long reply
stays out of the eval file. A stub with no `replies`, such as `{ reply-file: stubs/spec.md }`, gives every call the
same reply, as a path does.

```yaml
stubs:
  sdd:spec:
    replies:
      - matches: '^\W*Ask\b'
        reply-file: stubs/ask.md
      - matches: '^\W*Write\b'
        nth: 2                       # the second call that starts with Write
        reply-file: stubs/write-again.md
      - matches: '^\W*Write\b'
        reply-file: stubs/write.md   # every other call that starts with Write
    reply: Nothing to do.            # a call no entry answers
```

A reply, an entry or a stub's own, may also carry the file changes the real skill would make, so a caller that checks
the callee's work with `git diff` or by running tests finds the reply true: `patch`, a diff file of the case's, applied
to the run folder with `git apply`, or `files`, a folder of the case's, copied over the run folder. They are applied
when that reply is picked, before the caller reads it; give one of the two. A patch that does not apply fails the call
with the reason. The checks and the Skill call log stay as they are, and a reply with neither changes nothing.

```yaml
stubs:
  sdd:code:
    replies:
      - matches: '^\W*Fix\b'
        reply: Fixed src/archive.js
        patch: stubs/fix.diff        # applied with git apply
      - matches: '^\W*Add\b'
        reply: Added the module
        files: stubs/after/          # copied over the run folder
```

A stub with `replies`, or with effects, still does no other work: its text tells the model to run one command, a script the runner
places beside it, and to reply with what it prints, or with the `reply` when the command cannot run. On Claude Code
the script reads the call from the run's skill-call log; elsewhere it takes the call's text from the command's input
and keeps its own record of calls in `.skill-test/`, out of git status. Each call is still logged under the replaced
skill's name.

Mark a case `subagents: true` when the skill hands a step to a fresh subagent: without it, a run has no subagent tool
on Claude Code, and a criterion on that step fails in both arms for a reason that is not the skill's. The mark gives
the harness's own subagent tool, by the name its definition gives (`Agent` on Claude Code), to both arms, so the
baseline runs with the same tools. Each subagent a run starts adds to its cost. A Codex run, and a case on
`claude plugin eval`, has the subagent tool whether or not the case is marked, as those harnesses offer it by default.
On a harness whose definition does not say how a run gets one, the marked cases run without it, and the test warns
with `warning: subagents-unavailable:`, naming them.

Mark a case `guard: true` when it keeps a behavior that also passes without the skill, such as one the plugin's CLI
teaches on its own. The report then shows a pass in both arms as expected, not as a skill that adds nothing, and leaves
the criteria only guard cases test out of the gap over the baseline. A guard that fails with the skill still fails. A
case meant to show what the skill adds is not a guard. Mark a case a guard only when every criterion it tests is meant
to pass without the skill; when only some are, split it, or make it harder for the rest.

A criterion that passes without the skill as often as with it, in a case that is not a guard, does not show what the
skill adds: the case is too easy, and `test` warns with `baselinePasses`. Never drop the criterion or stop running it
for that: the pass shows only that the model behaves when nothing pushes the other way, and the check still catches a
skill edit that breaks the behavior. Write a harder case instead, one where the natural move without the skill breaks
the criterion, such as a folder that holds the file the model would wrongly edit, or a second layer that makes reading
one file give the wrong answer. Keep it when the baseline fails it and the skill passes. Mark the case a guard instead
only when the author says the behavior is meant to hold without the skill.

A rubric is a list of checks; a run passes the criterion when every check passes. The checks are `contains`,
`not-contains`, `regex`, `not-regex`, `file-exists` and `file-contains` (`{path, text}`) on the run's folder,
`tool-called`, `tool-not-called` (a tool name, or `{tool, with}` where the call's input must also contain `with`), and `tool-before` (`{first, after}`, each a name or `{tool, with}`) over the run's ordered tool calls with no model call, which fail on a harness that reports none and name the missing, unwanted, or misordered call, `skill-called`, `skill-not-called`, and `skill-before` over the run's skill-call log (`.skill-test/skill-calls.jsonl`) with no model call, `script` (a command run in the run's folder that exits 0 to pass, contained as a setup script is), and `judge` (a statement a named judge decides).

A skill check names a skill, a list of skills, or `{skill, with, matches, count, min}`. A name matches with or without
the plugin prefix (`spec` matches `sdd:spec`), and a stub's name matches its calls. `with` is a text the call's
arguments contain and `matches` a regular expression they match, a list asking for every one; a controller verb at
the start, such as `^\W*Write\b`, is a `matches`. `skill-called` passes on at least one matching call, `count`
exactly that many, or `min` at least that many; with `first: true`, the first call to any of the named skills must be
a matching one. `skill-not-called` passes where `skill-called` would fail, and `skill-before` (`{first, after}`, each a
skill check) passes when the first matching call of `first` comes before that of `after`. A failure names what it
wanted and found, and lists the run's skill calls with their arguments.

A rubric judges every outcome case that tests its criterion by the same checks. When a case needs different checks, give
it `checks`, a mapping of criterion ID to a list of checks of the same kinds. For that case, a criterion listed in
`checks` uses those checks instead of `rubrics.<ID>`:

```yaml
outcome:
  - id: find-none
    prompt: Is there a reference about deploy checklists?
    files: files/repo
    criteria: [C6]
    checks:
      C6:
        - regex: "\\b([Nn]o|[Nn]othing|[Nn]one)\\b.{0,40}\\b(match|reference|found)"
```

A criterion counts as having a rubric (VER-3) when it has `rubrics.<ID>` or when every outcome case that tests it has
`checks.<ID>`. An ID in `checks` that is not a Criteria ID fails VER-3.

A criterion that a run cannot judge cheaply, such as one that needs a real merge request, can rest on an attested
pass instead: `skill attest <folder> <ID> <url>` records that it passed where the link shows, in the skill's real use.
It counts as covered for VER-3 and VER-13, and VER-15 warns that it has no rubric. Only the skill's author attests a
pass, when they ask for one; an agent never records one on its own judgment.

A case or criterion that is known to fail, such as one written to reproduce a failure seen in real use before the
skill is fixed, carries a `fails` mark with the reason, as `it.fails` marks a test: a trigger case's `fails` is the
reason, and an outcome case's is a mapping of the criteria known to fail, each to its reason. A mark needs a reason (a
sentence or a link), and an outcome case marks only criteria it tests. `test` judges a mark at the same threshold as a
pass: below it, the case or criterion is a `known failure (<reason>)`, apart from the passes and failures, and the test
still exits 0; at or above it, `test` reports `fixed? remove the mark` with the command that clears it and exits 1, so a
fix is noticed and no mark outlives its failure. A known failure never counts as a pass: its case gets no expected
entry unless the author accepts it, and `report` shows it with its reason, never as a pass rate. `skill fails <folder>`
lists every mark; `skill fails <folder> <case> [<criterion>] --reason "<text or link>"` adds one or replaces its reason,
and `--clear` clears it, keeping the file's comments and layout. A trigger case is named by its `id`, or `trigger-<n>` when it has none. Only the skill's author
marks a known failure, when they ask for one, with the reason; an agent never adds one to make a test pass or to clear a
check.

## Run

Run `test <skill folder>` with the `/skill` command, as its Run the command says. It runs promptfoo at a pinned version
through `npx`, so the first run downloads it. `judge` checks are graded on the harness the runs drive, by its mid-tier model (`sonnet` on Claude Code); a harness
whose tiers are not known, such as Codex, judges on its own default, and the test warns. The result records the judge
as the portable tier (`mid` when none was named), a versioned ID when one was pinned, or `default` on a harness whose
tiers are not known, never a family alias. Add `--judge <model>` (a tier or a model ID) only when the author named a judge,
`--no-judge` only when the author asks to run without one, which reports the criteria whose checks are all `judge` as
not tested, `--baseline
<folder>` to compare with another version instead of a run without the skill, and `--model <model>` to choose the model
each run uses: a tier (`low`, `mid`, `top`) or a model ID. Without `--model`, each run uses the harness's mid-tier
model (`sonnet` on Claude Code), not its most capable one, and the result records that as `mid`; a harness whose tiers
are not known, such as Codex, runs on its own default, and the test warns. A case's own `model`, a tier or an ID, wins over `--model` for that case: set it
on a case known to need a stronger model, or one a cheaper model does well. A tier the harness does not map is an
error before any run. `small`, the old name of `low`, still runs as `low` for one release, with a `deprecated-tier`
warning. `--model` does not change the judge; only `--judge` does. A skill tested only on a mid-tier model may behave
differently on the model its users run. It saves the result, prints it, and exits 1 when a case or a criterion fails. Each run's result stays local (the
results folder ignores itself). Each save keeps `latest.json` and the 5 most recent past results of the skill, and deletes
older ones. The reply of every run, passed or failed, goes in a file beside the result that its `replies` field names. It also deletes the results of any other skill whose recorded skill folder no longer exists, and leaves a
result with no recorded folder alone. The skill's expected result, which `changed` compares with in later runs, is
kept per scope: `evals/<name>/expected.json` holds the entries of an eval folder's cases, and `evals/expected.json`
those of the trigger and root cases, with the settings of the last write and the attested passes. A single
`evals/expected.json` for every case is still read, and the next write splits it. It holds one entry per case, keyed by
its ID: its result per criterion, the model, when it
was recorded, and the hashes of its definition and its scope's inputs. A case with no entry whose runs pass gets one;
add `--accept` to write the entry of every case the run finished, or run `skill accept <folder>` to do the same from
the newest saved result (`--case <id>` for the one that ran that case, `--result <file>` for one file) without running. Either leaves every other entry as it was, so a run of some cases updates
those cases only; a case with a run at the usage limit gets none, and a case no longer in the evals loses its entry. A
criterion's expected result is computed from the entries of the cases that test it, with the oldest date when they
differ. With no `--case`, `test` runs only the stale cases: a case with no entry, or whose own definition (its entry,
files, setup script, and the rubrics it tests) or an input of its scope changed since its entry was recorded. A scope's
inputs are derived from the skill: an instructions file's scope reads that file, every file it links or names and
every reference it loads by name, in turn, its eval folder, and the sections of `SKILL.md` every part reads (a router
table row belongs to the scope of the file it links); the root scope reads the whole `SKILL.md` body and what it
reaches; the trigger scope reads the description and the descriptions of the plugin's other skills. A named reference
counts as the content a run resolves; whitespace and line wrapping are no change; a change to built scripts, the
harness, or the Verification implementation selects no case and is reported. `--all` runs every case.
`skill carry <folder> --scope <scope> --reason "<why>"`, with `trigger`, `root`, or an eval folder's name, or `--case <id>`, carries entries forward to the
current inputs without a run, for a change that alters no behavior; a carried entry is shown as carried, never as a
pass from a run. Each accept that replaces or drops an entry moves the file of the scope it changes to that scope's
`accepted/` folder beside it, keeping the 3 newest, and the report's `moved` names the cases whose pass rate changed across them
and this run. `expected.json` is
optional, and the checks do not require it. Each run makes model calls:
say so before the first run in a session.

- The default is `runs: 3` and `threshold: 2`. A criterion passes when it passes in at least `threshold` runs.
- Each run starts in a fresh copy of the case's files, which is a git repository with those files committed (a local
  throwaway identity; the installed skill is excluded from `git status`), so a skill or a `script` check can use git. It has no user configuration, memory, or user-level skills, and
  only the skill under test installed, through promptfoo's Claude Agent SDK provider and Claude Code's own login. Web
  tools are off, and each run stops at 20 turns or $0.50.
- A skill developed in a plugin (a folder above it holds `.claude-plugin/plugin.json`, and the skill is in that
  plugin's skills folder) runs inside a copy of that plugin from the working copy, loaded through the provider's
  `plugins` option, so it reads the plugin's references and other skills as an install would. It is then called
  `<plugin>:<skill>`. The baseline loads the same copy without the skill, or with the `--baseline` version in its place.
  The copy leaves out `node_modules`, `.git`, and each skill's `evals/` folder, so a run cannot read the checks it is
  graded on; a skill not in a plugin is installed without its `evals/` too. The runner reads the cases, and places
  their `files` and `setup`, from the original. Each run gets a copy of its own, committed in a git repository, and a
  `script` check finds it at `$SKILL_TEST_PLUGIN`: `git -C "$SKILL_TEST_PLUGIN" status --porcelain` tells whether the
  run changed the installed plugin, and `node "$SKILL_TEST_PLUGIN/skills/<skill>/scripts/<script>"` runs its scripts.
  Once the run ends, and before its checks run, each skill's `evals/` folder goes back into the copy from the original,
  left out of its git status, so a check runs a helper kept there, as
  `node "$SKILL_TEST_PLUGIN/skills/<skill>/evals/setup/calls.mjs"`, while the run itself never could read it.
- When that plugin declares `dependencies` in its `plugin.json`, both arms load each plugin it depends on, and each one
  those depend on, since Claude Code does not start a plugin without them. Each comes from a folder passed with
  `--plugin <folder>` (repeatable, matched by the folder's manifest `name`), else from Claude Code's installed plugins,
  a user-scope install first. A run reads a dependency's copy but cannot write it. When one is found in neither, `test`
  stops with `error: dependency-missing:` and names it. Before the first run, `test` also asks Claude Code whether each
  plugin a run loads does load (`claude plugin list`, which spends nothing), and stops with `error: plugin-load:` and
  Claude Code's reason when one does not, so no case is scored on a run that loaded no skill. When that check cannot
  run, such as with no `claude` on `PATH`, the test warns and goes on.
- Each run records every skill it calls in `.skill-test/skill-calls.jsonl`, one JSON line `{"skill", "args"}` per call,
  excluded from `git status`. The skill checks (`skill-called`, `skill-not-called`, `skill-before`) decide from it
  what a skill handed to another, such as the description a skill passed to `/skill create`; a `script` check may
  read it for what they cannot ask.
- Each run's `HOME`, `XDG_CONFIG_HOME`, and `CLAUDE_CONFIG_DIR` point at fresh empty folders, on every platform, so
  a skill's own CLI run through Bash finds no user references or plugins, no installed Claude Code plugin or claude.ai
  connector is loaded, and the Bash tool sources no user shell snapshot. Claude Code's login still works because
  `CLAUDE_SECURESTORAGE_CONFIG_DIR` tells it where its credentials are: the real Claude config folder on Linux and
  Windows, and on macOS the keychain entry of the real config folder. No credential is copied or linked, and
  `ANTHROPIC_API_KEY` or `CLAUDE_CODE_OAUTH_TOKEN` pass through when set. Before the first run, `test` asks Claude
  Code whether a run is logged in, which spends nothing. When it is not, `test` stops with `error: login:` and says
  why: Claude Code is not logged in at all, or it is but no longer takes the login through that variable, with what
  to set instead. The folder of the `node` running the test goes first on `PATH`, since a version manager's shim
  reads its config from the home folder; another tool a shim provides may not run.
- Each Claude Code run is contained to its folder, as its harness definition declares (`containment`). The file tools read and write only the run's folder, its home, and its own
  plugin copy (`$SKILL_TEST_PLUGIN`). Shell commands run in Claude Code's sandbox (bubblewrap and socat on Linux and WSL, Seatbelt on
  macOS), which hides the home folders and the system temp folder; system folders that hold programs stay readable.
  The network is closed but for the hosts the case lists in `network`. When the sandbox cannot start, `test` stops
  with `error: sandbox:` rather than run a command outside it. The result's `blocked` lists what a run tried and was
  refused (`read`, `write`, or `network`, with the path or host), naming the case, arm, and run. A file tool's refusal
  and a host the sandbox denies are always listed; a shell read is listed when the command names the path, so a path
  a command builds as it runs is still refused but may go unlisted.
- A setup script and a `script` check are shell the case's author wrote, so each runs contained, on every harness, in
  Anthropic's sandbox runtime (`@anthropic-ai/sandbox-runtime`, which `test` installs with `npm` at a pinned version): it
  writes only to the run's own folders and reaches no network. When that sandbox cannot start (on Linux and WSL it
  needs bubblewrap, socat, and ripgrep), `test` stops with `error: sandbox:` and runs no script outside it.
- The sandbox settings are data: the YAML reference `skill-design.test.sandbox`, which names a template in `extends`
  and may change any of its settings key by key (`shell`, `scripts`, `fileTools`, `hook`). The plugin ships two
  templates. `skill-design.test.sandbox.claude-code`, the default, is the sandbox the two items above describe.
  `skill-design.test.sandbox.folder-only` runs shell commands, setup scripts, and `script` checks with no sandbox and
  with the network open, on both engines, for a machine that cannot run the sandbox. Each run still gets a fresh
  folder holding only the skill and its case files, an empty home and config folder, so no other skill or plugin
  loads, and file tools that reach only the run's folder. `--sandbox <template>` on `test` or `skill case try` loads
  `skill-design.test.sandbox.<template>` for one run, and `default` names `claude-code`; a tier may add a template of
  its own the same way. Only the managed, repo, and user tiers choose or change the settings, the file-tool limits
  included; another plugin's copy, a skill's own, and a project section are not read. An unknown key, a bad value, or
  an open network inside a sandbox stops the test before any run with `error: sandbox-invalid:`. A result whose
  shell commands had no sandbox lists in `wroteOutside` each path outside the run's folders that a shell command named
  and changed; a write to a path a command builds as it runs goes unlisted, and with no sandbox a shell command can
  write anywhere the user's account can. To make folder-only the default for a repository, write
  `.agents/references/skill-design.test.sandbox.meta.md` holding
  `extends: [cyber-agentkit/skill-design.test.sandbox.folder-only]` beside a `skill-design.test.sandbox.yaml` of only
  the settings to change, or the same files under `~/.agents/references/` for one user.
- When the skill's folder is outside the repository (`--root`, else the one holding the current directory), `test`
  lists each setup script and `script` check before the first run, with `warning: untrusted-scripts:`, and runs none of
  them unless `--trust-scripts` is given; the cases that need them are reported as not run. Read them before passing
  it. `vet` runs no script of a skill.
- Each case runs twice over: once with the skill and once without it, which is the baseline. An outcome case reuses
  its expected entry's baseline runs while nothing a run without the skill depends on changed (its prompt, files,
  setup, and stubs, the shared settings, the run count and time limit, what the plugin shows a run without the skill,
  the harness and sandbox, the provider's version, the model ID the runs ran on, or the name passed when the harness
  reports none, and the judge), and the result names the result they
  come from. Of the plugin's other skills, that key covers each one's name and description, and the whole folder of
  only those its recorded baseline runs called; a run that reads another skill's files without calling it is a known
  limit. A case that runs its recorded baseline again is listed with the part of that key that changed, naming each
  called skill that changed. When only how the runs are graded changed, a `judge` check alone, the saved baseline
  replies are graded again instead, and the result lists the case under `baselineRegraded`; a changed criterion with
  any other check runs the baseline again. `--no-baseline` runs the arm with the skill alone; its
  result records that it has no baseline and reports no `baselinePasses`.
- At most `concurrency` runs go at once: by default the largest number below half the machine's hardware threads (7 of
  16), and at least 1. A larger `concurrency` is lowered to that.
- `skill test <folder> --case <id>` (repeatable) runs only the named cases, by ID: a case's `id`, or `trigger-<n>` for a trigger case with none. The result is
  marked partial, and is compared with those cases' expected entries only; accepting it writes theirs only.
- A run stops after `timeout` seconds (300 by default, set in `evals.yaml`); its Claude process and the shells and commands it started are killed, and it counts as not run with the reason `time limit`. A process stuck in uninterruptible disk sleep cannot be killed; the test stops waiting for it and goes on.
- A run that errors or hits its time or token limit counts as not run, never as a pass.
- In a run, one shell command stops after 30 seconds unless the model asks for longer, and after 2 minutes at most;
  it is stopped, not moved to the background, so a runaway command such as `find /` costs seconds, not the whole run.
  A skill under test cannot start a background command.
- A trigger case runs only with the skill. It passes when the skill fired (`expect: fire`) or did not (`expect: skip`) in at least `threshold`
  runs. A trigger run is cut short: it ends at the first skill the model calls, counting as fired only when that is the skill under test, or after three turns, so it does not go on to do the whole job. Running out of those turns is not an error.

### Other harnesses and backends

Runs drive Claude Code by default. Where a run keeps its config, skills, plugins, and login comes from the harness's
own definition (`headlessInvocation(<harness>).isolation` in the library), not from code written for one harness.

- `--harness codex` runs each case through `codex exec --json`, writing only inside the run's folder
  (`--sandbox workspace-write`) and keeping no transcript. The skill goes under `.agents/skills/<skill>/`. Codex keeps
  its login inside its config folder (`CODEX_HOME`), so that folder stays the real one, and `--ignore-user-config
  --ignore-rules` keep its `config.toml`, plugins, and rules out. The global `$CODEX_HOME/AGENTS.md` still loads; the
  test warns about it. A skill counts as used when a command reads its `SKILL.md`; a trigger run ends there. Codex has
  no flag to load a plugin folder, so a skill developed in a plugin gets that plugin's skills as project skills,
  without its references. Those skills are copies, so a check on `$SKILL_TEST_PLUGIN` does not see a change the run
  made to them. Name the model with `--model`, as Codex's own default may not be on the account. Codex
  reports no cost. Its definition declares no containment, so skill test does not contain a Codex run: only Codex's
  own `workspace-write` sandbox applies, a run may read outside its folder, `network` does not apply, and the
  result lists nothing as blocked. The test warns about it.
- `--backend plugin-eval` runs the cases on Claude Code's own `claude plugin eval` instead of promptfoo. The cases
  become an eval suite (`skill-test-evals/<case>/case.yaml`) in a copy of the skill's plugin, or in a plugin made for
  the skill, and its JSON result is read into the same result. Each run starts in a git repository holding the case's
  files, made by a scaffold script, which then runs the case's setup script in the same sandbox, installed for the run.
`claude plugin eval` has no custom-code graders, so a criterion with a `script`
  check is reported as not tested; the other checks become `regex` graders, and `judge` an `llm` grader. Trigger
  cases run with the plugin only, and stop at three turns. The baseline is the run's own no-plugin arm, or, for a
  skill in a plugin or with `--baseline`, a second run on a copy of the plugin without the skill or with that
  version. It drives Claude Code only. `claude plugin eval` runs each case itself, so skill test's containment does
  not reach it: a run may read outside its folder, `network` does not apply, and the result lists nothing as
  blocked. The test warns about it. `claude plugin eval` loads no plugin but the one it tests, so for a skill whose
  plugin declares `dependencies` the test stops with `error: dependency-unsupported:` before any run; test it on the
  default backend. It stops with `error: plugin-load:` when the plugin does not load, as the default backend does.

## Criteria

- **VER-1** [script] When the skill has an eval file, `evals/evals.yaml` exists, and it and each eval folder's
  `evals.yaml` follow the format in Cases: among others, every `fails` mark has a reason and names only criteria its
  case tests, an eval folder's file holds its `outcome` cases only, and no ID names two cases across the files.
- **VER-2** [script, warning] It has at least three `skip` trigger cases, and at least three `fire` ones unless the skill is
  name-only.
- **VER-3** [script] Every Criteria ID has a rubric, and every rubric names a Criteria ID.
- **VER-4** [script] Every `files` folder, `setup` script, and `stubs` reply file (each `reply-file` and `patch` of a stub with
  `replies` too, and each `files` folder of one) an outcome case names exists.
- **VER-5** [script] `threshold` is between 1 and `runs`.
- **VER-6** [read, warning] Each `skip` case is a request a user could plausibly make that belongs to another job, not
  an unrelated one, and the skill's own description rules it out, not another skill being installed to take it. A
  case another skill takes is still valid when that skill ships in the same plugin: it is always installed beside the
  skill, and the test loads it. Only a skill from outside the plugin is the case this check rules out.
- **VER-7** [read, warning] Each rubric decides its criterion, not something easier that happens to go with it.
- **VER-8** [read] No case holds private data, such as real names, tokens, or customer text.
- **VER-9** [script, warning] No outcome case's prompt tells the model to run a setup script; that step is the case's
  `setup`.
- **VER-10** [read] Each check tests what the outcome left behind (files changed or unchanged, a report present,
  options listed, a skill called), not one exact phrasing or a punctuation mark; a check that reads the reply's
  wording accepts the ways of saying the same thing, and a `not-` check matches only what the criterion rules out.
- **VER-11** [script, warning] No `contains`, `not-contains`, `regex`, or `not-regex` check is a punctuation mark
  alone: once a regex's escapes such as `\b` and `\s` are dropped, its value holds a letter or a digit.
- **VER-12** [script, warning] No outcome case's setup script writes under `.git/hooks` or to the repository's git
  config (`git config` without `--global`, or a write to `.git/config`): both are read-only in a run.
- **VER-13** [script, warning] Every Criteria ID is listed in the `criteria` of at least one outcome case; a case with
  no `criteria` lists them all.
- **VER-14** [read, warning] No `judge` check decides a criterion that names something in the files, the git state, or
  a reply line the prompt can require; a `script` or `regex` would decide it.
- **VER-15** [script, warning] No criterion rests on an attested pass alone, every attested pass in
  `evals/expected.json` names a Criteria ID, and none is stale: each was recorded on the skill's current `SKILL.md` and `references/`.
- **VER-16** [script, warning] No case or criterion is marked known to fail; the warning lists every mark with its reason,
  so none is forgotten.
- **VER-17** [script, warning] Every trigger case has its own `id`; the warning names each one with none by its
  `trigger-<n>`.
- **VER-18** [script, warning] No case is stale: each has an entry in `evals/expected.json` recorded against its own
  definition and its scope's inputs as they are now. The warning names each stale case's scope and the input that
  changed, or that it has no entry, from the files alone.
- **VER-19** [script, warning] No expected entry is carried forward without a run; the warning lists each carried
  entry with its reason and date, so none reads as a pass from a run.
- **VER-20** [script, warning] The skill has an eval file: `evals/evals.yaml`, or an eval folder's `evals.yaml`. With
  none, `skill test` has nothing to run, the warning names any file under `evals/` in another format, and every other
  Verification check is skipped.

## Fix

- VER-1 to VER-5, and VER-20: write or correct the file as Draft and Cases say. For VER-20, offer to write the eval
  file as Draft says, carrying over the cases of a file in another format when there is one; write it only on yes.
- VER-6: replace the case with a near miss Trigger listed, or ask the author for one. For a case only another skill
  would reject, drop it, or ask the author whether to mark it known to fail with that reason (`/skill fails`).
- VER-7: rewrite the rubric, and use `judge` only when no deterministic check decides the criterion.
- VER-8: replace the data with made-up data of the same shape.
- VER-9: move the step into a setup script (`skill case add ... --setup` scaffolds one for a new case), name it in the
  case's `setup`, and leave only the request in the prompt.
- VER-10 and VER-11: rewrite the check to test what the outcome left behind, as Draft's Rubrics say: a `script` on
  the files or the skill calls, or the parts of the reply that outcome always has, such as lettered options for a
  stop. Widen a wording check to the ways of saying the same thing, and narrow a `not-` check to what the criterion
  rules out. Keep what the criterion asks for.
- VER-12: install a hook from a tracked `hooks/` folder with `git config --global core.hooksPath "$PWD/hooks"`, and set
  any other git config with `--global`, as Cases says. Try the setup with `skill case try`.
- VER-13: list the criterion in the `criteria` of an outcome case that tests it, or add a case for it with
  `skill case add ... --criteria`.
- VER-14: replace the `judge` with a `script` or `regex` on the files, the git state, or the reply line.
- VER-15: an attested criterion with no rubric may stay so when a run cannot judge it cheaply; otherwise give it a
  rubric. For a stale attested pass, ask the author to check the changed skill in real use again and record the new
  evidence; never record it for them.
- VER-18: run `skill test` with no case named, which runs exactly the stale cases, and accept the result once it shows
  no criterion worse than before. For a change that alters no behavior, the author may carry the entries forward
  instead (`skill carry`); never carry them for the author.
- VER-19: leave a carried entry while its reason holds; the next `test` that runs its case replaces it.
- VER-16: leave the mark while the failure is known; fix the skill, and once `test` reports `fixed?`, ask the author
  whether to clear it. Never clear a mark, or add one, on your own judgment.
- A `baselinePasses` entry of the latest `test` result, a warning: for each case it names, draft a harder case for its
  criterion, one where the natural move without the skill breaks it, such as a folder that holds the file the model
  would wrongly edit, or a second layer that makes reading one file give the wrong answer. Add it with `skill case
  add`, in the scope of the part it concerns, and run it alone with `skill test --case <id>` within the test budget.
  Keep it when the baseline fails it and the skill passes; otherwise remove it with `skill case remove` and report the
  attempt. When the author says the behavior is meant to hold without the skill, mark the case `guard: true` instead.
  Never remove, weaken, or stop testing the criterion, and never mark a guard on your own judgment.
- VER-17: give each trigger case an `id` that names what it asks, such as `changelog-v2`. Its expected entry and
  history are under `trigger-<n>`, so the case reads as new until its next entry is saved or accepted; move a
  known-failure mark with it.

## Enhance

- A trigger miss or a wrong result seen while the skill was used: add it as a case, in the scope of the part it
  concerns.
- A case that passes with and without the skill alike, as `baselinePasses` lists it: it does not show what the skill
  adds. Offer a harder case, or a guard, as Fix says for a `baselinePasses` entry.
- A `judge` rubric that a deterministic check could replace (VER-14).
- A behavior of a bundled script that an eval checks: move it to an ordinary test in the project's suite.
- A check that failed a run whose reply did the right thing: rewrite it as VER-10 says, and replay the saved replies
  (the result's `replies` file) to show the right replies now pass and a wrong one still fails.
