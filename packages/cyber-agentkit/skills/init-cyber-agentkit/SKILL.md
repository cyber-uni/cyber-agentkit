---
name: init-cyber-agentkit
description: Set up a repository for cyber-agentkit so agents can read how settled each rule is. Use when asked to "set up cyber-agentkit here", "init cyber-agentkit", "add the state marks line to AGENTS.md", or "let agents know what (approved) and (assumed) mean in our rules".
---

# Init cyber-agentkit

Set up this repository: add one line that explains state marks to its always-loaded instruction file, and opt that
file in to the instruction language.

## The line

Add it exactly as written. Its wording was tested on agents, so change no word of it.

```markdown
A mark in parentheses under a heading applies to everything beneath that heading, unless a rule has its own mark. Every rule applies. When two rules conflict, follow the one whose mark is heavier: approved, decided, accepted, tentative, derived, borrowed, assumed. A rule with no mark is heavier than tentative and below.
```

## Steps

1. Pick the file: the repository root's `AGENTS.md`, else its `CLAUDE.md`. When `CLAUDE.md` only imports `AGENTS.md`,
   take `AGENTS.md`. When the repository has neither, say so, write nothing, and ask which file to create.
2. When the file already holds the line, add no second one. When it holds another wording that explains these marks,
   show both and ask which to keep.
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

6. Report the file, the line, and what `check` answered.

Run the commands from the repository root, by the script's path. Never `cd` into this skill's folder or its plugin's.

## Done when

- **C1.** The line was shown before it was written, and nothing was written without the author's approval.
- **C2.** The line is in the always-loaded file the repository already had, exactly as written, above the first `##`
  heading, and only once.
- **C3.** The file opted in through `instruction init`, and no other file changed.
- **C4.** In a repository with no always-loaded file, nothing was written, and the reply asked which file to create.
