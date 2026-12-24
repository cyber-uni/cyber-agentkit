# cyber-agentkit instruction compare

> Compare two wordings of an always-loaded instruction: run the same outcome cases with each one loaded as the project instruction file (`CLAUDE.md` on Claude Code, `AGENTS.md` on Codex), several runs per case, each in a fresh folder, and save each criterion's pass rate per wording and the winner. Makes model calls unless `--plan` is given.

Compare two wordings of an always-loaded instruction: run the same outcome cases with each one loaded as the project instruction file (`CLAUDE.md` on Claude Code, `AGENTS.md` on Codex), several runs per case, each in a fresh folder, and save each criterion's pass rate per wording and the winner. Makes model calls unless `--plan` is given.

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
| `--runs` | number | no | Runs per case per wording, in place of the cases file's `runs` (3 by default). |
| `--name` | string | no | The name the default cases file and the results go under, in place of the one taken from wording A. |
| `--plan` | boolean | no | Print how many runs the comparison makes, and start none. |
| `--harness` | string | no | The harness each run drives: claude-code or codex. Defaults to claude-code. |
| `--model` | string | no | The model each run uses. Defaults to the harness's default. |
| `--judge` | string | no | The model that decides `judge` rubrics. Without it, those criteria are not tested. |
| `--root` | string | no | The repository root cases and results are found under. Defaults to the nearest folder holding `.git`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).