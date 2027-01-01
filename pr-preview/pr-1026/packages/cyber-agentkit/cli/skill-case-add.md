# cyber-agentkit skill case add

> Add an outcome case to a skill: its entry in `evals/evals.yaml`, its files folder `evals/files/<case>/`, and with `--setup` a setup script `evals/setup/<case>.sh` that each run runs before the model starts, or with `--from` a copy of another case's. With `--scope <name>`, the case goes in the eval folder of that instructions file instead: `evals/<name>/evals.yaml`, with its folders `evals/<name>/files/<case>/` and `evals/<name>/setup/<case>.sh`. With `--expect`, add a trigger case instead: only its entry in `evals/evals.yaml`, with its ID. The entry goes after the last case of its kind, and every other entry keeps its formatting. Touches nothing outside the skill's `evals/` folder, and changes nothing when a case of that ID exists in any scope.

Add an outcome case to a skill: its entry in `evals/evals.yaml`, its files folder `evals/files/<case>/`, and with `--setup` a setup script `evals/setup/<case>.sh` that each run runs before the model starts, or with `--from` a copy of another case's. With `--scope <name>`, the case goes in the eval folder of that instructions file instead: `evals/<name>/evals.yaml`, with its folders `evals/<name>/files/<case>/` and `evals/<name>/setup/<case>.sh`. With `--expect`, add a trigger case instead: only its entry in `evals/evals.yaml`, with its ID. The entry goes after the last case of its kind, and every other entry keeps its formatting. Touches nothing outside the skill's `evals/` folder, and changes nothing when a case of that ID exists in any scope.

## Synopsis

```text
cyber-agentkit skill case add <arguments> <options>
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | yes | The skill folder, holding its SKILL.md. |
| `case` | string | yes | The case's ID, unique in the skill: letters, digits, '.', '_', and '-', not `trigger-<n>`. It names an outcome case's files folder and setup script. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--prompt` | string | yes | The case's request, as a user would type it. |
| `--expect` | string | no | Add a trigger case that expects the skill to `fire` or `skip` on the prompt, instead of an outcome case. It takes none of the other options. |
| `--scope` | string | no | The scope of an outcome case: the name of an instructions file, `references/<name>.md`, whose eval folder `evals/<name>/` takes the case (its `evals.yaml` is made when missing). `root`, the default, is `evals/evals.yaml`. Refused with `unknown-scope` when there is no such instructions file, and for `trigger`, since trigger cases are always in `evals/evals.yaml`. A trigger case (`--expect`) takes no scope. |
| `--setup` | boolean | no | Also scaffold a setup script, for a case that needs a state plain files cannot hold, such as git history. With it, no files folder is made unless `--files` is given too. |
| `--files` | boolean | no | Make the files folder too when `--setup` or `--from` is given. |
| `--from` | string | no | Start from another outcome case's setup, in any scope: the new setup script `evals/setup/<case>.sh` is a copy of that case's, to edit, and the new case names that case's files folder unless `--files` is given. Implies `--setup`. |
| `--criteria` | string | no | The criteria the case tests, as comma-separated IDs from the skill's Criteria, such as `C1,C2`. |
| `--check` | string[] | no | A `script` check on a criterion, as `<ID>=<script>`: a shell command run in the run's folder that exits 0 to pass. Repeat it for more; its criterion joins the case's criteria. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/).