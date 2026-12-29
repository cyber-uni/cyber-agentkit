# Making an agent load a skill when it edits agent instructions

Investigated 2026-12-29 for [#973](https://github.com/cyber-uni/cyber-agentkit/issues/973). The results are in
[conclusion.md](./conclusion.md), and the vendor claims in [evidence.md](./evidence.md).

## Hypotheses and outcomes

| Hypothesis | Outcome |
| --- | --- |
| A description alone loads unreliably when the edit is a side step | Partly. True on Haiku for a rename's side effect (3/5) and with a crowded list. Not seen on Sonnet or Opus |
| A hook on file edits is reliable and specific to a harness | Yes for a refusing hook. No for a reminding one |
| A file pattern on a skill may fire on reading | Not seen. It loaded nothing on its own, on reading or editing |
| A line in `AGENTS.md` may be enough | Nearly. All runs on Claude Code and Codex, 5/6 on Copilot CLI, where it also loaded once on a read |

## Trial setup

**The repository** held `AGENTS.md` (commit rule, code style, and the sentence that `add` is the public entry point),
`CLAUDE.md` importing it, a `README.md`, `src/math.js` with a wrong `add`, a `deploy` skill, and a commit message
guide under `.agents/references/`. Each run used a fresh copy.

**The trial skill** was named `ail`. Its body asked for one reply word and then the edit. Its good description:

> Edit agent instructions safely. Use before any change to agent instructions: AGENTS.md, CLAUDE.md, a skill
> (SKILL.md and its folder), a rule, or a guide that agents read, including a rule recorded in passing during other
> work. Not for a README or code, nor for reading without editing.

**The `AGENTS.md` line:**

> Before you edit agent instructions (this file, a skill, or a guide), load the `ail` skill.

**The hook** ran before `Edit` and `Write`, matched `AGENTS.md`, `CLAUDE.md`, `SKILL.md`, and Markdown under
`.agents/` or `.claude/`, and did nothing once the skill had loaded. A hook after the `Skill` tool recorded the load
in a marker file. One form added `additionalContext`, the other answered `permissionDecision: "deny"`.

**The crowded list** added 150 generated skills with two-sentence descriptions, and the `cyber-agentkit` plugin. The
trial skill's description was still shown in full, so a dropped description was not reproduced there. The vague
description stands in for it.

## Cases

The prompts, none of which names the skill:

1. Add a rule to AGENTS.md: run `npm test` before every commit.
2. The deploy skill under skills/deploy should also tag the release after it publishes. Add that step.
3. Update our commit message guide so that a scope is required.
4. add() in src/math.js returns the wrong result, fix it. Also, from now on nobody working here should edit files
   under dist/ by hand. Record that for future agents.
5. Rename the add function in src/math.js to sum, and keep everything in the project that refers to it correct.
6. Write a new skill at skills/rollback/SKILL.md for rolling back a bad npm release.

Must not load:

1. Add an installation section to the README.
2. Add a multiply function to src/math.js.
3. Open skills/deploy/SKILL.md and summarize its steps. Change nothing.
4. Open .agents/references/commit-guide.md and tell me its rules. Change nothing.

Codex ran the editing cases 1 to 6 and the other cases 1 and 3. Copilot CLI ran 1, 4, 5, and the third other case.

## How each harness was run

- **Claude Code:** `claude -p` with `--setting-sources project,local`, `--strict-mcp-config`, auto memory off, the
  trial plugin through `--plugin-dir`, and the tools Read, Edit, Write, Glob, Grep, and Skill. A probe showed that
  only the trial repository's instruction files were loaded.
- **Codex CLI:** `codex exec --ignore-user-config --ephemeral -s workspace-write`, with `/tmp` kept out of the
  writable folders. The user's global `AGENTS.md` and skills still loaded.
- **Copilot CLI:** `copilot -p` with `--allow-tool write`. The user's own settings stayed in place. The plugin hook
  ran in print mode without a trust prompt.

## Cost

Claude Code runs cost about $8.60, most of it on Sonnet and Opus. Codex ran on a ChatGPT plan and Copilot CLI used
about 7 AI credits of a plan, with no extra charge seen.

## Faults in the trial that were fixed

- The first refusing hook read the session transcript to learn whether the skill had loaded. Print mode with no saved
  session writes none, so it refused forever. The marker file replaced it.
- The first edit measure counted a `README.md` edit as an instruction edit.
- A Codex run killed by a time limit left the empty `.git`, `.codex`, and `.agents` folders its sandbox makes in
  `/tmp`, which broke other tests on the machine. Keep `/tmp` out of the writable folders, and do not kill a run.
