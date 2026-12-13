# cyber-agentkit instruction

> Measure an always-loaded instruction, such as an AGENTS.md section, by running it: compare two wordings of it on the same cases.

Measure an always-loaded instruction, such as an AGENTS.md section, by running it: compare two wordings of it on the same cases.

## Synopsis

```text
cyber-agentkit instruction <command>
```

## Subcommands

| Command | What it does |
| --- | --- |
| [`compare`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/instruction-compare/) | Compare two wordings of an always-loaded instruction: run the same outcome cases with each one loaded as the project instruction file (`CLAUDE.md` on Claude Code, `AGENTS.md` on Codex), several runs per case, each in a fresh folder, and save each criterion's pass rate per wording and the winner. Makes model calls unless `--plan` is given. |