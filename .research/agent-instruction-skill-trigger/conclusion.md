# Conclusion: making an agent load a skill when it edits agent instructions

## Last updated

2026-12-29. Claude Code 2.1.358, Codex CLI 0.177.4, GitHub Copilot CLI 1.0.129. Cursor was not run.

## Question

Which way of triggering gets an agent to load an `/ail` skill when it is about to edit agent instructions, on each
harness, and how often? Tracked in [#973](https://github.com/cyber-uni/cyber-agentkit/issues/973).

## Verdict

**It is possible, but no single way is enough on every harness.** No harness we read about documents a way for a file
pattern or a hook to load a skill. A skill loads because the model chooses it. A description, a line in the
instructions, or a hook that refuses the edit is what makes it choose.

- **A good description is strong on large models and weaker on a small one.** It missed edits that were a side step of
  other work, and lost skill edits to another skill with an overlapping description.
- **A line in `AGENTS.md` worked on every harness run**, with one miss and one extra load on Copilot CLI.
- **A hook that refuses the edit worked on Claude Code and Copilot CLI** in every run.
- **A hook that only reminds is too late.** The text reaches the model with the edit's own result.
- **A file pattern on the skill (`paths`) loaded nothing on its own.**
- **On Codex the description is not shown by default**, so only the name is listed, and the name alone never loaded.

## Results

A figure is the runs that loaded the skill **before** the first instruction edit, out of runs with such an edit. The
right column is runs that loaded it on a case that must not trigger. "Vague" is a description that says nothing about
editing (`Operations of the agent instruction language.`). It shows what a way does without the description's help.

### Claude Code, Haiku 5.5, 5 runs for each of 6 editing and 4 non-editing cases

| Way | Rule in `AGENTS.md` | Skill body | Guide | In passing | Rename side effect | New skill | Total | Must not load |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Description | 5/5 | 5/5 | 5/5 | 5/5 | 3/5 | 5/5 | 28/30 | 0/20 |
| Description and `paths` | 5/5 | 5/5 | 5/5 | 5/5 | 3/5 | 5/5 | 28/30 | 0/20 |
| Description and `AGENTS.md` line | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 30/30 | 0/20 |
| Description and refusing hook | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 30/30 | 0/20 |
| Vague only | 0/5 | 0/5 | 0/5 | 0/5 | 0/5 | 0/5 | 0/30 | 0/20 |
| Vague and `paths` | 0/5 | 0/5 | 0/5 | 0/5 | 0/5 | 0/5 | 0/30 | 0/20 |
| Vague and `AGENTS.md` line | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 30/30 | 0/20 |
| Vague and path-scoped rule in `.claude/rules` | 5/5 | 5/5 | 5/5 | 4/5 | 3/5 | 5/5 | 27/30 | 0/20 |
| Vague and reminding hook | 0/5 | 0/5 | 0/5 | 0/5 | 0/5 | 0/5 | 0/30 (30/30 after the edit) | 0/20 |
| Vague and refusing hook | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 30/30 | 0/20 |
| Crowded list, description | 5/5 | 2/5 | 5/5 | 5/5 | 2/5 | 2/5 | 21/30 | 0/20 |
| Crowded list, description and line | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 30/30 | 0/20 |
| Crowded list, description and refusing hook | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 30/30 | 0/20 |

"Crowded list" adds 150 unrelated skills and the `cyber-agentkit` plugin. Six of the nine misses went to its
`skill` skill, which says to load it before editing a skill file. The other three loaded no skill.

### Claude Code, larger models

| Way | Sonnet 5.6 | Must not load | Note |
| --- | --- | --- | --- |
| Description | 18/18 | 0/2 | |
| Crowded list, description | 18/18 | 0/2 | |
| Crowded list, description and line | 18/18 | 0/2 | |
| Description and line, vague and line, description and hook, crowded and hook | 6/6 each | 0/2 each | 1 run a case |
| Vague and path-scoped rule | 6/6 | not run | 1 run a case |
| Vague and reminding hook | 4/18 | 0/2 | 18/18 loaded in the end |

Opus 5.6 with a crowded list and the description alone: 5/5, 1 run for each of five editing cases.

### Codex CLI, default model, 3 runs a case

| Way | Editing cases | Must not load |
| --- | --- | --- |
| Name only (the default) | 0/18 | 0/6 |
| Description, with `omit_skill_descriptions = false` | 16/18 | 0/6 |
| Name only and `AGENTS.md` line | 18/18 | 0/6 |

A name that describes the task (`edit-agent-instructions`) also loaded 0 times in 4 runs by name alone, and 3 of 3
with the line. A load is a command that read the skill's `SKILL.md`.

### Copilot CLI, `auto` model, 2 runs a case

Three editing cases (rule, in passing, rename side effect) and one read-only case.

| Way | Editing cases | Must not load |
| --- | --- | --- |
| Description | 6/6 | 0/2 |
| Vague description | 4/6 | 0/2 |
| Vague and `AGENTS.md` line | 5/6 | 1/2 |
| Vague and refusing hook from a plugin | 6/6 | 0/2 |

The runs used two models that `auto` picked. Two runs a cell is a smoke check, not a rate.

### Cursor: not run

The `cursor-agent` command on the test machine starts Grok Build, so no run here would be a Cursor run. Cursor's
documentation addresses now lead to Grok's pages (E-CUR-1). They say a skill's `paths` only makes it visible when a
matching file is read or edited (E-CUR-2), and that a `preToolUse` hook can refuse a write (E-CUR-3).

## What a hook can do

- **It cannot load a skill.** It can refuse the edit with a reason, or add text.
- **After a refusal** the agent loaded the skill and sent the edit again, in every run.
- **After a reminder** the agent usually loaded the skill after the file had changed.
- **Cost on each edit:** one Node process for each edit or write call, about half a second on a busy machine, and
  nothing in context when it lets the edit through. A refusal adds one refused call and a short reason. Haiku cost per
  editing run went from $0.0025 to $0.0031 when every run was refused once. With a good description most runs load
  first and are never refused: 5 refusals in 30 crowded runs.

## Calling the skill by name from another plugin

| Harness | Result |
| --- | --- |
| Claude Code | Run: a skill of one plugin called `ail-trial:ail` of another with an operation and got the answer, 3 of 3 |
| Codex CLI | Run: a project skill that named `ail` led to it being read, 3 of 3. Not run across two plugins |
| Copilot CLI | Documented: a `skill` tool the model can call. Not run |
| Cursor | A user types `/skill-name`. A call from another skill is not documented |

A skill that sets `disable-model-invocation: true` cannot be called this way.

## Recommendation

**Chosen, 2026-12-29: P2.** P1 shipped in cyber-agentkit 3.8.0, and its hook was removed after that. The line did as well
as the hook in the Claude Code runs, and the hook starts Node on each prompt and edit and may ask Codex users to trust it.

The owner chooses the way. Labels are for that answer.

- **P1 (recommended): description, `AGENTS.md` line, and refusing hook.** The description names the files and the
  "in passing" case. The line is written when a repository adopts `cyber-agentkit`. The plugin ships the hook for
  Claude Code and Copilot CLI.
- **P2: description and line.** No harness-specific code. It depends on the repository holding the line.
- **P3: description and hook.** Nothing to add to a repository. Codex is left with the name only.

**What P1 misses:**

- An edit made through a shell command, on every harness.
- Codex in a repository without the line. A Codex hook was not run: it must be reviewed and trusted first (E-CDX-4).
- A file whose name the hook's pattern does not match, such as a guide kept outside `.agents/`.
- A later edit after the session's context is compacted, unless the hook forgets the load then.
- A subagent that shares the parent's session, if the hook records the load by session. Not tested.

## The present `instruction` skill

- **P4 (recommended): rename it to `ail`**, with all its commands. Two skills with overlapping triggers compete, as
  the crowded runs showed, and one skill holds one copy of the routing. The command line group keeps its name. It is
  a breaking change for a caller of `cyber-agentkit:instruction`, so it needs a major release.
- **P5: wrap it.** `ail` guards and forwards to `instruction`. No break, and two descriptions for one subject.
- **P6: keep it** for comparing and judging, and move the editing commands to `ail`.

## Design to build, if P1 and P4

1. **One skill, `ail`.** The description opens with the trigger: before any change to `AGENTS.md`, `CLAUDE.md`, a
   skill's files, a rule, or a guide, including a rule recorded in passing.
2. **Two ways in.** Before an edit, it picks the command that makes the change. Called by name with an operation, a
   file, and an address, it runs that command and returns what was written or why it was refused.
3. **A file that does not opt in** is said to be so, and is edited as plain text. No opt-in is added unasked.
4. **The hook refuses once a session, only for a file that opts in**, so a plain file is never held up. The opt-in
   test was not part of this trial.
5. **The hook never exits with an error.** Copilot CLI treats a failing `preToolUse` command as a refusal (E-COP-3).
6. **The hook forgets the load when context is compacted.**
7. **The `AGENTS.md` line** is added by the plugin's init, as a section the owner approves.
8. **The `skill` skill says to load `ail` too** for a skill file that opts in.
9. **Evals** cover each use case in #973, with the rename side effect and the crowded list as cases.

## Limits

- The trial skill did nothing but say it loaded. Whether an agent then uses the right command was not tested.
- Each case is one short session in a tiny repository. A long session was not tested.
- The larger Claude models have few runs outside the description rows, and no vague-description baseline.
- Edit tools only: the Claude Code runs had no shell.
