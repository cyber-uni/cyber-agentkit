# cyber-agentkit reference advise

> Report what the given files or folders hard-code that could move into references: pattern leads (hosts, tools, paths, URLs, step lists, templates) with their lines, and the files read with their sizes. Works on any text an agent reads. Each lead is a suggestion for the author to judge, never a pass or fail. Writes nothing.

Report what the given files or folders hard-code that could move into references: pattern leads (hosts, tools, paths, URLs, step lists, templates) with their lines, and the files read with their sizes. Works on any text an agent reads. Each lead is a suggestion for the author to judge, never a pass or fail. Writes nothing.

## Synopsis

```text
cyber-agentkit reference advise <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `paths` | string[] | yes | Files or folders an agent reads, such as a skill folder, an AGENTS.md, or an agent definition. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--also` | string[] | no | A term to flag as a provider lead in this run, such as a tracker name. Repeatable. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/packages/cyber-agentkit/cli/).

## Examples

Find what a skill folder hard-codes that a reference could hold.

```sh
cyber-agentkit reference advise skills/file-bug
```

The answer gives the files read and the lines that look hard-coded. It works the same on an AGENTS.md or an agent definition. A lead is a suggestion, never a verdict: the agent running the command judges each, and the user decides. Nothing is written.

```text
editable: true
files[1]{path,bytes}:
  skills/file-bug/SKILL.md,248
leads[2]{file,line,category,kind,match,text,status}:
  skills/file-bug/SKILL.md,8,provider,host,GitHub,"Run `gh issue create` to open the issue on GitHub, with the title `[Bug] <summary>`.",candidate
  skills/file-bug/SKILL.md,8,tool,command,gh issue create,"Run `gh issue create` to open the issue on GitHub, with the title `[Bug] <summary>`.",candidate
```