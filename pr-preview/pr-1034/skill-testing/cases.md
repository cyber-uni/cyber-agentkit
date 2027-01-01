# Writing eval cases

> The evals.yaml format, trigger and outcome cases, the checks that grade a run, setup scripts, stubs for called skills, and eval folders per part.

A skill keeps its cases in `evals/evals.yaml`. Every case has an `id`, and everything that names a case later, such as
`--case`, the expected result, and a known-failure mark, names it by that ID, never by its place in the list.

```yaml
runs: 3            # runs per case; optional
threshold: 2       # runs a criterion must pass out of `runs`; optional, more than half by default
timeout: 300       # seconds one run may take; optional, 300 by default
trigger:
  - id: last-release
    prompt: write release notes for the last release
    expect: fire
  - id: summarize-pr
    prompt: summarize this pull request for a reviewer
    expect: skip
outcome:
  - id: two-prs
    prompt: write release notes for the changes in this folder
    files: files/two-prs
    criteria: [C1, C2]
rubrics:
  C1:
    - contains: "## Release notes"
  C2:
    - not-regex: "Merge (pull request|branch)"
```

Add and remove cases with `skill case add` and `skill case remove`, never by editing case folders in the shell.
`skill case add` adds the entry after the last case without reformatting the others.

## Trigger cases

A trigger case is a request and whether the skill should fire on it. Write at least three of each: requests phrased the
way different users would ask, and near misses, requests a user could plausibly make that belong to another job.

```sh
npx -y cyber-agentkit skill case add skills/release-notes changelog-v2 --prompt "draft the changelog for v2" --expect fire
```

- A trigger run happens with the skill only. It ends at the first skill the model calls, and counts as fired only when
  that skill is the one under test. A run that reaches three turns first is cut short, and that is not an error.
- A `skip` case is valid only when the skill's own description rules the request out. Which skill takes a request
  depends on every skill installed, and a test loads only a few, so a case that passes only because another skill takes
  the request tests the sandbox, not the skill.
- A test shows that a skill fires where it should not. It cannot show that it never does.
- A skill that another skill loads by name, and that no user request should match, gets only `skip` cases.
- A trigger case's `id` is optional. One with none is `trigger-<n>`, its place in the list, so adding a case renames the
  ones after it. `skill check` warns about each one without an `id`.

### Run a case beside the skill that should take it

A request that belongs to another plugin's skill has nowhere to go in a test, so the agent may pick the nearest skill
it sees. List that skill in the case's `beside`, as a saved copy of its front matter:

```yaml
trigger:
  - id: add-a-dependency
    prompt: Add tracer@acme to my plugin's declared dependencies.
    expect: skip
    beside: [files/universal-plugin.md]
```

```markdown
---
name: universal-plugin:init-universal-plugin
description: The other skill's description, copied as it is.
---
```

- Each path is relative to the eval file. The copy holds `name` and `description`. It is a copy, not the installed
  plugin, so a result does not depend on the computer. Update it when the other skill's description changes.
- Each run of the case offers the agent a skill of that name and description that does no work. It is offered without
  the plugin prefix, which only names it in the result.
- `expect` keeps its meaning: `skip` passes when the skill under test does not fire. The result also says which
  `beside` skill took the request, as `universal-plugin:init-universal-plugin took 3 of 3`, or that none did.
- A change to a copy makes its case stale, and no other case.
- A copy may not take the name of the skill under test, of another skill the test loads, or of another copy of the case.
  A missing file, or one with no `name` or `description`, stops the test before any run.
- An outcome case takes no `beside`; it replaces a skill it calls with [`stubs`](#stubs).
- The `plugin-eval` backend reports such a case as not run. Run it on the default backend.

## Outcome cases

An outcome case is a request and the files it works on. Put the files under `evals/files/<case id>/`, small and made
up. Never copy private data into a case. Each run starts from a fresh copy of them.

| Key | Holds |
| --- | --- |
| `prompt` | The request, as a user would type it. A run has no user to answer a question, so a skill that asks before it writes needs the approval in the prompt |
| `files` | A folder copied into the run's folder |
| `setup` | A script that makes a state plain files cannot hold, such as a git history |
| `criteria` | The criteria the case tests; every criterion by default |
| `checks` | Per-case checks that replace `rubrics.<ID>` for this case |
| `stubs` | Skills a run replaces with a stub, and the file holding each reply. `commands` lists the [commands](#command-stubs) it replaces |
| `guard` | `true` for a regression guard that is expected to pass without the skill too |
| `network` | The hosts a run may reach; none by default |
| `effects` | `outside` for a case that would reach past the sandbox, such as posting to GitHub; it is not run. [Stub the command](#command-stubs) instead to run it. `none` says the case reaches none of the [effects the skill declares](#declare-a-skills-effects) |
| `subagents` | `true` when the skill hands a step to a fresh subagent, so both arms get the harness's subagent tool |
| `model` | A tier (`low`, `mid`, `top`) or a model ID its runs use, over `--model` |
| `costCap`, `turnCap` | More room for a case whose runs stop at the default cap |
| `fails` | The criteria known to fail, each with its reason; see [When a case fails](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/skill-testing/failures/#known-failures) |
| `category` | `corpus`, `acceptance`, `trigger`, `unit`, or `edge`. An outcome case is `acceptance` when this is left out. See [Categories and the score](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/skill-testing/cases/#categories-and-the-score) |

Every criterion of the skill's `## Done when` needs a check, and at least one case that tests it.

### Fields and staleness

A case goes stale when what it runs or checks changes. Every field a case holds is one of three kinds, and only the
first is hashed:

| Kind | Fields | Editing one |
| --- | --- | --- |
| Behavioral | `id`, `prompt`, `expect`, `model`, `files`, `setup`, `stubs`, `beside`, `criteria`, `checks`, `effects`, `network`, `subagents`, `guard` | Stales the case |
| Run bound | `costCap`, `turnCap` | Leaves the case current; a cap bounds a run and changes no result |
| Annotation | `fails`, `notes`, `comment`, `priority`, `edges`, `category` | Leaves the case current; no rerun and no `skill carry` |

`notes` is free text for why a case fails, the issue that tracks it, or why a check is weak. It is either one text, or a
mapping of a criterion ID marked in `fails` to the text for that mark. Adding, editing, or clearing a `fails` mark does not
stale the case. The next `skill test` still judges the mark against the saved result: below the threshold it is a known
failure, and at or above it the test reports `fixed?` until the mark is cleared.

A field in none of these kinds is unclassified. It is not hashed, so a field a later version adds never stales cases by
accident, and `skill test` warns `unclassified-field` for each one until it is classified.

### Categories and the score

Each case has one category. `skill test` and `skill report` show one score for that result: the weighted mean of the
category pass rates, over the categories that have a verdict. A case passes when it meets the threshold. Cases in a
category that have a verdict count equally, and a category is weighed once.

Coverage is separate. For a category it is how many of its cases have a verdict. Overall it is how much of the weight
those cases carry.

| Category | What it is | When it is the default | Weight |
| --- | --- | --- | --- |
| `corpus` | A curated case taken from real use | never; someone sets it | 5 |
| `acceptance` | Written from the spec, the intent, or a criterion | an outcome case | 5 |
| `trigger` | The skill fires or skips | a trigger case | 3 |
| `unit` | One narrow behavior, still a model run | never | 2 |
| `edge` | An unusual or deferrable path | never | 1 |

There is no `extension` category. A secondary path the author would release on is `acceptance`. One they can defer is
`edge`. A guard stays a mark. An acceptance case that is also a guard counts as `acceptance`.

The shipped weights are the default. Override any of them in the root `evals/evals.yaml`:

```yaml
weights:
  edge: 2
```

A category left out of `weights` keeps its shipped weight. Changing a weight or a category does not stale a case. The
next report scores the saved verdicts with the weights and categories the evals hold now. The score belongs to one
result, the harness and model that result names. Pass rates from two results are not averaged. A case that ran on
another model than the result's is left out of this score. A known failure, and a case that did not run, have no
verdict.

The category also sets run order: corpus and acceptance run first, then trigger, unit, and edge. That order, the
rounds a test runs in, and how `--estimate` prices a budget prefix are in
[How a test runs](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/skill-testing/runs/#order). Load-bearing coverage changes that order only; it does
not change the category rate.

## Checks

A rubric is a list of checks under a criterion's ID. A run passes the criterion when every check passes.

| Check | Decides from |
| --- | --- |
| `contains`, `not-contains`, `regex`, `not-regex` | The run's reply |
| `file-exists`, `file-contains` | The run's folder; `file-contains` takes `{path, text}` |
| `tool-called`, `tool-not-called`, `tool-before` | The run's ordered tool calls, with no model call. They fail on a harness that reports none |
| `skill-called`, `skill-not-called`, `skill-before` | The run's skill-call log, `.skill-test/skill-calls.jsonl`, with no model call. It holds each call to a [stub](#stubs) |
| `command-called`, `command-not-called` | The run's calls to the [commands it stubs](#command-stubs), with no model call |
| `script` | A command run in the run's folder that exits 0 to pass |
| `judge` | A statement a model decides |

Prefer a deterministic check. A `judge` costs a model call per run and grades less steadily, so use it only when no
`script` or `regex` can decide the criterion. The test names the criteria a judge decides, and grades them with the
harness's mid-tier model unless you pass `--judge <model>`. Never write a judge model into a case.

A check tests what the outcome left behind: a file changed or left alone, a report or section present, the options a
stop listed, a skill called. It does not test one exact phrasing or a punctuation mark. A check that must read the
reply's wording accepts the ways of saying the same thing, and a `not-` check matches only what the criterion rules out.

A skill check names a skill, a list of skills, or `{skill, with, matches, count, min}`. A name matches with or without
the plugin prefix, so `spec` matches `sdd:spec`.

## Setup scripts

A case's `setup` runs in the run's folder after its files are committed and before the model starts, in both arms. The
prompt holds only the request and never tells the model to run a setup step. Scaffold one with `skill case add
--setup`, and run it alone, with no model call, to see the state it makes:

```sh
npx -y cyber-agentkit skill case try skills/release-notes two-prs
```

The setup runs with an empty `HOME`, and the run's `.git/hooks` and `.git/config` are read-only. Install a git hook from
a tracked folder with `git config --global core.hooksPath "$PWD/hooks"`, and set any other git config with `--global`
too.

When the skill calls a command-line tool a run cannot reach, such as `gh` with the network closed, the setup writes an
executable into `.skill-test/bin/`. The runner puts that folder first on `PATH` for the setup, the run, and its
`script` checks.

## Stubs

When a skill hands work to another skill that has evals of its own, run most cases on a stub of it and keep one or two
integration cases on the real one. A stub does no work. It has the same name and description as the skill, and replies
with the text of a file beside the eval file, such as `stubs/approved.md`. A `skill-called` check then decides what
this skill sent, and the other checks grade what it did with the canned reply.

```yaml
stubs:
  sdd:spec:
    replies:
      - matches: '^\W*Ask\b'
        reply-file: stubs/ask.md
      - matches: '^\W*Write\b'
        nth: 2
        reply-file: stubs/write-again.md
    reply: Nothing to do.
```

An entry holds for a call that matches its `matches` or `with`, and the first one that holds answers. `nth` holds
only for that call number. A reply may also carry the file changes the real skill would make, as a `patch` applied with
`git apply` or a `files` folder copied over the run's folder. A case may not stub the skill under test.

The stub of a skill with `context: fork` runs on a subagent too, so its reply returns to the caller as the skill's does.
It keeps the skill's `agent`. A stub that picks its reply by the call, or changes files, runs a script that the agent's
tools may not allow, so it leaves `agent` out.

A call to a stub counts for a skill check however the model makes it. A model that already holds the stub's text may
run the stub's reply script again from a shell, with no skill call. The log records that call under the stub's name
without the plugin prefix, and a call made with the skill tool is still counted once.

## Command stubs

A skill may end in an effect no run should have: it ends a session, sends a message, or publishes. List the commands that
make the effect under `stubs.commands`, and each run finds a stand-in for them first on `PATH`. A stand-in records the
call, prints nothing, and exits 0.

```yaml
outcome:
  - id: reports-then-locks
    prompt: write the report, then lock the screen in two minutes
    stubs:
      commands: [lock-screen, lock-screen.exe]
    checks:
      C3:
        - command-called: { command: lock-screen, matches: '--delay 120\b', count: 1, after-file: report.md }
```

`command-called` and `command-not-called` name a command, a list of commands, or a mapping:

| Key | Holds |
| --- | --- |
| `command` | The command, or a list of them |
| `with`, `matches` | A text the arguments contain, or a regular expression they match. The arguments are joined with spaces |
| `count`, `min` | Exactly this many calls, or at least this many; at least one when both are left out |
| `after-file` | Counts only a call made after this file of the run's folder was last written |

- The calls are in `.skill-test/command-calls.jsonl`, one JSON line each with `command`, `args`, and `at`, for a `script`
  check that needs more. A call the setup script or a check makes is not the run's, and no `command-` check counts it.
- A stand-in catches a command found on `PATH`. It cannot catch one called by its path, such as `/usr/bin/lock-screen`,
  so a skill that has such an effect makes it through one script that calls the command by name.
- To have a command print something, write your own executable into `.skill-test/bin/` in a
  [setup script](#setup-scripts), and leave the command out of `stubs.commands`.
- A case marked `effects: outside` is not run, whatever it stubs. Remove the mark once the stubs cover its effect.
- A command run through `sudo` is found as `sudo`, so stub that name too.
- The `plugin-eval` backend reports a case that stubs a command as not run. Run it on the default backend.

### Declare a skill's effects

A skill that changes something outside its own files says so in its front matter, as one string of names separated by
spaces:

```yaml
metadata:
  effects: system:power net:github-write
```

Each name is `<area>:<effect>`. `skill check` knows the commands behind `system:power`, `net:npm-publish`, and
`net:github-write` (merging, releases, and deleting a repository). Any other name can be declared too. The check then
reports an `effects` aspect, all of it warnings:

| Check | Warns when |
| --- | --- |
| `EFF-1` | The effect is made in more than one script, or its script takes no override or dry-run switch from the environment, such as `"${LOCK_CMD:-lock-screen}"`, or calls the command by its path, which no stub replaces |
| `EFF-2` | An outcome case neither stubs the command nor is marked `effects: outside`. Mark a case that reaches no effect `effects: none`; that does not stale it |
| `EFF-3` | A script makes one of the known effects, and the skill does not declare it |

A skill that declares nothing and makes no known effect gets no such report. The checks read the scripts as text, so a
command whose name is built as the script runs is not found.

`skill test` runs a skill that declares a `system:` effect only in the sandbox: with `--sandbox folder-only`, or on the
`plugin-eval` backend, it stops with `error: effect-uncontained:` before any run.

## Eval folders

A skill split in parts can group its outcome cases by part. An eval folder `evals/<name>/` holds the cases of
`references/<name>.md`:

```text
evals/
  evals.yaml            trigger cases, shared settings, rubrics, and the root outcome cases
  expected.json
  test/
    evals.yaml          outcome cases of references/test.md, and nothing else
    files/<case id>/
    expected.json
```

An eval folder holds `outcome` and nothing else. Its cases' `files` and `setup` are relative to that folder. The trigger
cases, the shared settings, and the rubrics stay in `evals/evals.yaml`, whose outcome cases form the root scope. The
trigger cases form the trigger scope. Pass `--scope <part>` to `skill case add` to put a case in a folder.

The grouping exists so that an edit to one part makes only that part's cases stale: [Results and the expected
result](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/skill-testing/results/#which-cases-run) says how. `skill structure` measures how well a layout
does that. For a skill that opts in, it measures the declared-edge inputs and names that source; otherwise it names
guessed headings and links. `skill migrate` moves an existing list into folders without a run, and [Results](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/skill-testing/results/#migrating-to-eval-folders) shows what it plans.