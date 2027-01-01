# Disciplines

> What disciplines are — always-on behavioral habits for any agent or subagent, distinct from on-demand governance standards.

**Disciplines** are always-on behavioral rules that shape how any agent (main or sub) operates. They are not loaded on demand for a specific workflow — they are ambient, active in every session and in every subagent that carries them.

**Tagline:** Governance defines what is correct. Discipline defines what is habitual.

## What disciplines encode

Disciplines encode cross-cutting habits — behaviors the agent should follow everywhere, not just in one workflow:

- **When to act** — commit after each unit of work, not at the end of a session
- **How to behave** — always brief subagents with full context before delegating
- **What to avoid** — never batch unrelated changes into one commit

They are not standards for a specific domain. A discipline does not say "here is what a valid skill looks like" — that is governance. A discipline says "here is how you work, always."

## How disciplines reach the agent

Disciplines are ambient — they reach the agent through any always-on channel:

| Channel | How it works |
|---------|-------------|
| **`AGENTS.md` section** | Written into the repo's `AGENTS.md`; loaded by the harness at session start |
| **SessionStart hook** | Command registered to fire at session start; adds the rule text to the context |
| **Agent definition** | Written into a subagent's instruction block; active whenever that subagent is spawned |

A single discipline rule can be delivered through more than one channel — for example, written in `AGENTS.md` and reinforced by a SessionStart hook.

## Disciplines vs Governances

Both are verified the same way: give the agent a scenario, observe what it does, check the outcome. The distinction is not how you test them.

| | Discipline | Governance |
|---|---|---|
| **When active** | Always-on, any agent or sub | On demand, per workflow |
| **Content shape** | Cross-cutting behavioral habits | Normative rules for a specific domain |
| **Delivery channel** | Hooks, `AGENTS.md`, agent definitions | `governance show` via CLI |
| **Static analysis** | Not applicable — habits require behavioral observation | Yes — a check such as `/skill check` reads an artifact against written rules |

## Verifying discipline compliance

Discipline compliance is verified by behavioral testing: give the agent a scenario with the discipline active, observe what the agent does, and check the outcome. There is no document to diff — only behavior to observe.

This is the same mechanism used to verify governance compliance. The difference is content, not test method.

[ACED](https://cyberuni.github.io/cyber-sdd/aced/overview/) provides an evaluation framework for both.

## Example: Commit Discipline

[Commit Discipline](https://cyberuni.github.io/cyberplace/disciplines/commit-discipline/) is the canonical example. It encodes:

- Commit after each unit of work — do not batch
- One concern per commit, never two unrelated changes
- Stage explicitly by file, verify with `git diff --cached`
- Use Conventional Commits

It lives as a `## Commit Discipline` section in `AGENTS.md`, which the harness loads at session start. In a repository that uses the `repobuddy` plugin, `/repobuddy:repo enhance` offers that section.

## Creating a discipline

A discipline is a section in `AGENTS.md` (or a subagent definition), or the same text injected by a SessionStart hook. There is no special file format: the rule text itself is the discipline.

`cyber-agentkit instruction install` takes that text from a Markdown file, whole or one section of it, and installs it either way. Run it without `--as` first. It shows both ways and writes nothing:

```bash
npx cyber-agentkit instruction install rules.md --heading "My Discipline"
```

Then pick one:

| Choice | What it writes | When |
|--------|----------------|------|
| `--as section` (the default) | The section, at the end of the project's `AGENTS.md`, or with `--scope user` the harness's global instruction file; `--file` names another | Always works, also where hooks are banned |
| `--as hook` | A SessionStart hook for the harness you run in, or the one `--harness` names | You do not want the text in an instruction file |

The hook is supported on Claude Code, Codex, and GitHub Copilot CLI. On any other harness the command says why and writes nothing. Cursor is left out because it has an open bug that drops the context a session-start hook returns. Copilot CLI runs a project's hook only after you trust the folder, and an interactive Claude Code session does too (`claude -p` runs it without). Codex runs a hook only after you trust it in `/hooks`, and a project's hook also needs a trusted project. After `/compact`, Copilot CLI does not run the hook again, so the text lasts only as far as its summary keeps it.

Installing both ways does not load the text twice. At session start the hook looks at the instruction files the harness loads there, and adds nothing when one of them already holds the text or a section under the same heading. It also adds nothing when it is installed for both the project and the user with the same text.

The hook reads a source file inside the project at each session start. A source outside the project, such as one a plugin ships, is copied to `.agents/instructions/`, so run the command again to take a newer text.

### Removing it

`cyber-agentkit instruction list` shows what was installed: each name, as a section or a hook, for which harness, at which scope, and from which version. It marks an install older than the version you run.

`cyber-agentkit instruction uninstall <name>` takes one out. As with install, run it without `--as` first. It shows what is installed under the name and writes nothing:

```bash
npx cyber-agentkit instruction uninstall my-discipline
npx cyber-agentkit instruction uninstall my-discipline --as hook --harness all
```

It looks in the project for the harness you run in. `--scope user` looks in your user folders, `--harness` names another harness, and `--harness all` covers every one.

Only what install added is removed. Your other hooks and settings stay, and a settings file that does not parse is left alone. The copy in `.agents/instructions/` is deleted once no hook reads it. A section or hook you edited since is reported and left; `--force` removes it anyway.

To tell your edits from its own text, `--as section` records what it wrote in `.agents/instructions/<name>.sections.json`. Keep that file with the section. A section installed by 3.10.0 or earlier has no record, so remove it by hand.

## Related

- [Commit Discipline](https://cyberuni.github.io/cyberplace/disciplines/commit-discipline/) — the canonical example
- [Governances](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/agent-configuration/skills/governances/) — on-demand domain standards; the complementary concept
- [Agent Configuration](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1029/agent-configuration/overview/) — full picture of what shapes agent behavior
- [ADR-0001](https://github.com/cyberuni/cyberplace/blob/main/artifacts/adr/0001-governance-vs-discipline-taxonomy.md) — the decision that split governance and discipline into separate terms