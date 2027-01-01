# cyber-agentkit reference delete

> Delete a repo, local, or user contribution, a folder's project section, or one in a plugin's or a skill's source folder, with a non-Markdown file's metadata file, and report what answers the name afterwards. Never deletes an installed or managed one.

Delete a repo, local, or user contribution, a folder's project section, or one in a plugin's or a skill's source folder, with a non-Markdown file's metadata file, and report what answers the name afterwards. Never deletes an installed or managed one.

## Synopsis

```text
cyber-agentkit reference delete <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | yes | Reference name, without the `.md` extension. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root: its `.agents/references/` is the repo tier, and its `package.json` names the dependency plugins. Defaults to the nearest folder at or above the current directory holding `.git`, else the current directory. |
| `--scope` | string | no | Tier to delete from: repo (default), local, or user. |
| `--in` | string | no | A folder strictly below the root, which must exist and not be ignored by git: acts on its project section, `<folder>/.agents/references/<name>.md`. |
| `--plugin` | string | no | A plugin's source folder in this repository: acts on its `references/<name>.md`. |
| `--default` | string | no | A skill's source folder in this repository: acts on its `references/<name>.default.md`. |
| `--dry-run` | boolean | no | Print the file that would be deleted and what would answer the name then, and delete nothing. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1005/packages/cyber-agentkit/cli/).

## Examples

Preview a delete.

```sh
cyber-agentkit reference delete release-checklist --dry-run
```

The report names the file and what answers the name afterwards.

```text
<project>/.agents/references/release-checklist.md

would delete. "release-checklist" is missing: no tier holds a document for "release-checklist".
```