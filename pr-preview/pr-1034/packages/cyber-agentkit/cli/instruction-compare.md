# cyber-agentkit instruction compare

> Compare two wordings of an always-loaded instruction: run the same outcome cases with each one loaded as the project instruction file (`CLAUDE.md` on Claude Code, `AGENTS.md` on Codex), 5 runs per case unless the cases file or `--runs` says otherwise, each in a fresh folder, and save each criterion's pass rate per wording and the winner. Asked for more runs than the saved comparison made, it keeps the saved runs of both wordings and makes only the missing ones, while neither wording, the cases, the model, nor the judge changed. Before the first run it estimates the runs, the judge calls, and their cost, and starts nothing when that is over the budget: `## compare budget` of the `skill-design.autonomy` reference, else its `## test budget` as the repository or user set it, else $10 or 100 runs. Judge calls count toward the cost, not the runs. Makes model calls unless `--plan` is given.

Compare two wordings of an always-loaded instruction: run the same outcome cases with each one loaded as the project instruction file (`CLAUDE.md` on Claude Code, `AGENTS.md` on Codex), 5 runs per case unless the cases file or `--runs` says otherwise, each in a fresh folder, and save each criterion's pass rate per wording and the winner. Asked for more runs than the saved comparison made, it keeps the saved runs of both wordings and makes only the missing ones, while neither wording, the cases, the model, nor the judge changed. Before the first run it estimates the runs, the judge calls, and their cost, and starts nothing when that is over the budget: `## compare budget` of the `skill-design.autonomy` reference, else its `## test budget` as the repository or user set it, else $10 or 100 runs. Judge calls count toward the cost, not the runs. Makes model calls unless `--plan` is given.

## Synopsis

```text
cyber-agentkit instruction compare <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `a` | string | yes | Wording A: a file, or a section of one as `<file>#<id>` (a section address; the id survives a reworded heading) or `<file>#<heading>`, such as `AGENTS.md#commits` or `AGENTS.md#Commit Discipline`. |
| `b` | string | yes | Wording B, named the same way. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--cases` | string | no | The cases file. Defaults to `.agents/instruction-design/cases/<name>.yaml` under the root, where `<name>` is wording A's section id, else its heading anchor, else its file name. |
| `--runs` | number | no | Runs per case per wording, in place of the cases file's `runs`; 5 when neither sets a count. |
| `--budget-cost` | number | no | The most this comparison may be estimated to cost, in US dollars, in place of the cost limit of its budget. |
| `--budget-runs` | number | no | The most agent runs this comparison may make, in place of the run limit of its budget. |
| `--name` | string | no | The name the default cases file and the results go under, in place of the one taken from wording A. |
| `--plan` | boolean | no | Print the runs the comparison makes, its estimate, its budget, and whether it is within, and start none. |
| `--harness` | string | no | The harness each run drives: claude-code or codex or copilot-cli or gemini-cli or qwen-code. Defaults to claude-code. |
| `--model` | string | no | The model each run uses. Defaults to the harness's default. |
| `--judge` | string | no | The model that decides `judge` rubrics. Without it, those criteria are not tested. |
| `--root` | string | no | The repository root cases and results are found under. Defaults to the nearest folder holding `.git`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/packages/cyber-agentkit/cli/).