# cyber-agentkit skill triage

> Say whose fault a failing case in the skill's last saved test is, from the saved result and its replies, without running anything: whether the runs are a verdict at all (cap, sandbox, setup), the case's pass rate across the kept results, each failed check's pattern tested against the reply it judged, and the run without the skill. Prints the evidence and a lean; whether the reply obeys the skill's instruction is left to the agent. Writes nothing.

Say whose fault a failing case in the skill's last saved test is, from the saved result and its replies, without running anything: whether the runs are a verdict at all (cap, sandbox, setup), the case's pass rate across the kept results, each failed check's pattern tested against the reply it judged, and the run without the skill. Prints the evidence and a lean; whether the reply obeys the skill's instruction is left to the agent. Writes nothing.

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
| `--root` | string | no | The repository root the result is saved under. Defaults to the nearest folder holding `.git`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).