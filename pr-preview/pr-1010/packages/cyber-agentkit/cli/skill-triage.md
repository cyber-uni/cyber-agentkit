# cyber-agentkit skill triage

> Say whose fault a failing case is, from the newest saved result that ran it and that result's replies, without running anything. The report names the result file it used. `--result <file>` reads that saved result instead of searching. It says whether the runs are a verdict at all (cap, sandbox, setup), the case's pass rate across the kept results, each failed check's pattern tested against the reply it judged, and the run without the skill. Prints the evidence and a lean; whether the reply obeys the skill's instruction is left to the agent. Writes nothing.

Say whose fault a failing case is, from the newest saved result that ran it and that result's replies, without running anything. The report names the result file it used. `--result <file>` reads that saved result instead of searching. It says whether the runs are a verdict at all (cap, sandbox, setup), the case's pass rate across the kept results, each failed check's pattern tested against the reply it judged, and the run without the skill. Prints the evidence and a lean; whether the reply obeys the skill's instruction is left to the agent. Writes nothing.

## Synopsis

```text
cyber-agentkit skill triage <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | yes | The skill folder, holding its SKILL.md and evals/. |
| `case` | string | yes | The ID of the failing outcome or trigger case. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--result` | string | no | Read this saved result file instead of searching. A path, or a file name in the skill's results folder. |
| `--root` | string | no | The repository root the result is saved under. Defaults to the nearest folder holding `.git`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/packages/cyber-agentkit/cli/).