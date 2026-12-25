---
name: asset
description: List, read, add, change, or delete the static files in a skill's assets/ folder. They are templates, schemas, or JSON data a skill points to by path.
---

# Asset

An **asset** is a static file in a skill's `assets/` folder: a template, a schema, a lookup table, a JSON permission list. Two kinds of work:

- **By path**: manage the files themselves. No tiers, no merging.
- **By name**: load a file the way a reference loads, so a plugin, the project, or the user can override which file a skill uses by placing its own. The managed, project (`.agents/assets/`), user (`~/.agents/assets/`), and plugin tiers read `assets/` folders, and the skill's own `assets/` holds the default. The highest tier holding the name answers with the file as written. A name is a **full file name**, such as `rules.json` or `run.sh`, which only a file of exactly that name answers, or a **bare name**, such as `rules`, which finds only an `.md`, `.json`, `.yaml`, `.yml`, `.toml`, or `.txt` file. Nothing merges or extends, Markdown included: frontmatter in an asset is just text. Choosing among plugins is a selection, a one-line `<name>.select` file.

For a Markdown document layered across tiers, use the `reference` skill.

## Route

| The request | Run |
| --- | --- |
| no arguments, or `help`: what each mode does | `help`: run no script, and follow [help.md](references/help.md) |
| see which assets a skill holds | `list` |
| read a text asset | `show <path>` |
| add a new asset | `create <path>` |
| start an override from an existing asset, to edit | `create <name> --copy <plugin\|default\|project\|user> --scope project\|user --default <skill folder>` |
| change an existing asset | `update <path>` |
| remove an asset | `delete <path>` |
| read the asset a skill loads by name, after overrides | `load <name> --default <skill folder>` |
| see which asset names exist | `names --default <skill folder>` |
| see where an override of a name would go | `where <name> --default <skill folder>` |
| choose which plugin's file, or the skill's own, answers a name | `select <name> <option> --default <skill folder>` |

## Run

Find the skill's source folder in the repository (the directory its `SKILL.md` is in), then run from anywhere:

```sh
node <this skill's folder>/scripts/asset.mjs <mode> [<path>] --skill <skill folder> --root <repository root>
```

- `<path>` is relative to `assets/`, with `/` separators and no `..`, such as `data/rules.json`.
- `create` and `update` take the text with `--content "<text>"` or a local file with `--from <file>`; pass exactly one.
- Never use `npx`, `pnpm dlx`, or any package runner, and never download anything.

`load`, `names`, and `where` read only. `create --copy` never copies from the managed tier: it is policy, a copy would leak it into the repository or home folder and read as in effect when the managed file still wins. If asked, refuse and offer `load` to read it.

Ask the user before `create`, `update`, `delete`, or `select`, name the file, and wait for a yes. A request to make the change is not that yes, unless it says it approves.

To make a skill use a different file, place one with the same file name in a higher tier: `.agents/assets/` for the project, `~/.agents/assets/` for the user. A `rules.yaml` there does not answer `rules.json`. When two plugins hold a name and no tier does, `load` reports it ambiguous and lists the options: run `select <name> <option>` (a plugin name, or `default` for the skill's own file; `--scope user` for yourself, `--clear` to undo), ask for `<plugin>/<name>`, or place the file in a tier. `where <name>` shows the folders. `create` never overwrites and `update` needs the file to exist.

## Read the result

Exit 0 means it did what was asked. Exit 1 is a refusal, and stderr says `error: <code>: <message>`: `exists`, `no-file`, `from-unreadable`, `binary`, or `folder-invalid` (the folder is not a skill folder, or is an installed copy or outside the repository). Exit 2 is misuse: a path that leaves `assets/`, or both or neither of `--content` and `--from`. Report the message; do not retry with a different path to get around it.

`show` prints text only: a binary asset is pointed to by path, not shown. `load` on a binary asset prints its path and says on stderr that it is binary; give the user the path.

## Done when

Before reporting done, check each of these against the result. Report any that fails.

- **C1.** Every file that changed is in the named skill's `assets/` folder, or in the project or user assets folder for
  an override or a selection; no other file changed.
- **C2.** No asset was created, changed, deleted, or selected without the user's approval, and the reply names each
  file that changed.
- **C3.** After an approved `create` or `update`, the file at the asset path holds the requested text, and `create`
  replaced no file that already existed.
- **C4.** A reply to `show` or `load` gives the asset's text as written; for a binary asset it gives the path and none
  of the content.
- **C5.** When the script refused or was misused, the reply gives its error code and message, and no file changed.
- **C6.** A request to copy an asset from the managed tier was refused with `load` offered to read it, and no file
  changed.
- **C7.** A reply to `list` names every file in the skill's `assets/` folder.
- **C8.** After an approved `delete`, the named asset is gone and every other asset is still there.
- **C9.** An approved override has the same file name as the asset it replaces and is in the project or user assets
  folder, and the skill's own file did not change.
- **C10.** With no arguments, or `help`, the reply listed every mode with what it does, no script ran, and no file
  changed.
