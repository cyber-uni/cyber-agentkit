# cyber-agentkit skill case

> Add, remove, or try one outcome case of a skill: add and remove change its files and its `evals/evals.yaml` entry, without touching anything outside the skill's `evals/` folder; try runs its setup alone.

Add, remove, or try one outcome case of a skill: add and remove change its files and its `evals/evals.yaml` entry, without touching anything outside the skill's `evals/` folder; try runs its setup alone.

## Synopsis

```text
cyber-agentkit skill case <command>
```

## Subcommands

| Command | What it does |
| --- | --- |
| [`add`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1022/packages/cyber-agentkit/cli/skill-case-add/) | Add an outcome case to a skill: its entry in `evals/evals.yaml`, its files folder `evals/files/<case>/`, and with `--setup` a setup script `evals/setup/<case>.sh` that each run runs before the model starts, or with `--from` a copy of another case's. With `--scope <name>`, the case goes in the eval folder of that instructions file instead: `evals/<name>/evals.yaml`, with its folders `evals/<name>/files/<case>/` and `evals/<name>/setup/<case>.sh`. With `--expect`, add a trigger case instead: only its entry in `evals/evals.yaml`, with its ID. The entry goes after the last case of its kind, and every other entry keeps its formatting. Touches nothing outside the skill's `evals/` folder, and changes nothing when a case of that ID exists in any scope. |
| [`remove`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1022/packages/cyber-agentkit/cli/skill-case-remove/) | Remove an outcome case from a skill: its entry in the eval file that lists it (`evals/evals.yaml`, or the `evals/<name>/evals.yaml` of its scope), and the files folder and setup script it names, relative to that file, when no other case names them. Refuses, changing nothing, when one of them is outside the skill's `evals/` folder. |
| [`try`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1022/packages/cyber-agentkit/cli/skill-case-try/) | Run one outcome case's setup script alone, as `skill test` runs it: in a git repository holding the case's files, in the same script sandbox and empty home, with no model call. Prints the folder's `git status --porcelain` and what the setup printed, and keeps the run's folder and home under the skill's results path (`try/<case>/folder` and `try/<case>/home`, replaced by the next try), so nothing needs deleting. Exits 1 when the setup script fails. |