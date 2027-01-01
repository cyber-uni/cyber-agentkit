# cyber-agentkit skill report

> Report a skill's accepted eval results for its docs: the weighted category score and its coverage, the summary and cost, the gap over the no-skill baseline, the trigger cases, each criterion with the skill and without, the outcome cases, runs the sandbox broke, and the trend over the kept accepted results. Reads `evals/expected.json` and `evals/accepted/` and runs nothing. Prints Markdown ready to paste into a docs page or README by default, or JSON for a site generator with `--format json`. Says so plainly when the skill has no accepted result.

Report a skill's accepted eval results for its docs: the weighted category score and its coverage, the summary and cost, the gap over the no-skill baseline, the trigger cases, each criterion with the skill and without, the outcome cases, runs the sandbox broke, and the trend over the kept accepted results. Reads `evals/expected.json` and `evals/accepted/` and runs nothing. Prints Markdown ready to paste into a docs page or README by default, or JSON for a site generator with `--format json`. Says so plainly when the skill has no accepted result.

## Synopsis

```text
cyber-agentkit skill report <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | yes | The skill folder, holding its SKILL.md and evals/. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--test-link` | string | no | Where the Markdown links `skill test`. Defaults to its page on the cyber-agentkit docs site. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1035/packages/cyber-agentkit/cli/).