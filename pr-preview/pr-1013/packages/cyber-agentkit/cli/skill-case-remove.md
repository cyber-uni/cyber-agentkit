# cyber-agentkit skill case remove

> Remove an outcome case from a skill: its entry in the eval file that lists it (`evals/evals.yaml`, or the `evals/<name>/evals.yaml` of its scope), and the files folder and setup script it names, relative to that file, when no other case names them. Refuses, changing nothing, when one of them is outside the skill's `evals/` folder.

Remove an outcome case from a skill: its entry in the eval file that lists it (`evals/evals.yaml`, or the `evals/<name>/evals.yaml` of its scope), and the files folder and setup script it names, relative to that file, when no other case names them. Refuses, changing nothing, when one of them is outside the skill's `evals/` folder.

## Synopsis

```text
cyber-agentkit skill case remove <arguments>
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | yes | The skill folder, holding its SKILL.md. |
| `case` | string | yes | The outcome case's ID. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1013/packages/cyber-agentkit/cli/).