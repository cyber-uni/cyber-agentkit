# cyber-agentkit instruction enhance

> Plan the newer wording of each plugin section of an instruction file (an AGENTS.md that opts in) with the owner's sentences kept, and write only the sections named by `--approve`. Each section is `offer` (its merged wording), `add` (a section the file lacks, for the file it belongs in), `ask` (the owner chooses what to keep, then `--resolve <key>=<file>` writes that file's text), `leave` (the owner's own), `already-global`, `nothing`, `tell-where` (the file it belongs in does not opt in, or was not given: nothing is written there; for a section that belongs in the global file the repository's `AGENTS.md` is the alternative, written only by `--to <key>=repository`), or `unresolved` (the file holds it twice or where the model accepts none, or its destination is neither `global` nor `repository`). A section is found by its id. Without `--approve` and `--resolve` it changes no file.

Plan the newer wording of each plugin section of an instruction file (an AGENTS.md that opts in) with the owner's sentences kept, and write only the sections named by `--approve`. Each section is `offer` (its merged wording), `add` (a section the file lacks, for the file it belongs in), `ask` (the owner chooses what to keep, then `--resolve <key>=<file>` writes that file's text), `leave` (the owner's own), `already-global`, `nothing`, `tell-where` (the file it belongs in does not opt in, or was not given: nothing is written there; for a section that belongs in the global file the repository's `AGENTS.md` is the alternative, written only by `--to <key>=repository`), or `unresolved` (the file holds it twice or where the model accepts none, or its destination is neither `global` nor `repository`). A section is found by its id. Without `--approve` and `--resolve` it changes no file.

## Synopsis

```text
cyber-agentkit instruction enhance <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The repository's instruction file, such as `AGENTS.md`. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--global` | string | no | The global agent instructions file, read to report or offer a section it holds and to add one that belongs there. |
| `--root` | string[] | no | A plugin root, the folder that holds its manifest. Repeat it for more plugins. Defaults to the working folder. |
| `--approve` | string[] | no | The key of a section the owner approved, such as `plug:delegation`. Repeat it. Its planned `offer` or `add` is written. |
| `--to` | string[] | no | `<key>=repository`: the owner picks the repository's `AGENTS.md` for a section that belongs in a global file that does not opt in (`tell-where` with an alternative), and approves writing it there. Repeat it. |
| `--resolve` | string[] | no | `<key>=<file>`: write that file's text as the body of the section the owner chose about. Repeat it. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).