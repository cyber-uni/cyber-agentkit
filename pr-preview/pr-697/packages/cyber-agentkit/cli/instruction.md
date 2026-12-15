# cyber-agentkit instruction

> Work with an always-loaded instruction, such as an AGENTS.md section: check a file for structural problems, print a section by id, compare two wordings of it on the same cases by running them, keep and check the history of a plugin section's wordings, or judge each plugin section against it.

Work with an always-loaded instruction, such as an AGENTS.md section: check a file for structural problems, print a section by id, compare two wordings of it on the same cases by running them, keep and check the history of a plugin section's wordings, or judge each plugin section against it.

## Synopsis

```text
cyber-agentkit instruction <command>
```

## Subcommands

| Command | What it does |
| --- | --- |
| [`compare`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/instruction-compare/) | Compare two wordings of an always-loaded instruction: run the same outcome cases with each one loaded as the project instruction file (`CLAUDE.md` on Claude Code, `AGENTS.md` on Codex), several runs per case, each in a fresh folder, and save each criterion's pass rate per wording and the winner. Makes model calls unless `--plan` is given. |
| [`check`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/instruction-check/) | Check an agent instruction file, such as an AGENTS.md or a SKILL.md, for structural problems: an id declared twice, an id that is not a name, an edge to nothing fail the check; other problems are warnings. A file that does not opt in is valid. Changes no file. |
| [`find`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/instruction-find/) | Print the section of an opted-in agent instruction file that an address names, as the file's own text: the section and the subsections under it. The address is a section id, or an id path (`parent/child`) or its trailing part. In an always-loaded file an id may carry a plugin namespace (`plugin:id`), which the address may leave out when only one section matches. An address that equals a section's full id path names that section, even when other sections match it with the namespace left out (`delegation` names the owner's own section, not `plugin:delegation`). Fails when the file does not opt in, no section matches the address, or it matches more than one section and the address does not equal one section's full id path with every other match differing from it by namespace alone (for example the same id under different parents, or a top-level `b` beside `a/b` and the address `b`), in which case it lists each full id path. |
| [`history`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/instruction-history/) | Keep the retired wordings of a plugin's AGENTS.md sections: `retire` a section's current wording into its history, and `check` against a baseline that every changed section's wording was retired. |
| [`judge`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/instruction-judge/) | Judge each plugin section of an instruction file (an AGENTS.md that opts in) against its plugin's history: `current`, `outdated`, `edited`, `owner's own`, `can't tell`, or `missing`. A plugin's sections and histories are read where its manifest declares them. A file that does not opt in, a plugin section held twice or where the model accepts none, a history with entries that do not parse, and a plugin section file that is no well-formed section are reported apart from the verdicts. Verdicts are data: the exit code is 0 whenever judging ran. Changes no file. |