# cyber-agentkit reference where

> Give the repo, local, and user files, and with --in a folder's project section, a customization or a selection of a reference is written to, who each reaches and what hides it, leaving out, with why, a place whose file loading would not read, the main document's heading paths, and the read-only plugins and default the stack uses.

Give the repo, local, and user files, and with --in a folder's project section, a customization or a selection of a reference is written to, who each reaches and what hides it, leaving out, with why, a place whose file loading would not read, the main document's heading paths, and the read-only plugins and default the stack uses.

## Synopsis

```text
cyber-agentkit reference where <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | yes | Reference name, without the `.md` extension. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root: its `.agents/references/` is the repo tier, and its `package.json` names the dependency plugins. Defaults to the nearest folder at or above the current directory holding `.git`, else the current directory. |
| `--default` | string | no | The calling skill's folder: its `references/<name>.default.md` joins as the `default` tier. |
| `--in` | string | no | A folder strictly below the root: also give its project section's file. |
| `--trace` | boolean | no | Add every layer checked, with its outcome. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1031/packages/cyber-agentkit/cli/).

## Examples

See where a customization is written.

```sh
cyber-agentkit reference where release-checklist
```

Each place says who it reaches, and the heading paths of the document below it, which a section of the new file can match.

```text
name: release-checklist
status: found
files[2]{scope,path,reaches}:
  repo,.agents/references/release-checklist.md,everyone working in this repository
  user,~/.agents/references/release-checklist.md,"only you, in every repository"
headings[2]: Steps,Rollback
```