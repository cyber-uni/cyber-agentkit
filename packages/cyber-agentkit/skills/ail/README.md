# AIL

Guards and runs every edit of agent instructions through the agent instruction language (AIL), so that ids, `depends`
edges, and seals stay true. An agent about to change an instruction file loads it, and another skill or plugin calls it
by name with an operation and gets back what was written or why it was refused.

Checks an instruction file's structure, prints a section by its id, opts a file in and manages its declared ids, and measures an always-loaded instruction, such as an `AGENTS.md` section or a section of a user's global instruction
file, by running it. An author, or a tool that offers vetted sections such as `buddy-agent-harness:enhance`, asks
`/ail compare` which of two wordings serves a repository better, and gets each criterion's pass rate for each
wording and the wording that wins, saved like a `/skill test` result. It does not measure a skill: `/skill test` does
that.

| Command | Does |
| --- | --- |
| `help` | lists the commands, as a bare `/instruction` does; runs no script and changes no file |
| `edit` | makes a change to agent instructions through the command that keeps them true; a file that does not opt in is edited as plain text |
| `call` | runs one operation for another skill and answers in a fixed block |
| `annotate` | sets or removes one annotation key of a declared section or entry |
| `compare` | runs the same outcome cases with each wording loaded as the project instruction file, and reports per-criterion pass rates and the winner |
| `check` | reports the structural problems of instruction files, or of the folders holding them: a duplicate or invalid id, a broken state record, or an edge to nothing fails, other problems warn, and a file that does not opt in passes, with a warning when it has `ail` comments |
| `format` | rewrites opted-in files in canonical form in place, keeping wording and the form Prettier writes, skips files that do not opt in, and leaves a file `check` would fail on unchanged with its problems; `--check` writes nothing and fails on a file not canonical, for CI |
| `init` | proposes the opt-in and `depends` edges for an instruction file, and writes them only with `--yes` |
| `find` | prints the section of an opted-in file that an address (an id, an id path, or its trailing part) names, found even after its heading was reworded |
| `tree` | reads an opted-in file as a syntax tree of its Markdown and AIL nodes; the default answer is the node counts, and `--full` includes the tree |
| `trace` | finds the declaration an address names and lists every `depends` edge and mention that names it, in that file and in each file `--also` names |
| `rename` | renames a section's heading or a bold ID and rewrites every `depends` edge and mention that named it, in that file and in each file `--also` names |
| `delete` | removes a bold ID or a plugin's claim so that address no longer names a section or an entry, after checking that file and each file `--also` names |
| `move` | moves a declared section and its subsections under another parent, or to the file root, after rewriting every `depends` edge and mention that named a moved declaration, in that file and in each file `--also` names |
| `split` | splits a declared section at a heading inside it and points each `depends` edge and mention that named the original at the part you choose, in that file and in each file `--also` names |
| `merge` | merges two declared sections of the same parent, keeping both headings and rewriting every `depends` edge and mention that named the second, in that file and in each file `--also` names |
| `explain` | shows what each section of an opted-in file reads, reaches, and is read by, and what a change to it would make stale; `--section` narrows it to one section, and `--case` lists everything an eval case's scope reads and the case's own definition, the same inputs `skill test` hashes, and each edge that did not resolve |
| `state` | prints the state of a section or a rule and who or what it came from |
| `seal` | shows the text a seal covers and writes its fingerprint: a settled section on the owner's confirmation, or a statement in any state |
| `history` | `retire` records a plugin section's current wording in its history before the author rewords it; `check --base <ref>` fails in CI a section whose wording changed without that entry |

```text
/ail compare 'AGENTS.md#Commit Discipline' drafts/commit-discipline.md
```

A wording is a file, or one section of a file named as `<file>#<id>` (in a file that opts in) or `<file>#<heading>`. The cases live in
`.agents/instruction-design/cases/<name>.yaml`, or the file `--cases` names; with none, the skill drafts them for
approval. Installed as a Claude Code plugin, it is `/cyber-agentkit:ail` (pnpm install: `pnpm-cyber-agentkit-ail`).

A comparison runs each case 5 times with each wording, unless the cases file or `--runs` sets another count. Before the
first run it estimates the runs, judge calls, and cost, and starts nothing when that is over the budget: $10 or 100
runs. Calls to the judge model count toward the cost, not the 100 runs. To change the budget, put it under a `## compare budget` heading in
`.agents/references/skill-design.autonomy.md`, or for yourself alone in `~/.agents/references/skill-design.autonomy.md`:

```markdown
## compare budget

$20 or 200 runs
```

Without that heading, a `## test budget` the repository or user set applies to comparisons too. `--budget-cost` and
`--budget-runs` change a limit for one comparison.

Choose the run count before running, and say why: 1 to check that a case works, 3 for a quick look, 5 to decide between the
wordings. Fix the final count before running.
Report the run count, and name no winner from fewer than 5 runs. When 3 are unclear, ask the
same comparison for `--runs 5`: it keeps the saved runs of both wordings and makes only the missing ones, never of one
wording alone. An edit to a wording, the cases, the model, or the judge makes all runs new. The command itself still names
a winner at any run count.

It ships in the `cyber-agentkit` plugin:

```text
/plugin marketplace add cyber-uni/marketplace
/plugin install cyber-agentkit@cyber-uni
```

## Research

How agents come to load it, on each harness, is in
[the trigger research](https://github.com/cyber-uni/cyber-agentkit/blob/main/.research/agent-instruction-skill-trigger/conclusion.md).
The plugin also ships a hook for Claude Code and GitHub Copilot CLI that refuses the first direct edit of an opted-in
file, once a session, when the skill was not loaded.
