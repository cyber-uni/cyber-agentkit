# vscode-ail

## 0.6.0

### Minor Changes

- 04293c8: See what cites an id. Above each id of an AIL file, a line tells how many places in the workspace name it, such as "3 references", and choosing it lists them. The number follows as files change. Set `ail.codeLens.enabled` to `false` to turn the lines off.
- 61761ff: See what a word means. Point at a key such as `from`, `seal`, or `depends`, a state such as `(decided)`, or the version, and its meaning shows with a link to the documentation. The warnings about a missing source or seal link there too.
- 750f981: Move between ids, and rename them. On `[#R4]` or `depends: rules.md#R4`, Go to Definition opens the place that declares R4, and Find All References lists what cites it, in files that are not open too. Rename Symbol changes the id and everything that names it in one step that you can undo. When it cannot, such as when the new id is taken, it says why and changes nothing.
- 76b790d: Pick an id of another file. After its path and `#`, such as `depends: rules.md#` or `[rules.md#`, the ids that file declares are suggested, each with its heading or first words. Ids you have not saved yet are in the list when the file is open.
- a04df12: Follow `ref:` names. Go to definition on `ref:commit.message` opens the guide, and lists each file when your project changes a plugin's guide, your project's first. `ref:commit.message#tone` leads to that section. After `ref:`, the guides you have are suggested, each with its description. A name that stands for nothing on your machine is marked with a hint.
- 57c71db: Seal a statement or a section without leaving the editor. Right-click it and choose Seal Statement or Section, or use the quick fix on an `unsealed-section` or `unrecorded-source` warning. VS Code asks who confirmed the text when that is not recorded, shows the whole text the seal covers, and writes only when you choose Seal.

### Patch Changes

- 9a11a4e: The place of a state with qualifiers, such as `(decided, beta)`, is right. `stateRange` pointed at the start of the line instead.
- 4f5d1c4: Update cross-spawn, which starts a harness or git for the install command, to 8. On Windows it now refuses a command
  whose path holds `^` or `%`, and reports a missing program as Node does.

## 0.5.0

### Minor Changes

- 83ebaec: Colors the qualifiers written beside a state, as in `(decided, beta)`.

## 0.4.0

### Minor Changes

- 0ff88f4: Completion as you type. After `[#`, and after `#` in `depends`, pick from the ids the file declares, each with its heading or first words. Inside an `ail` comment and under `metadata` in front matter, pick a key that has an effect there. After the bold ID of a list item or a paragraph, pick a state such as `(approved)`; one that needs a source comes with its `from` comment. Where a path goes, such as `depends: ../` or `ail.imports.`, pick a file or folder. The ids of other files are not suggested yet.

## 0.3.0

### Minor Changes

- cfc0a65: Check the keys `extends`, `remove`, and `over`, which change single rules of a guide a plugin ships. They no longer show as
  unknown keys, and an `extends` that names a file twice is underlined as an error.
- d848761: AIL files now declare version `0.1`. A file that says `1.0` is an `unknown-version` error. Change `1.0` to `0.1` in your
  files when you upgrade.

## 0.2.0

### Minor Changes

- e06c772: Check errors now show as you type. Mention `[#R9]` in an AIL file that declares no R9, and the line is underlined before you save. There is nothing else to install, and a file that does not opt in to AIL gets no errors. VS Code for the web still shows only colors. The extension now needs VS Code 1.101 or later.
- e9273b6: Install the `cyber-agentkit` agent plugin from VS Code. Run **Agent Instruction Language: Install cyber-agentkit Plugin** from the Command Palette, pick Claude Code, Codex, Copilot CLI, or Copilot in VS Code, and choose a marketplace: one you already added, `cyber-uni/marketplace`, or one you type. The command is off in Restricted Mode.

### Patch Changes

- df54420: A range of ids written with a bare number as its end, such as `#{UC1..3}`, still fails the check, and the error now says a range needs the full id on both ends and gives the corrected text, `#{UC1..UC3}`.

## 0.1.0

First release: syntax highlighting for the Agent Instruction Language (AIL) in Markdown files.
