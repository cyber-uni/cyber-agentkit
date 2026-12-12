# cyber-agentkit skill rescore

> Grade the saved replies of the skill's last test again with the current `judge` rubrics and judge, without running the skill, and list each verdict that differs from the saved one. A criterion with a shell or script check is left as saved, since its verdict depends on what the run did. Makes judge calls only. Writes no result and no expected entry: to record the outcome, run `skill test`.

Grade the saved replies of the skill's last test again with the current `judge` rubrics and judge, without running the skill, and list each verdict that differs from the saved one. A criterion with a shell or script check is left as saved, since its verdict depends on what the run did. Makes judge calls only. Writes no result and no expected entry: to record the outcome, run `skill test`.

## Synopsis

```text
cyber-agentkit skill rescore <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | yes | The skill folder, holding its SKILL.md and evals/. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--harness` | string | no | The harness the judge runs on: claude-code or codex. Defaults to the one the last test drove, else claude-code. |
| `--judge` | string | no | The model that decides `judge` rubrics: a tier (`low`, `mid`, `top`) or a model ID. Defaults to the harness's mid-tier model, or its own default when its tiers are not known. |
| `--root` | string | no | The repository root the result is saved under. Defaults to the nearest folder holding `.git`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).