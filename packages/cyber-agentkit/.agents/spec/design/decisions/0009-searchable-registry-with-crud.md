# 0009 — The public registry is one searchable registry that skills can read and write

**Status:** accepted (2026-12-07). D1 is answered; the Council accepted the other recommendations (D2 to D9), except as noted under "Built". Open decisions are labeled D1 to D9 below; options are O1 to O6. No code
is written until the Council answers. Builds on decision 0008 (Q14, O52), which added the capability area beside the
interface area.

## Gap found

The registry holds two areas, `registry/interfaces` and `registry/capabilities`. A consumer such as
[project-tracker#22](https://github.com/cyber-uni/project-tracker/issues/22) needs to ask, before it writes
`github.capabilities`, `gitlab.capabilities`, and `jira.capabilities`, whether another plugin already ships them. Today
only a lookup buried in `reference register` can answer that, and it answers by trying to record something.

| Capability | State | Where |
| --- | --- | --- |
| Look a name up before registering (same name, near matches) | exists, inside `register` only | `reference register <id>` |
| Open a PR or an issue to add an entry, on explicit yes | exists | `reference register` (`--yes`, `--as`) |
| Interfaces and `<system>.capabilities` | exist | `register`, `registry/interfaces` |
| Blueprints | listed as a field of a system entry; not their own kind | `registry/capabilities/<system>.md` |
| Standalone `search`, `list`, `show` in the CLI | **missing** | none |
| `update` and `remove` in the CLI | **missing**; `register` only says "open a pull request that edits the file" | none |
| A command group for the registry | **missing**; the only door is the single verb `reference register` | none |
| Read without a network | **missing**; every read hits the GitHub contents API | `readRegistryFolder` |
| Skill guidance for read, update, remove | **missing**; the `reference` skill's Register section covers add only | `skills/reference/SKILL.md` |
| Registry content for capabilities | **empty**: `registry/capabilities/` does not exist, though `registry/README.md` describes it; the site says "No systems are registered yet." | `registry/` |
| Website list, filter, show pages | exist, per area, client-side filter by text, tag, status | `apps/web` `RegistryList.astro` |
| Website cross-area search, kind facet, top-level entry | **missing**; two sibling sidebar groups, each its own page | `astro.config.mjs` |

The hypothesis in the brief holds: lookup exists inside `register`, and no standalone read, update, or remove path
exists. The website reads better than the CLI: it already lists, filters, and shows.

## Data model across kinds

One registry, one entry per file, Markdown with a YAML header and a free-text body, as today. A **kind** is an area:
a folder, a key field, a parser, and a noun.

| Kind | Folder | Key | Kind-specific fields |
| --- | --- | --- | --- |
| `interface` | `registry/interfaces/<id>.md` | `id` | `implementations`, `usage`, `interface` (link) |
| `capability` | `registry/capabilities/<system>.md` | `system` | `blueprints` |

Shared fields on every kind: `description`, `plugins` (name, optional `url`), `tags`, `status`, body. A blueprint stays
a list inside its system's entry, not a kind, because its name already carries its system
(`<interface>.blueprints.<system>.<solution>`) and a system's blueprints are read together. A new kind, such as
`aspects` or `templates`, is one new area record, not a new command. Entry files keep the repository as the one store;
no database.

## Commands

A `registry` subcommand group under `reference`, `cyber-agentkit reference registry`, with six subcommands. `--kind interface|capability` narrows; without it
a read spans every kind and each row says its kind.

| Subcommand | Kind | Behavior |
| --- | --- | --- |
| `reference registry search <text>` | read | Rank entries by name, description, tag, plugin, and blueprint across kinds; the existing near-match scorer is reused. |
| `reference registry list` | read | Every entry, filtered by `--kind`, `--tag`, `--status`, `--plugin`. |
| `reference registry show <name>` | read | One entry in full. `<system>.capabilities` and a bare interface id both resolve; a miss exits with a distinct code and lists near matches. |
| `reference registry add <name>` | write | Today's `register`: look up, stop on the same name or near matches, show route and entry, open only on yes. |
| `reference registry update <name>` | write | Edit an existing entry: `--add-plugin`, `--remove-plugin`, `--add-blueprint`, `--description`, `--tag`, `--status`, or `--file`. Shows the diff, opens a PR editing the file only on yes. |
| `reference registry remove <name>` | write | A PR deleting the file, or, with `--plugin` or `--blueprint`, removing that one line. Shows what goes, opens only on yes. |

`reference register <id>` stays and delegates to `reference registry add`, so existing skills and docs keep working. It is
marked deprecated in its help, with removal decided later (D3).

## How a write reaches the public registry

Unchanged from `register`, extended to update and remove. Every write first shows the route (`pull-request` or
`issue`), why, and the exact entry or diff. It opens nothing without `--yes` or `--as`; with no user present it opens
nothing. A pull request needs a signed-in `gh` and a fork; an issue is the fallback, and when `gh` is signed out the
command returns the new-issue URL. `update` and `remove` on a missing name fail with the near matches rather than
create. An update to an entry whose files moved on since the read is a conflict, reported, never forced. The registry
never writes in this repository's checkout and never pushes to `main`.

## Offline and registry-unreachable behavior

- **Writes need the network.** Add, update, and remove stop with `registry-unreachable` and record nothing, as
  `register` does today. They never decide from a guess.
- **Reads prefer live data.** Search, list, and show read the live registry. On failure they fall back to a cached
  copy in the user cache folder, marked `stale: true` with its age, and say so. With no cache they exit with
  `registry-unreachable` and print no answer. A skill treats an unreachable or stale answer as "unknown", never as
  "nobody ships it" (D5).
- **Fewer calls.** The live read costs one listing plus one fetch per file against the unauthenticated GitHub API
  (60 requests per hour). The site build already compiles every entry to JSON; publishing that index at a stable URL
  makes a read one request (D4).

## How a skill uses it

A skill calls the read commands freely: they change nothing. The project-tracker flow becomes: `reference registry show
github.capabilities --kind capability`; found means use that plugin's reference and stop; not found (exit code, not an
empty string) means write it, then offer `reference registry add`; unreachable means say it is unknown and go on without
registering. The write commands are outward actions: a skill runs them only on the user's explicit yes. The `reference`
skill's Register section becomes a Registry section covering the six subcommands, and its Rules keep "opens an issue or
a pull request only on the user's explicit yes". Output stays machine-readable (the `result` shape `register` uses), so
a skill never parses prose. Whether this is a new `registry` skill or a section of `reference` is D2.

## Website surface

- One top-level **Registry** entry in the sidebar, in place of two sibling groups. Its page lists every kind with a
  kind facet beside the existing tag and status filters, and one search box across kinds.
- Per-entry pages keep their URLs (`/interfaces/<id>/`, `/capabilities/<system>/`) so no link breaks. Each shows the
  CLI line to read it, `reference registry show <name>`, and the edit and remove links.
- The build also publishes the compiled index as `registry.json`, the file the CLI's fast read uses (D4). The build
  fails on an entry with a problem or a dead link, as today.
- An empty kind says how to add the first entry instead of only "No systems are registered yet."

## Options considered

- **O1. Extend `reference register` with read and write verbs** (`reference register search`). Smallest change, but
  `register` already means "add", the registry is not only references, and the verb collides with the group's name.
- **O2. New `reference registry` group; `register` becomes an alias.** One door for every kind, beside the other `reference` verbs. The Council chose the name (D1): `registry` alone is too generic. The alternative spelling, a separate top-level `reference-registry` command, is not taken. Cost: a second command to document, and an alias to carry. **Recommended.**
- **O3. Beside it: add only read commands, leave `register` as the only writer.** Quick win for project-tracker, but
  update and remove stay hand-edited pull requests, so the "CRUD" request is not met.
- **O4. A hosted registry service with an API.** Real search and writes without PRs, but it adds hosting, auth, and
  moderation, and breaks "the repository is the store". Rejected.
- **O5. Read by cloning the repository into a cache.** Works offline after the first read, but is heavy for a few
  small files. Rejected for the live read; a one-file index (D4) does the same job.
- **O6. Writes by direct push or by `gh` API commit to `main`.** Skips review. Rejected: every write is a reviewed PR.

**Recommendation:** O2 with the cached, indexed read of D4, and the write rules above.

## Open decisions for the Council

- **D1.** **Answered.** O2, spelled `reference registry <verb>` (Council: bare `registry` is too generic; `reference-registry` was the other acceptable spelling). Others (D2 to D9) accepted as recommended.
- **D2.** Skill home: extend the `reference` skill, or add a `registry` skill (recommended: extend now, split when a
  non-reference kind appears).
- **D3.** `reference register`: keep as a permanent alias, or deprecate and remove in a later minor.
- **D4.** Read source: live GitHub contents API as today, or the published `registry.json` index with the API as
  fallback (recommended).
- **D5.** Offline reads: a stale cache marked `stale: true` (recommended), or fail closed.
- **D6.** Are blueprints a field of a system entry (recommended) or their own kind with their own folder?
- **D7.** Update and remove semantics: one PR per call, editing or deleting the file (recommended), or batching.
- **D8.** Which kinds ship in the first build: interface and capability only (recommended), or add aspects or
  templates now.
- **D9.** Seed `registry/capabilities` with `github`, `gitlab`, and `jira` entries for project-tracker, and fix
  `registry/README.md` to match the folder (recommended, as its own small PR).

## Built

All six commands, the cached and indexed read, the skill section, and the website page ship as described, with these
choices:

- The command group is `reference registry`; `reference register` stays an alias of `registry add` (D1, D3).
- Decision D9 is half done. `registry/README.md` now matches the folder (`capabilities/` appears with its first entry). No
  `github`, `gitlab`, or `jira` entry is seeded: an entry lists plugins that ship the capability reference, and none
  ships one yet. The first plugin to ship one registers it with `registry add`.
- A change reads the live repository, never the index or the cache, and a pull request first checks that the
  registry's file is still the one it read.
- Exit code 3 is `registry-entry-not-found`; a name that is both an interface and a system exits 2 until `--kind` says which.
