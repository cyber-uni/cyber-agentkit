# cyber-agentkit skill carry

> Carry expected entries forward to the skill's current inputs without a run, for a change that alters no behavior, such as a typo fix: each entry named takes the hashes of the case and its scope as they are now, and is marked carried with the reason, keeping its result and the date it was recorded. `test` and `report` show a carried entry as carried, never as a pass from a run. Name the cases with --case, or a whole scope with --scope: `trigger`, `root`, or the name of an instructions file with an eval folder. Runs nothing.

Carry expected entries forward to the skill's current inputs without a run, for a change that alters no behavior, such as a typo fix: each entry named takes the hashes of the case and its scope as they are now, and is marked carried with the reason, keeping its result and the date it was recorded. `test` and `report` show a carried entry as carried, never as a pass from a run. Name the cases with --case, or a whole scope with --scope: `trigger`, `root`, or the name of an instructions file with an eval folder. Runs nothing.

## Synopsis

```text
cyber-agentkit skill carry <arguments> <options>
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | yes | The skill folder, holding its SKILL.md and evals/. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--reason` | string | yes | Why the change alters no behavior, kept with each entry carried. |
| `--case` | string[] | no | Carry the entry of the case with this ID; repeat it for more. |
| `--scope` | string | no | Carry every entry of this scope: `trigger` for the trigger cases, `root` for the outcome cases of evals/evals.yaml, or `<name>` for those of evals/<name>/. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1023/packages/cyber-agentkit/cli/).