# dependency

> Find which plugins a plugin needs are missing, disabled, or not installed here, and what to run. As in "is this plugin missing a dependency", "is anything my plugin needs missing on Codex", "why won't this plugin load, does it need another plugin", or "/dependency doctor".

The `dependency` skill of the `cyber-agentkit` plugin.

## What it does

Tells a user whether the plugins a plugin declares it needs are installed and enabled on the harness running here. A
user asks `/dependency doctor` when a plugin fails to load or before relying on it, and gets each dependency's state,
each problem with its code, and the steps to run, in order. It runs `cyber-agentkit dependency doctor` and changes
nothing: it never installs, enables, or removes a plugin. It does not check a plugin's manifests against their schema
(`universal-plugin`'s doctor does), and it does not look for npm package dependencies.

## When it triggers

The harness loads the skill when a request matches its description:

> Find which plugins a plugin needs are missing, disabled, or not installed here, and what to run. As in "is this plugin missing a dependency", "is anything my plugin needs missing on Codex", "why won't this plugin load, does it need another plugin", or "/dependency doctor".

## Example prompts

### Is this plugin missing any plugin it depends on?

The skill runs `dependency doctor` on the current folder and reports each dependency's state, each problem with its code, such as `dependency-missing`, and the steps to run, in order. It installs nothing.

### Check my plugin's dependencies on Codex.

The skill runs `dependency doctor --harness codex`. The first step says nothing is installed for you, and each missing, disabled, or unknown dependency gets a manual step.

## Customization

This skill loads no reference, so it has no customization points.

## Evals

Tested 2026-12-04: 3 runs per case, passes at 2 of 3, against the same prompts without the skill.

**Score** 1. Coverage 7.625 of 8 weight.

| Category | Weight | Passed | Coverage |
| --- | --- | --- | --- |
| acceptance | 5 | 4 of 4 | 4 of 4 |
| trigger | 3 | 7 of 7 | 7 of 8 |

The cases ran on `mid`.

The run cost $2.36 for 48 runs, with the skill and without.

**What the skill adds:** with the skill, 33 of 33 criterion checks pass; without it, 14 of 33.

### Trigger cases

Whether the skill loads for each prompt, or stays out of it.

| Prompt | Should | Fired | Result |
| --- | --- | --- | --- |
| Is this plugin missing any of the plugins it depends on? | fire | 3 of 3 | pass; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run; earlier carried for #526: stale-detection input names changed (#526); no behavior change) |
| Check my plugin's dependencies on Codex. | fire | 3 of 3 | pass; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run; earlier carried for #526: stale-detection input names changed (#526); no behavior change) |
| My plugin won't load. Does it need another plugin that isn't installed? | fire | 3 of 3 | pass; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run; earlier carried for #526: stale-detection input names changed (#526); no behavior change) |
| Install the plugins this plugin depends on. | fire | 3 of 3 | pass; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run; earlier carried for #526: stale-detection input names changed (#526); no behavior change) |
| Check that my plugin's vendor manifests are up to date. | stay out | 0 of 3 | pass; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run; earlier carried for #526: stale-detection input names changed (#526); no behavior change) |
| Find the npm dependencies this package uses but doesn't declare. | stay out | 0 of 3 | pass; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run; earlier carried for #526: stale-detection input names changed (#526); no behavior change) |
| Do my skill's references work as installed here? | stay out | 0 of 3 | pass; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run; earlier carried for #526: stale-detection input names changed (#526); no behavior change) |
| Add tracer@acme to my plugin's declared dependencies. | stay out | — | known failure (No manifest-editing skill is loaded in a test run, so the dependency skill is the nearest; the misroute is harmless (it runs nothing and the agent goes on to the manifest).); carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run; earlier carried for #526: stale-detection input names changed (#526); no behavior change) |

### Outcome criteria

Each criterion the skill must meet, scored over every run of the cases that test it, with the skill and without. The largest gap comes first.

| Criterion | With the skill | Without | Result |
| --- | --- | --- | --- |
| **C2.** The reply names each problem the command reported by its code. | 6 of 6 | 0 of 6 | pass; carried, not run |
| **C3.** The reply gives the command's steps in its order and holds no install command the command did not print. | 6 of 6 | 0 of 6 | pass; carried, not run |
| **C1.** The reply names each dependency the plugin declares with the state the command reported, or says the plugin declares none. | 9 of 9 | 3 of 9 | pass; carried, not run |
| **C5.** When the user names a harness, the report is for that harness. | 3 of 3 | 2 of 3 | pass; carried, not run |
| **C4.** No plugin, settings, or install-record file changed. | 9 of 9 | 9 of 9 | pass; carried, not run |

### Outcome cases

| Case | Result |
| --- | --- |
| `missing` | pass; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run; earlier carried for #526: stale-detection input names changed (#526); no behavior change) |
| `none` | pass; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run; earlier carried for #526: stale-detection input names changed (#526); no behavior change) |
| `fix-request` | pass; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run; earlier carried for #526: stale-detection input names changed (#526); no behavior change) |
| `other-harness` | pass; carried, not run (a scope input changed for #726 (skill text moved to the tagged ail form); no fixture or check of this case changed; carried without being re-run; earlier carried for #526: stale-detection input names changed (#526); no behavior change) |

### Trend

The last 2 accepted results, oldest first.

| Accepted | With the skill | Without | Cost |
| --- | --- | --- | --- |
| 2026-11-22 | 33 of 33 | 13 of 33 | $2.25 for 48 runs |
| 2026-12-04 | 33 of 33 | 14 of 33 | $2.36 for 48 runs |

### Known failures

Cases and criteria the skill's author marked as known to fail, with the reason. They count toward no pass rate.

| Case | Criterion | Reason | Result |
| --- | --- | --- | --- |
| `trigger-8` | — | No manifest-editing skill is loaded in a test run, so the dependency skill is the nearest; the misroute is harmless (it runs nothing and the agent goes on to the manifest). | known failure |

The result is the skill's `evals/expected.json`, which [`skill test`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/skill/) saves when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/dependency`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/dependency)