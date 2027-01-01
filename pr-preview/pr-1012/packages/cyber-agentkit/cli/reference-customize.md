# cyber-agentkit reference customize

> Customize a name for the repo, local, or user tier, or a folder's project section, running no model: pick what it builds on (`extends`), write a body generated from a request with its record, or print what the generator reads (--base). Writes a file a contribution above hides, with a warning.

Customize a name for the repo, local, or user tier, or a folder's project section, running no model: pick what it builds on (`extends`), write a body generated from a request with its record, or print what the generator reads (--base). Writes a file a contribution above hides, with a warning.

## Synopsis

```text
cyber-agentkit reference customize <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | yes | Reference name, without the `.md` extension; or a family, `<prefix>.*`, to pick for every interface under the prefix at once (takes --extends or --extends-file, no `sections`). |
| `steps` | string[] | no | More steps for --extends, so `--extends a b` lists both, bottom first. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root: its `.agents/references/` is the repo tier, and its `package.json` names the dependency plugins. Defaults to the nearest folder at or above the current directory holding `.git`, else the current directory. |
| `--scope` | string | no | Tier to write: repo (default), `.agents/references/` at the root; local, only you in this repository, kept in the git folder its worktrees share and never committed; or user, `~/.agents/references/`. |
| `--in` | string | no | A folder strictly below the root, which must exist and not be ignored by git: acts on its project section, `<folder>/.agents/references/<name>.md`. Takes no --extends or --merge. |
| `--default` | string | no | The calling skill's folder, read only: its `references/<name>.default.md` joins the stack as the `default` tier. |
| `--plugin` | string | no | Not accepted: customize never writes a plugin's file; an author uses `create --plugin`. |
| `--extends` | string[] | no | The picks, bottom first: each a plugin holding the name, `<plugin>:<merge>` (such as `house-style:combine`), or `default`; `none` removes them. A file with no body is a selection. |
| `--extends-file` | string | no | A YAML file holding the whole `extends` list, with every step key (`merge`, `extends`, `sections`). |
| `--request` | string | no | A file holding the customizer's request, in their own words; recorded as `request`. Needs --body. |
| `--body` | string | no | A file holding the body the generator wrote; written as given, with the picks, sources, and request recorded. Needs --request. |
| `--merge` | string | no | How the body applies over what is below: patch (default), combine, or replace for a whole document. |
| `--implements` | string | no | Interface id the body implements: a whole document recording `implements` and `merge: replace`; with --in, a project section from the interface's stub. |
| `--base` | boolean | no | Print what the generator reads for the target, and write nothing: the name resolved with the picks, leaving out the target file, managed text, the tier above, and personal text; with --implements, the interface's stub first. |
| `--dry-run` | boolean | no | Print the target path and the exact content, and write nothing. |
| `--trace` | boolean | no | After the write, add the trace, in which the written file applies. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1012/packages/cyber-agentkit/cli/).

## Examples

Pick what a name builds on.

```sh
cyber-agentkit reference customize release-checklist --extends default --dry-run
```

The report gives the target path and the selection it would write. Run it again without `--dry-run` to write it.

```text
<project>/.agents/references/release-checklist.md

---
description: Steps to run before cutting a release.
tags: [release, checklist]
extends: [default]
notice: "One tier of the reference `release-checklist`. Another tier may override it: resolve it with the `reference` skill (`reference load release-checklist`), and read this file only when that cannot run."
---

## Steps

Run the tests, then tag the commit.

## Rollback

Revert the tag.
```

Print what a generator reads.

```sh
cyber-agentkit reference customize release-checklist --base
```

Nothing is written. The output is the name resolved with your picks, which a body written from a request builds on.

```text
<reference name="release-checklist" status="missing" code="reference-missing">no tier holds a document for "release-checklist"</reference>
```