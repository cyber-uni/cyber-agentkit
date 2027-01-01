# cyber-agentkit reference uses

> List the references the given files or folders load with the `reference` skill, as a skill declares them under `metadata.references` and `metadata.reference-interfaces`, else each backticked name that resolves here and each load line: each name, the files that name it, whether it was `declared` or `detected`, whether a bundled default ships beside it (references/<name>.default.md), and which tiers answer it here; the interfaces whose implementations they load; and `gaps`, the names with no bundled default. Writes nothing.

List the references the given files or folders load with the `reference` skill, as a skill declares them under `metadata.references` and `metadata.reference-interfaces`, else each backticked name that resolves here and each load line: each name, the files that name it, whether it was `declared` or `detected`, whether a bundled default ships beside it (references/<name>.default.md), and which tiers answer it here; the interfaces whose implementations they load; and `gaps`, the names with no bundled default. Writes nothing.

## Synopsis

```text
cyber-agentkit reference uses <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `paths` | string[] | yes | Files or folders an agent reads, such as a skill folder, an AGENTS.md, or an agent definition. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root: its `.agents/references/` is the repo tier, and its `package.json` names the dependency plugins. Defaults to the nearest folder at or above the current directory holding `.git`, else the current directory. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1035/packages/cyber-agentkit/cli/).

## Examples

List the references a skill folder loads.

```sh
cyber-agentkit reference uses skills/file-bug
```

Each name comes with the files that load it, whether a bundled default ships beside it, and the tiers that answer it here. Nothing is written.

```text
loads[1]:
  - name: bug-title
    default: true
    status: found
    answeredBy[1]: default
    defaultAnswers: true
    files[1]: skills/file-bug/SKILL.md
    source: detected
```