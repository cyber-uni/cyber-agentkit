---
name: init-cyber-agentkit
description: Set up a repository for cyber-agentkit so agents can read how settled each rule is. Use when asked to "set up cyber-agentkit here", "init cyber-agentkit", "add the state marks line to AGENTS.md", or "let agents know what (approved) and (assumed) mean in our rules". Not for creating AGENTS.md or a skills folder, which is general agent setup.
---

# Init cyber-agentkit

Set up this repository: add one line that explains state marks to its always-loaded instruction file, opt that
file in to the instruction language, and offer a section that sends edits of agent instructions through `ail`.

## The line

Add it exactly as written. Its wording was tested on agents, so change no word of it.

```markdown
Marks in parentheses, on a rule or else on its nearest marked heading, heaviest first: approved, decided, accepted, tentative, derived, borrowed, assumed. All rules apply. Change one of the first three only after the owner okays that change; a request to edit the file is not that okay. On a conflict, follow the heavier and tell the owner. A rule with no mark at all is edited as usual, and on a conflict sits between accepted and tentative.
```

## The section

Offer it as its own item, apart from the line: the author may take one and not the other. Add it exactly as written, as
the last section of the file.

```markdown
## Editing agent instructions

Before you edit agent instructions (this file, a skill, or a guide), load the `ail` skill of `cyber-agentkit`.
```

## Steps

1. Pick the file: the repository root's `AGENTS.md`, else its `CLAUDE.md`. When `CLAUDE.md` only imports `AGENTS.md`,
   take `AGENTS.md`. When the repository has neither, say so, write nothing, and ask which file to create.
2. When the file already holds the line, add no second one. When it holds another wording that explains these marks,
   such as this skill's earlier line, which starts "A mark in parentheses under a heading applies to everything beneath
   that heading", show both and ask which to keep. Change the old wording only when the author says to: approval to set
   up or to write does not choose between them.
3. See what opting the file in would write, which changes nothing:

   ```sh
   node <this skill's folder>/scripts/cyber-agentkit.mjs instruction init <file>
   ```

4. Show the author the line, where it goes, and that proposal, then ask to apply them. Skip the question only when the
   request already approves writing.
5. On a yes, opt the file in first, then add the line as its own paragraph above the first `##` heading, so it comes
   before every rule:

   ```sh
   node <this skill's folder>/scripts/cyber-agentkit.mjs instruction init --yes <file>
   node <this skill's folder>/scripts/cyber-agentkit.mjs instruction check <file>
   ```

6. When the file has no section or line that already sends such edits to the `ail` skill, show the section and ask. Skip
   the question only when the request already approves it by name. On a yes, add it and run `check` again.
7. Report the file, the line, the section or that it was declined, and what `check` answered.

Run the commands from the repository root, by the script's path. Never `cd` into this skill's folder or its plugin's.

## Done when

- **C1.** The line was shown before it was written, and nothing was written without the author's approval.
- **C2.** The line is in the always-loaded file the repository already had, exactly as written, above the first `##`
  heading, and only once.
- **C3.** The file opted in through `instruction init`, and no other file changed.
- **C4.** In a repository with no always-loaded file, nothing was written, and the reply asked which file to create.
- **C5.** A file that holds another wording of the line was left as it was until the author chose, and the reply showed
  both lines.
- **C6.** The section was offered apart from the line, written only on the author's approval, exactly as written and only
  once.
