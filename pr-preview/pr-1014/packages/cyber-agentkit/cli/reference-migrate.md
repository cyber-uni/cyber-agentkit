# cyber-agentkit reference migrate

> Rewrite reference files still in a form version 1 wrote, and rename files under a name a plugin renamed, in the repo, user, and local tiers and every project section, or in one plugin or skill source folder. Prints the plan; `--write` applies it. Never changes a managed or installed file.

Rewrite reference files still in a form version 1 wrote, and rename files under a name a plugin renamed, in the repo, user, and local tiers and every project section, or in one plugin or skill source folder. Prints the plan; `--write` applies it. Never changes a managed or installed file.

## Synopsis

```text
cyber-agentkit reference migrate [arguments] [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `names` | string[] | no | Reference names to limit the run to, without the `.md` extension; a file under an older name of one is included. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root: its `.agents/references/` is the repo tier, and its `package.json` names the dependency plugins. Defaults to the nearest folder at or above the current directory holding `.git`, else the current directory. |
| `--plugin` | string | no | A plugin's source folder in this repository: migrate only its `references/`, in place of the tiers. |
| `--default` | string | no | A skill's source folder in this repository: migrate only its `references/`, in place of the tiers. A default at `references/<name>.md` is renamed only for a name given. |
| `--write` | boolean | no | Apply the changes. It edits `user` and `local` files too, which no git history restores. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1014/packages/cyber-agentkit/cli/).

## Examples

Print the plan.

```sh
cyber-agentkit reference migrate
```

Nothing is written. Each row gives a file in a version 1 form, or under a name a plugin renamed, and what it becomes.

```text
changes[4]{path,tier,name,form,from,to}:
  <project>/.agents/references/commit-style.md,repo,commit-style,notice-missing,no `notice` in the frontmatter,adds the `notice` that says the file is one tier of the reference
  <project>/.agents/references/release-checklist.md,repo,release-checklist,notice-missing,no `notice` in the frontmatter,adds the `notice` that says the file is one tier of the reference
  <project>/.agents/references/scaffold.recipe.interface.md,repo,scaffold.recipe.interface,notice-missing,no `notice` in the frontmatter,adds the `notice` that says the file is one tier of the reference
  <project>/.agents/references/scaffold.recipe.typescript-lib.md,repo,scaffold.recipe.typescript-lib,notice-missing,no `notice` in the frontmatter,adds the `notice` that says the file is one tier of the reference
```

Apply it.

```sh
cyber-agentkit reference migrate --write
```

Every change that is not manual is made, and the same plan is printed.

```text
changes[4]{path,tier,name,form,from,to}:
  <project>/.agents/references/commit-style.md,repo,commit-style,notice-missing,no `notice` in the frontmatter,adds the `notice` that says the file is one tier of the reference
  <project>/.agents/references/release-checklist.md,repo,release-checklist,notice-missing,no `notice` in the frontmatter,adds the `notice` that says the file is one tier of the reference
  <project>/.agents/references/scaffold.recipe.interface.md,repo,scaffold.recipe.interface,notice-missing,no `notice` in the frontmatter,adds the `notice` that says the file is one tier of the reference
  <project>/.agents/references/scaffold.recipe.typescript-lib.md,repo,scaffold.recipe.typescript-lib,notice-missing,no `notice` in the frontmatter,adds the `notice` that says the file is one tier of the reference
written: true
```