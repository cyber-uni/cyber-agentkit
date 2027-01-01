# cyber-agentkit skill structure

> Measure how isolated a skill's parts are, from the inputs each eval scope depends on, with no model and no run: per scope, its cases and isolation (the share of its files no other scope reads, leaving out the front matter, shared text, `## Done when` and eval settings every routed skill has), and per shared part, the cases an edit to it makes stale and its cohesion. For a skill that opts in, those inputs are the declared edges; otherwise they are guessed from headings and links. The report names that source, and opens with a summary to quote: each scope's isolation, and the blast radius and cohesion of the widest shared part. Low isolation or a wide blast radius means one edit makes unrelated cases stale. Reports and never fails on the score.

Measure how isolated a skill's parts are, from the inputs each eval scope depends on, with no model and no run: per scope, its cases and isolation (the share of its files no other scope reads, leaving out the front matter, shared text, `## Done when` and eval settings every routed skill has), and per shared part, the cases an edit to it makes stale and its cohesion. For a skill that opts in, those inputs are the declared edges; otherwise they are guessed from headings and links. The report names that source, and opens with a summary to quote: each scope's isolation, and the blast radius and cohesion of the widest shared part. Low isolation or a wide blast radius means one edit makes unrelated cases stale. Reports and never fails on the score.

## Synopsis

```text
cyber-agentkit skill structure <arguments>
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | yes | The skill folder, holding its SKILL.md and evals/. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1027/packages/cyber-agentkit/cli/).