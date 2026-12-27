# The reference command

> Every reference subcommand, where the writing ones write, the output formats, the warnings, and the exit codes, with the library functions behind them.

Every subcommand runs as `npx -y cyber-agentkit reference <subcommand>`, and from the `reference` skill's bundled
launcher. Each name below links to its CLI page, which lists every argument and option.

## Subcommands

| Subcommand | Does | Writes |
| --- | --- | --- |
| [`load <name>...`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-load/) | Prints each reference, composed from its contributions, then its project sections. `--trace` says how it was built; `--metadata` adds the composed frontmatter; `--default <skill folder>` adds a skill's defaults | No |
| [`list [pattern]`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-list/) | Lists one row per name, with its description, and its status when not found. `*` in the pattern matches any run of characters. `--trace` adds a row per layer holding it | No |
| [`search <query>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-search/) | Finds references matching a query by name, description, tags, heading, or body, best ten first; `--full` for every match | No |
| [`docs <query>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-docs/) | Prints the few documentation sections that match a question, each with its heading path and site URL, plus the installed references they name. It prints text from the pages bundled in the installed package, so it works offline and matches the installed version | No |
| [`where <name>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-where/) | Shows the files a customization can go in, who each reaches, what hides each, and the heading paths to match | No |
| [`create <name>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-create/) | Starts a contribution from a template, or a stub from an interface with `--implements` | Yes |
| [`customize <name>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-customize/) | Picks what a name builds on with `--extends`, or writes a body generated from a request; runs no model | Yes |
| [`delete <name>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-delete/) | Deletes a contribution, and reports what answers the name afterwards | Yes |
| [`migrate [name]...`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-migrate/) | Prints the plan to rewrite version 1 files and rename files under a renamed name; `--write` applies it | With `--write` |
| [`implementations <id>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-implementations/) | Lists the implementations of an interface a consumer can load, each with its pin, and `inUse` for a `one` interface | No |
| [`check [name]...`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-check/) | Checks references against their shape and interface, and reports every warning `load` raises | No |
| [`excerpt <name> <party>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-excerpt/) | Prints a contract's version line, then one party's section word for word, for a brief; an opted-in contract may name the section by declared id | No |
| [`check-report <name> <file>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-check-report/) | Checks a report opens with a contract's version line, `Model:`, and `Status:` | No |
| [`uses <path>...`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-uses/) | Lists the references the given files or folders load, and whether a bundled default ships for each | No |
| [`advise <path>...`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-advise/) | Points out what the given text hard-codes that could move into references, as leads with their lines | No |
| [`audit <path>...`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-audit/) | Runs `advise` and `uses` together; deprecated | No |
| [`defaults <folder>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-defaults/) | Writes a skill's bundled default copies from its plugin's files; `--check` only checks them | Without `--check` |
| [`register <id>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/cli/reference-register/) | Adds an interface or a capability reference to the public registry by pull request or issue, after you confirm | Opens a pull request or issue |
| `registry search`, `list`, `show` | Look up the public [registry](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/registry/) for interfaces and systems with capability references | No |
| `registry add`, `update`, `remove` | Add, change, or remove a registry entry by pull request or issue, after you confirm; `register` is `registry add` | Opens a pull request or issue |

The pages of this section explain them by task:

- [Customizing](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/reference-system/customizing/): `where`, `create`, `customize`, and `delete`.
- [Authoring](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/reference-system/authoring/): `create --plugin`, `--implements`, `defaults`, and `registry`.
- [Checking](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/reference-system/checking/): `check`, `uses`, and `advise`.
- [Migrating](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/reference-system/migrating/): `migrate`.

## Where the writing subcommands write

`create`, `customize`, and `delete` act on the repo tier by default: `.agents/references/` at the root.

- `--scope local` acts on the local tier: `cyber-agentkit/references/` in the git folder all worktrees of the clone
  share. It fails with `local-outside-repository` outside a git repository.
- `--scope user` acts on the user tier, `~/.agents/references/`.
- `--in <folder>` acts on that folder's project section. The folder must be below the root, exist, and not be
  ignored by git.
- `create` and `delete` also take `--plugin <plugin folder>` or `--default <skill folder>`, for a plugin's or a
  skill's source folder in the repository.

Pass at most one of these options. None of them writes to a managed folder or to an installed copy of a plugin
or skill. `--dry-run` prints what a write would do. A write that a contribution above would hide still happens, with
a `reference-hidden` warning. A write never takes a qualified name.

`--root` sets the repository root on every subcommand except `advise`, `defaults`, `register`, and `registry`. By default it is
the nearest folder that holds `.git`, starting at the working folder and moving up. A root that does not exist fails with `root-missing`.

## Output

Output is agent-first: a command prints only the fields that answer it. The global `--format` is `toon` (the
default), `json`, or `text`. `load`, `excerpt`, `docs`, `create`, `customize`, and `delete` print text unless `--format` says otherwise.

- `load` prints one found name's document alone. Several names print as `<reference name="...">` blocks in the order
  asked. A name not found prints `<reference name="..." status="..." code="...">message</reference>` in its place.
- `load --format json` gives each found name's content as a string. A name not found, one that is not Markdown, one with
  warnings, or one with project sections is a record. With `--trace`, every entry is a record. `--metadata` makes every entry a record with its `status` and `metadata`.
- `--trace` adds the trace. In text it prints on stderr. [Customizing a reference](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/reference-system/customizing/#see-why-a-name-resolved-as-it-did)
  shows how to read it.

Every warning is `{code, message}`: the code is stable, and the wording is not. In text, a warning prints on stderr as
`warning: <code>: <message>`.

## Exit codes and errors

Errors follow the axi contract. A command that cannot complete prints one error value on stdout and writes nothing to
stderr. The value holds `error`, a stable `code`, any detail fields, and `help`.

| Exit | Means |
| --- | --- |
| 0 | The command answered. This includes `load` for a name not found (its `status` and `code` are in the answer), a `check` with failures, and an empty `list`, `search`, `docs`, or `implementations` |
| 1 | The command could not complete, such as a refused write (`file-exists`, `name-outside-interface`) or a missing root |
| 2 | A usage error, such as a missing name or two scope flags at once |
| 3 | `registry show` found no entry with that name (`registry-entry-not-found`) |

A warning never changes the exit code.

## From the library

The package exports the same operations:

```ts
import { loadReference } from 'cyber-agentkit'

const resolved = await loadReference('release-checklist', {
	root: process.cwd(),
	plugin: { name: 'my-plugin', root: pluginRoot },
	defaultSkill: skillFolder,
})
if (resolved.status === 'found') console.log(resolved.content)
```

A function that cannot complete throws `ReferenceError` with the same `code`; the table of codes is exported as
`referenceCodes`. The [library API](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-651/packages/cyber-agentkit/library/) lists every function.