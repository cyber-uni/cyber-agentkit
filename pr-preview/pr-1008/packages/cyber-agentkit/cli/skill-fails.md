# cyber-agentkit skill fails

> List, add, or clear the marks of the eval cases known to fail, as `it.fails` marks a test. A mark is the case's `fails` in the eval file that lists it (`evals/evals.yaml`, or `evals/<name>/evals.yaml` of a scope), with the reason, so the case is found in any scope and its file edited: a trigger case's takes no criterion, an outcome case's names one of the criteria it tests. `skill test` judges a mark at the same threshold as a pass: below it, a known failure, which exits 0; at or above it, `fixed?`, which exits 1 until the mark is cleared. Marking one already marked replaces its reason. The edit keeps every comment and the layout of the rest of the file. Only the skill's author marks a known failure, with a reason; an agent never adds one to make a test pass.

List, add, or clear the marks of the eval cases known to fail, as `it.fails` marks a test. A mark is the case's `fails` in the eval file that lists it (`evals/evals.yaml`, or `evals/<name>/evals.yaml` of a scope), with the reason, so the case is found in any scope and its file edited: a trigger case's takes no criterion, an outcome case's names one of the criteria it tests. `skill test` judges a mark at the same threshold as a pass: below it, a known failure, which exits 0; at or above it, `fixed?`, which exits 1 until the mark is cleared. Marking one already marked replaces its reason. The edit keeps every comment and the layout of the rest of the file. Only the skill's author marks a known failure, with a reason; an agent never adds one to make a test pass.

## Synopsis

```text
cyber-agentkit skill fails <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | yes | The skill folder, holding its SKILL.md and evals/. |
| `case` | string | no | The case to mark or clear, by its ID: a case's own `id`, or `trigger-<n>` for the nth trigger case when it has none. Leave it out to list every mark of every scope, each with the file it is in. |
| `criterion` | string | no | For an outcome case, the criterion known to fail, such as `C3`. With --clear and no criterion, every mark of the case is cleared. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--reason` | string | no | Why it is known to fail: a sentence or a link, such as an issue. Required to mark one. |
| `--clear` | boolean | no | Clear the mark instead of adding one. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1008/packages/cyber-agentkit/cli/).