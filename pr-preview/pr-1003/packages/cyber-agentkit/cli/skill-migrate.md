# cyber-agentkit skill migrate

> Move a skill's evals from one list into scopes, without a run. Reports a plan and writes it only with --write: each trigger case with no `id` gets one made from its prompt, which --id changes; each outcome case of evals/evals.yaml whose ID names an instructions file (`<name>` or `<name>-...` for `references/<name>.md`) moves into evals/<name>/evals.yaml with the files folder and setup script only it names, and the cases that name none stay at the root; and the expected result splits into one per scope, each case's known-failure marks with it. An old trigger entry is matched by its prompt and an old outcome entry by its ID; each is carried to the new inputs, marked carried by migration with the date it was recorded, and a case whose old entry no longer matches gets none, so the next `skill test` runs it. Runs nothing.

Move a skill's evals from one list into scopes, without a run. Reports a plan and writes it only with --write: each trigger case with no `id` gets one made from its prompt, which --id changes; each outcome case of evals/evals.yaml whose ID names an instructions file (`<name>` or `<name>-...` for `references/<name>.md`) moves into evals/<name>/evals.yaml with the files folder and setup script only it names, and the cases that name none stay at the root; and the expected result splits into one per scope, each case's known-failure marks with it. An old trigger entry is matched by its prompt and an old outcome entry by its ID; each is carried to the new inputs, marked carried by migration with the date it was recorded, and a case whose old entry no longer matches gets none, so the next `skill test` runs it. Runs nothing.

## Synopsis

```text
cyber-agentkit skill migrate <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | yes | The skill folder, holding its SKILL.md and evals/. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--write` | boolean | no | Write the plan: the eval files, the moved files, and the expected result per scope. |
| `--id` | string[] | no | Give a trigger case the ID of your choosing instead of one made from its prompt, as <from>=<id> with its positional ID, such as trigger-3=fire-on-changelog; repeat it for more. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1003/packages/cyber-agentkit/cli/).