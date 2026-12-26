---
name: reference
description: Load, create, customize, update, delete, migrate, find, inspect, or register a reference document. A reference is a document agents read by name (Markdown or a JSON, YAML, TOML, or text file), layered across the plugin, user, repo, and managed tiers, so also explain why a reference resolved as it did or change what the repo's copy says. Also wire a skill to load one, or migrate reference files left in a version 1 form, or under a name a plugin renamed, as a `reference-legacy-format` or `reference-renamed` warning asks. Also examine whether the system here, such as a GitLab, matches its capability reference, as `/reference doctor`. Also answer a how-do-I or what-is question about the reference system from its documentation, as `/reference docs <query>`. Also quote a contract's section for a brief, or check a report against it. Also search, show, add, change, or remove an entry of the public registry, such as whether a system's capability reference is already registered.
---

# Reference

Route the request to one mode, then follow that mode.

A **reference** is a document read by name. Each place that holds a **contribution** to a name is a **tier**:

- the plugins that ship the name, and the loading skill's **default** (`references/<name>.default.md` in its folder). They form the stack, bottom first, in the order `extends` gives. A step is a plugin, `default`, or `<plugin>/<reference>`, which brings that plugin's file for another reference. A YAML or JSON reference whose file writes `extends` merges over what is below key by key; TOML and text answer whole.
- `user`: `~/.agents/references/`, for one person in every repository. It applies over the stack.
- `repo`: `.agents/references/` at the repository root, for everyone working in it. It applies over `user`.
- `local`: `cyber-agentkit/references/` in the git folder every worktree of the clone shares, for one person in this repository. It applies over `repo`, is never committed, and is lost with the clone.
- a **project section**: `.agents/references/<name>.md` in a folder below the root. It states only what differs for work in that folder, and follows the main document.
- `managed`: an admin's folder for the running harness. It applies over the main document and over each project section.

Each contribution applies with its `merge`: `patch` (the default) replaces the text a section matches, `combine` adds after it, `replace` drops everything below, and `remove` turns the name off. An **interface** is a shape, declared in a `<id>.interface` reference, that other references implement. A **contract** (`<id>.contract`, with a frontmatter `contract:` block of id, version, and parties) is one exact text two parties share, named by its version. What answers a name is the `reference` command's decision. Never decide it by reading tier folders yourself.

## Route

| The request | Mode |
| --- | --- |
| no arguments, or `help`: what each mode does, and which one fits | [help.md](references/help.md): load it from this skill's folder and follow it |
| a skill's instructions name references, or an interface's implementations, to load with this skill | [Load](#load) |
| find a reference for a topic, list them, or list an interface's implementations | [Find](#find) |
| read a reference, learn why it composed as it did, where a customization goes, or check it against its interface; quote a contract for a brief, or check a report against one | [Inspect](#inspect) |
| write a new reference from text the author gives: for the repository, the user, a plugin to ship, or a skill's default; or stub an interface | [Create](#create) |
| edit the user's own reference file in place | [Update](#update) |
| choose what a name builds on, settle an ambiguous name, change what a reference says, or revise a stale one | [Customize](#customize) |
| remove a repo, local, user, or project-section contribution | [Delete](#delete) |
| bring reference files written for version 1 to the 2.0 form, or rename them as a plugin renamed their names, as a `reference-legacy-format` or `reference-renamed` warning asks | [Migrate](#migrate) |
| answer a how-do-I, what-is, or why question about the reference system itself (naming, interfaces, merging, layers), as `/reference docs <query>` | [Docs](#docs) |
| make a skill load a reference | [Wire a skill](#wire-a-skill) |
| find what text an agent reads (a skill folder, an `AGENTS.md`, an agent definition, a command file) hard-codes that could move into references, or list the references it loads | [Advise](#advise) |
| look up, search, or list the public registry, check whether a system's capability reference or an interface is already registered, or add, change, or remove an entry | [Registry](#registry) |
| examine the system a capability reference (`<system>.capabilities`) describes: does the system here match what it says, before updating Verified or after a step failed, as `/reference doctor <name>` | [Doctor](#doctor) |

Ask only when the request fits two modes. Otherwise pick one; outside Load, say which.

## Run the command

```sh
node <this skill's folder>/scripts/reference.mjs <subcommand> ...
```

`scripts/reference.mjs` is the package's `reference` command bundled into one file; it needs no `node_modules`. It finds the repository root from the working folder. Add `--root <repository root>` only when the working folder is not in the repository. A command that cannot complete exits 1 (or 2 for a usage error) and prints one error value on stdout, with `error` and `code` lines. A warning prints `warning: <code>: <message>` on stderr in text output, and does not change the exit code.

Outside Load, when the script is missing or cannot run, use `pnpm exec cyber-agentkit reference` when the package is a direct dependency, else `npx -y --prefix=<this skill's folder> cyber-agentkit@3.2.0 reference`, with the same arguments. Keep the `--prefix`: without it, `npx` inside a workspace takes a copy a nested package installed and fails with `cyber-agentkit: not found`. Load never falls back to a package runner.

## Load

Load [references/load.md](references/load.md) from this skill's folder and follow it, then return to the caller's work.

## Find

- For a topic, run `search <query>`. If nothing matches, say that nothing matched. Do not guess a name.
- When `search` carries a `count` field, it shows only the best matches. Run it again with `--full` when none of them fits.
- For every reference, run `list`. Add `--trace` for every contribution of each name and its outcome.
- For every name matching a pattern, run `list '<pattern>'`. `*` stands for any run of characters and the rest is literal.
- For the implementations of an interface, run `implementations <id>`. It lists each one a consumer can load, with its pin. Add `--trace` for each one it left out, with why. For a `one` interface it also gives `inUse`, the implementation a load builds on: a pin, or `default`. A family `<prefix>.*` lists every interface under the prefix at once, each as `implementations <id>` lists it. For a blueprint interface, an id ending `.blueprints`, each blueprint also shows its system and its capability reference's Verified entries; say them, so the user picks knowing how well each is verified.
- When `list` or `search` carries a `defaults` field, say that skills' defaults were not searched, and why.

## Docs

For a question about how the reference system works, run `docs "<query>"` with the question in a few words. It prints text from the documentation bundled with the installed package, so it works offline and matches this version: the few sections that match, each with its heading path and site URL, then the installed references they name. It runs no model and writes nothing.

- Answer from the printed sections and give each one's URL. Name nothing the output did not print.
- When it prints `0 documentation sections match`, say so, try other words once, then point to the site's `llms.txt`.
- When it names an installed reference, run `load <name>` to read it.

## Inspect

- To read a reference, run `load <name>`. Add `--metadata` for its composed frontmatter.
- To learn why a name composed as it did, run `load <name> --trace`. Report the stack and what built it, the contribution each section came from, each project section, and each layer that was `shadowed`, `stale`, `not used`, or `not read`, with its reason.
- To check a reference, run `check <name>...`: an interface document against its shape, an implementation against its interface, and every document for defects, with every warning `load` would raise. With no name, it checks every name. It exits 0; report each `failed` entry with its check, and each `warned` one with its warnings. Add `--plugin <folder>` for a plugin source folder here, composed by its own stack.
- To quote a contract for a brief, run `excerpt <name> <party>`, and put its output into the brief as printed, never a link.
- To check a report sent back under a contract, run `check-report <name> <file>`. On `passed: false`, report its `failure` and do not use the report.
- To guard a contract's version, run `check <name> --since <git ref>`: `contract-version` fails text changed without a version bump.
- To learn where a customization goes, run `where <name>`. Add `--default <skill folder>` when a skill loads the name, and `--in <folder>` for a folder's project section. Report each file, who it reaches, and what hides it. A plugin's or a skill's default contribution is read-only; never offer it as a place to write.

## Create

Load [references/create.md](references/create.md) from this skill's folder and follow it.

## Update

Use Update only for a file the user wrote by hand under `.agents/references/` or `~/.agents/references/`, or in the `local` tier's folder.

1. Run `load <name> --trace`. Find the `used` layer for that file.
2. If its trace row records a `request`, it is generated. Never edit it by hand; go to [Customize](#customize).
3. Show the user the change and the path. On approval, edit the file.
4. Run `load <name> --trace` again. The file must be `used`, and `load <name>` must give no `marker-unmatched` warning.

## Customize

Load [references/customize.md](references/customize.md) from this skill's folder and follow it.

## Delete

1. Run `load <name> --trace`. Use the bare name.
2. Choose the place: the repository (the default), the user with `--scope user`, the user in this repository alone with `--scope local`, or one folder's project section with `--in <folder>`. An author may also delete from a plugin's or a skill's source folder in this repository with `--plugin` or `--default`. An installed plugin's, a managed, or an installed skill's contribution is never deleted; offer a customization with `merge: remove` through [Customize](#customize) instead.
3. Run `delete <name> --dry-run` with that place's flag. Show the user the path and what will answer the name afterwards, and say so when a selection goes with the file.
4. On approval, run it without `--dry-run`.
5. Run `load <name> --trace` again. The deleted file must be gone from the trace.

## Migrate

Use Migrate for files a customizer or an author wrote: under `.agents/references/` at the root or in a folder below it, under `~/.agents/references/`, in the `local` tier's folder, or in a plugin's or a skill's source folder in this repository. `migrate` rewrites each version 1 form as its 2.0 form (`merge: merge-sections` is removed, `merge: first-wins` becomes `merge: replace`, `overrides` becomes `extends`, a skill's `references/<name>.md` becomes `<name>.default.md`, a qualified-name override `<plugin>/<name>.md` moves out of its subfolder to `<name>.md` with `extends: [<plugin>]`), and renames each file under a name a plugin renamed. It keeps the body and every other key.

1. Run `migrate`, with the names to limit it to, if any. For a plugin's source folder, add `--plugin <folder>`; for a skill's, add `--default <folder>` and the names the skill loads, since its other files may be its own documents. It prints the plan and writes nothing.
2. If it answers `0 changes`, say so and stop.
3. Show the user every row: the file, its tier, and the change. Say plainly that each `user` row edits a file in their home folder that no git history restores, and each `local` row one in the git folder that none restores either. For a `manual` row, show why; for a selection or a qualified-name override in a project folder, offer the `customize` command it gives, through [Customize](#customize).
4. With no user present, write nothing, and report the plan.
5. Only after the user approves, run the same command with `--write`.
6. Run `check` with the changed names. Report any `reference-legacy-format` or `reference-renamed` left, with its file.

## Wire a skill

A skill never runs the command itself. It carries one load line naming this skill and its package. Copy the line from the `README.md` in this skill's folder and replace the example names:

```text
Load `<name>` and `<name>` with the `reference` skill of `cyber-agentkit`.
Load the implementations of the `<id>` interface with the `reference` skill of `cyber-agentkit`.
```

Declare the same names in the skill's `SKILL.md` front matter, under the Agent Skills `metadata` map, so `uses`, `skill doctor`, and `reference defaults` find them whatever language the skill is written in:

```yaml
metadata:
  references: <name> <name>
  reference-interfaces: <id>
```

Each value is one string of names separated by spaces, since the spec makes every `metadata` value a string. A skill that loads only references sets only `references`. Once a skill declares either key, the lists are the whole of what it loads; `skill check` (SHP-20) fails on a load the lists leave out and on a declared name the text never mentions in backticks. A skill that declares neither is read for its loads instead: each backticked name that resolves here, and each English load line. Detection skips fenced code blocks, text wrapped in `<example>` and `</example>`, a skill folder's `evals` folder, and its root `README.md`.

A skill written for one harness may add that harness's typed form after the skill's name; the README lists each one. The skill may ship its own default of a name at `references/<name>.default.md` in its folder. Load adds it below every other contribution, and reads it on its own only when the command cannot run. A copy at `references/<name>.md` is not read as a default.

An author keeps a skill's copies in step with its plugin with `reference defaults <folder>`, given the skill's folder, run from the repository. It writes each missing or stale copy, copied from the plugin's `references/<name>.md` with `default` taken out of `extends`. With `--check` it writes nothing and fails on a copy that is missing, stale, misnamed, or no longer named by the skill. An interface the skill loads is copied as `references/<id>.interface.default.md`, the same rule applied to `<id>.interface`; a copy held as `references/<id>.interface.md` is misnamed. The documentation's [Kinds of reference](https://cyber-uni.github.io/cyber-agentkit/reference-system/kinds/) page gives the rule for every file form.

## Advise

Advise on what a text hard-codes that could move into references. It works on any text an agent reads, given as files or folders. The text's author owns the result: you propose, the user decides.

1. Run `advise <paths...>`. Add `--also <term>` for a host or tool of the user's own that the patterns do not know. It reports the files read with their sizes, `editable`, and `leads`. Run `uses <paths...>` for the references the text loads (`loads`), with the files that load each, whether a bundled default ships beside it and which tiers answer it, `gaps` (loads with no bundled default), and `interfaces` it loads.
2. Read the text. Remember that a lead is a candidate, not a finding: a pattern matched, and nothing more. Add what the patterns missed, such as a workflow written in prose with no list markers.
3. For each candidate, state its concern: provider or host, workflow or process, tool, output format or template, policy or criteria, or environment or paths. Then decide whether to keep it in the text or move it to a reference, with a one-line reason. Keep what the text cannot work without: what tells an agent when to use it, its core purpose, and steps with no sensible alternative. List kept candidates too, so the author sees they were considered.
4. For each move, name the interface the text should depend on instead of the concrete thing: the text should depend on an interface, not on a concrete provider, tool, or workflow, so a new host, tracker, or workflow is added by writing an implementation of the reference, not by editing the text. A suggested name follows the interface the reference implements, not a fixed naming rule. A large workflow fits in a reference. For each move, give the text to lift into the default and the line to replace.
5. Report the proposals as a list, each labeled. The commands record no verdict and write nothing; the verdicts are your proposal in this reply. The user decides each one.
6. Apply only a finding the user approves, with the commands that exist: `create <name> --default <folder>` for the default (see [Create](#create)), then [Wire a skill](#wire-a-skill) for the load line. Never edit text with `editable: false`: it is an installed copy and not the author's. Report the findings, and offer an override reference to the user instead.
7. After applying, run `uses <paths...>` again. Each moved reference must show `defaultAnswers: true` when no override exists, and the text behaves as before. Say so when a load shows another tier answering, or a gap.

`audit` is deprecated: it runs `advise` and `uses` together and is removed in the next minor release. Run those two instead.

## Registry

The public registry lists interfaces and the systems whose capability references plugins ship. It is optional: using either never needs it, and `load`, `list`, and `check` never read the registry. `registry search`, `list`, and `show` only read; `add`, `update`, and `remove` change it by a pull request or an issue.

**Look something up** (before writing a capability reference, or to see who ships one):

1. Run `registry show <name>` for one name: `<system>.capabilities` is a system, a bare name an interface or a system. A hit gives the entry's `url` and plugins: use them instead of writing another. Exit code 3 with `registry-entry-not-found` means nothing is registered under that name; its `near` list names entries to read first.
2. Run `registry search <text>` to find by topic, name, tag, plugin, or blueprint, or `registry list` with `--kind`, `--tag`, `--status`, or `--plugin`. Show what it printed, and name no entry it did not.
3. Read `stale` and `source` in the answer. `stale: true` is a copy kept from an earlier read, because the registry could not be reached: say "unknown", never "nobody ships it", for a miss. With `registry-unreachable` there is no answer: say so, and go on without the registry. `--offline` reads the kept copy only.

**Change it:**

1. `add <name>`: with what is known (`--description`, `--plugin`, `--tag`, `--status`, `--interface <url>`, `--blueprint` for a system, or `--file <entry.md>`). It looks the name up in the live registry first. `register <id>` is the same command.
2. `update <name>` takes `--description`, `--status`, `--add-plugin` and `--remove-plugin` (`name` or `name=url`), `--add-blueprint` and `--remove-blueprint` for a system, `--add-tag` and `--remove-tag`, or `--file` to replace the entry. `remove <name>` deletes the entry, or with `--plugin` or `--blueprint` takes one out; add `--reason`. Both read the live registry and need a network.
3. On `interface-registered` or `capability-registered` from `add`, the name is taken: show the entry's `url` and use it, or `update` it.
4. When `add` lists `near` matches, show each with its reasons and stop. Never decide yourself that one is the same or different. The user decides to reuse one, extend one, or go on. Only after they choose to go on, run again with `--seen <each id shown>`.
5. With nothing left to stop on, it shows the `route` it would take (`pull-request` or `issue`), `why`, and the `entry` or `changes`. Show all and ask. Opening an issue or a pull request is an outward action: run with `--yes` for the default route, or `--as issue` / `--as pull-request`, only on the user's explicit yes. With no user present, open nothing. An `update` or `remove` stops with `record-failed` when the registry's file changed since it was read: read again and redo it.
6. Report the `url` it gives. When `recorded` is `false` with a `url`, the GitHub tool is signed out: give the user that page to file the issue.

## Doctor

Load [references/doctor.md](references/doctor.md) from this skill's folder and follow it. `check` examines a reference as written; Doctor examines the system it describes, as it runs here.

## Rules

- **Only Create, Update, Customize, Delete, and Migrate write.** Load writes only a pick the user made for an ambiguous name. Find, Inspect, Registry, Wire a skill, and Doctor change no reference file. Doctor changes no file at all, and runs only the reading commands a capability reference's Detect names, after showing them. Registry reads freely, and opens an issue or a pull request, to add, update, or remove an entry, only on the user's explicit yes.
- **Never edit, move, rename, or delete a reference an installed plugin or skill ships, or a managed one, not even to migrate it.** Customize it instead. Its callers load it by name.
- **Never edit a generated document by hand.** Customize it again with its request.
- **Write only what the user approves.** Show the file and its path before you write or delete it. A request to create a reference from text the user gives is its approval: write it, then show the file and its path. With no user present, write nothing.

## Done when

Before reporting done, check each of these against the result. Report any that fails.

- **C1.** A file written or deleted by Create, Update, Customize, Delete, or Migrate is under `.agents/references/` at the root or in a folder below it, under `~/.agents/references/`, or, for Create and Delete, in a plugin's or a skill's source folder in this repository.
- **C2.** No file in an installed plugin or skill, or in a managed folder, changed.
- **C3.** The file and its path were shown to the user before the write or the delete, or, for a Create from text the user gave, right after the write. A delete also said what answers the name afterwards. A migrate showed every row of its plan.
- **C4.** After a write, `load <name> --trace` reports the written file as `used`, or names what hides it.
- **C5.** A written reference that declares `implements`, or is named `<system>.capabilities`, passes `check <name>`.
- **C6.** A Load, Find, or Inspect answer matches what the `reference` command printed. A search that matched nothing says so and names no reference.
- **C7.** Doctor changed no file, and on a name that is not a capability reference stopped with an error before running anything.
- **C8.** The doctor's report gives the version or tier found, or that the system was not detected; each feature whose version line or mark disagrees with it; and the Verified entry that covers it, or that none does.
- **C9.** When a step failed while following a blueprint, the reply named the blueprint and its capability reference, and offered the doctor, a report to the author, and a patch for this repository, making none of them.
- **C10.** With no arguments, or `help`, the reply listed every mode with what it does, no script ran, and no file
  changed.
