# cyber-agentkit instruction judge

> Judge each plugin section of an instruction file (an AGENTS.md that opts in) against its plugin's history: `current`, `outdated`, `edited`, `owner's own`, `can't tell`, or `missing`. A plugin's sections and histories are read where its manifest declares them. A file that does not opt in, a plugin section held twice or where the model accepts none, a history with entries that do not parse, and a plugin section file that is no well-formed section are reported apart from the verdicts. Verdicts are data: the exit code is 0 whenever judging ran. Changes no file.

Judge each plugin section of an instruction file (an AGENTS.md that opts in) against its plugin's history: `current`, `outdated`, `edited`, `owner's own`, `can't tell`, or `missing`. A plugin's sections and histories are read where its manifest declares them. A file that does not opt in, a plugin section held twice or where the model accepts none, a history with entries that do not parse, and a plugin section file that is no well-formed section are reported apart from the verdicts. Verdicts are data: the exit code is 0 whenever judging ran. Changes no file.

## Synopsis

```text
cyber-agentkit instruction judge <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file, such as `AGENTS.md`. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string[] | no | A plugin root, the folder that holds its manifest. Repeat it for more plugins. Defaults to the working folder. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1009/packages/cyber-agentkit/cli/).