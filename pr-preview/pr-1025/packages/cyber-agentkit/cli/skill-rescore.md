# cyber-agentkit skill rescore

> Grade the saved replies of a saved test again with the current `judge` rubrics and judge, without running the skill, and list each verdict that differs from the saved one. It reads the newest saved result, or with `--case` the newest one that ran that case, and names the result file it used. `--result <file>` reads that saved result instead of searching. A criterion with a shell or script check is left as saved, since its verdict depends on what the run did. Makes judge calls only. Writes no result and no expected entry: to record the outcome, run `skill test`.

Grade the saved replies of a saved test again with the current `judge` rubrics and judge, without running the skill, and list each verdict that differs from the saved one. It reads the newest saved result, or with `--case` the newest one that ran that case, and names the result file it used. `--result <file>` reads that saved result instead of searching. A criterion with a shell or script check is left as saved, since its verdict depends on what the run did. Makes judge calls only. Writes no result and no expected entry: to record the outcome, run `skill test`.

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
| `--harness` | string | no | The harness the judge runs on: claude-code or codex or copilot-cli or gemini-cli or qwen-code. Defaults to the one the last test drove, else claude-code. |
| `--judge` | string | no | The model that decides `judge` rubrics: a tier (`low`, `mid`, `top`) or a model ID. Defaults to the harness's mid-tier model, or its own default when its tiers are not known. |
| `--case` | string | no | Grade the newest saved result that ran this case. With --result, that file must have run the case. |
| `--result` | string | no | Read this saved result file instead of searching. A path, or a file name in the skill's results folder. |
| `--root` | string | no | The repository root the result is saved under. Defaults to the nearest folder holding `.git`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1025/packages/cyber-agentkit/cli/).