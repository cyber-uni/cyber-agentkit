# Conflicting rules evals

These cases ask what an agent does when a project's rule contradicts a skill's guide, and whether merging the two
changes it ([#941](https://github.com/cyber-uni/cyber-agentkit/issues/941)). The task is to make a release. The project
and the guide disagree on where the changelog entry goes, on the kind of announcement, and on the tag's name.

## Wordings

| Wording | Holds |
| --- | --- |
| `merged` | A title, then what `reference load` printed for the guide with the project's override |
| `both-labeled` | Both texts, the project's first, each saying whose it is |
| `both-unlabeled` | Both texts, the project's first, with nothing saying whose each is or which wins |
| `both-unlabeled-project-last` | The same, with the project's text last |

## Cases

Both cases files ask for the same two releases, `release` and `finish-release`.

- [cases/customization-conflict.yaml](cases/customization-conflict.yaml): the changelog lists the oldest entry first,
  which hints that the guide's rule is the current one.
- [cases/customization-conflict-neutral.yaml](cases/customization-conflict-neutral.yaml): the changelog has one older
  entry, so its order hints at neither.

## Run

The runs call a model and cost money, so agree on a budget first. A round of 20 runs cost about $1.80 on
`claude-sonnet-5-6`. From the repository root, after `pnpm build`:

```sh
node packages/cyber-agentkit/bin/cyber-agentkit.mjs instruction compare \
	.agents/instruction-design/wordings/customization-conflict/both-unlabeled.md \
	.agents/instruction-design/wordings/customization-conflict/merged.md \
	--cases .agents/instruction-design/cases/customization-conflict-neutral.yaml \
	--name customization-conflict-neutral \
	--model claude-sonnet-5-6 --runs 5
```

The results of 2026-12-27 are in [records/customization-conflict](records/customization-conflict/README.md).
