# vscode-ail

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
