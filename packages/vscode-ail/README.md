# Agent Instruction Language (AIL) for VS Code

Syntax highlighting, check errors as you type, completion, navigation, and rename, for the
[Agent Instruction Language](https://cyber-uni.github.io/cyber-agentkit/instruction-language/) in Markdown files,
such as `AGENTS.md` and `SKILL.md`.

![An AIL file in VS Code, with its comments, IDs, states, and mentions colored](https://raw.githubusercontent.com/cyber-uni/cyber-agentkit/main/packages/vscode-ail/images/example.png)

## What is AIL?

AIL is a small set of additions to Markdown for the files AI agents read. It lets you name a rule, record what it depends
on, and say how settled it is. The file stays ordinary Markdown. AIL is experimental, so its syntax may change.

New to it? [Get started with AIL](https://cyber-uni.github.io/cyber-agentkit/instruction-language/start/).

## Install

Search for **Agent Instruction Language (AIL)** in the Extensions view, or run:

```sh
code --install-extension unional.vscode-ail
```

There is nothing else to install or set up, Node included. Open a Markdown file that uses AIL: your theme colors it, and
its mistakes are underlined.

It needs VS Code 1.101 or later. An older VS Code keeps version 0.1.0, which only colors.

## Install the cyber-agentkit plugin

[cyber-agentkit](https://cyber-uni.github.io/cyber-agentkit/) is the agent plugin that checks and edits AIL files.
Run **Agent Instruction Language: Install cyber-agentkit Plugin** from the Command Palette to install it for Claude
Code, Codex, Copilot CLI, or Copilot in VS Code. For each one you pick, you choose the marketplace:

- one you already added that lists `cyber-agentkit`
- `cyber-uni/marketplace`
- another one you type: `org/repo`, an HTTPS Git URL, or an SSH Git URL (`git@host:path.git`)

Nothing is added or installed until you choose. The command line harnesses run in a terminal you can see, and VS Code
asks you to confirm before it installs. That terminal cannot answer a password or host key prompt. When a command
needs one, run it in your own terminal.

The command is off in Restricted Mode. Where it cannot install, such as in VS Code for the web, it shows the
[install instructions](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/install/). Cursor always
gets the instructions.

## What it highlights

| Syntax | Example |
| --- | --- |
| Comments, with their keys and targets | `<!-- ail depends: docs/style.md -->` |
| IDs | `**R1**` |
| States | `(approved)` |
| Mentions | `[#R1]` |
| Front matter keys | `ail.depends: docs/style.md` |

## What it checks

Mention `[#R9]` in a file that declares no R9, and the line is underlined before you save. Fix it, and the error goes
away.

![A mention of a missing ID, underlined and listed in the Problems panel](https://raw.githubusercontent.com/cyber-uni/cyber-agentkit/main/packages/vscode-ail/images/check-error.png)

These are the errors and warnings that `cyber-agentkit instruction check` reports. Only a file that opts in to AIL, with
`<!-- ail 0.1 -->` or `ail: "0.1"` in its front matter, is checked. The extension reports nothing in any other file.

- **In VS Code for the web**, such as vscode.dev and github.dev, files are colored but not checked. The checker needs
  the desktop app or a remote machine.
- **In Restricted Mode**, files are colored and checked as usual. The checker reads the files that yours names, and runs
  nothing from the workspace.

A settled state with no source (`unrecorded-source`) or no seal (`unsealed-section`) links to the page that explains it.

To fix a file from the command line, use the
[`cyber-agentkit` commands](https://cyber-uni.github.io/cyber-agentkit/instruction-language/editing/).

## What it completes

Type `[#`, and pick from the ids the file declares, each with its heading or first words.

![The ids of a file suggested after [#, with the text of the highlighted rule](https://raw.githubusercontent.com/cyber-uni/cyber-agentkit/main/packages/vscode-ail/images/completion.png)

| Where you type | What is suggested |
| --- | --- |
| After `[#` in the text, and after `#` in `depends` or `ail.depends` | The ids of the file |
| After another file's path and `#`, such as `depends: rules.md#` | The ids of that file, also those you have not saved |
| After `ref:`, such as `depends: ref:` | The [guides](#guides-named-by-ref) you can name here, each with its description |
| In an `ail` comment, where a key goes | The keys that have an effect there, such as `depends` and `from` |
| Under `metadata` in front matter | The `ail` keys, such as `ail.extends` |
| After the bold ID of a list item or a paragraph | The states, such as `(approved)` |
| Where a path goes, such as in `depends` or `ail.imports.` | The files and folders there |

A suggestion brings what the check would ask for next: a key comes with a value you can type over, and a state that
needs a source comes with a `from` comment. VS Code asks by itself after `#`, `(`, a space, and similar marks. After a
letter, press Ctrl+Space.

Paths are read from the folder of your file. The list opens after `/`, and choosing a folder lists what it holds.

![Folders suggested after ../../ in an ail.imports value](https://raw.githubusercontent.com/cyber-uni/cyber-agentkit/main/packages/vscode-ail/images/completion-paths.png)

The ids of another file come after its path and `#`, in `depends` and in a mention such as `[rules.md#R4]`.

![The ids of rules.md suggested after ../rules.md# in a depends comment](https://raw.githubusercontent.com/cyber-uni/cyber-agentkit/main/packages/vscode-ail/images/completion-other-file.png)

VS Code for the web has no completion.

## What a word means

Point at a key such as `from` or `seal`, a state such as `(decided)`, or the version, and a sentence or two says what it
means, with a link to its documentation.

![The meaning of the key from, shown on hover with a link](https://raw.githubusercontent.com/cyber-uni/cyber-agentkit/main/packages/vscode-ail/images/hover.png)

For another tool's key, such as `sdd.from`, you see whose key it is, and that AIL does not read it. VS Code for the web
shows none of this.

## Guides named by `ref:`

With the cursor on `ref:commit.message`, press F12 to open the guide. When your project changes a plugin's guide, both
files are listed, your project's first. From `ref:commit.message#tone` you land on that section.

![The project's and the plugin's file for one ref: name, listed by go to definition](https://raw.githubusercontent.com/cyber-uni/cyber-agentkit/main/packages/vscode-ail/images/reference-definition.png)

A name that stands for nothing here is marked with a few dots under it. Hover it to see why. It is a hint and not an
error, since the guides of plugins depend on what is installed on your machine. The extension reads the plugins of Claude
Code, Codex, and the other harnesses it finds.

## What cites an ID

Above each ID, a line tells how many places in the workspace cite it. Choose it to list them, and go to one.

![A rules file with the number of references above each ID, and the list that one of them opens](https://raw.githubusercontent.com/cyber-uni/cyber-agentkit/main/packages/vscode-ail/images/code-lens.png)

A place is a mention, such as `[rules.md#R4]`, or a target of `depends` or `extends`. Every AIL file of the workspace
counts, open or not, except those Git ignores. A heading without an ID gets a line once something cites it.

To turn the lines off, clear **Ail > Code Lens: Enabled** in the settings, or set:

```json
"ail.codeLens.enabled": false
```

VS Code for the web does not show them.

## Go to an ID, and rename it

With the cursor on `[#R4]`, or on a target such as `depends: rules.md#R4`:

- **Go to Definition** (F12) opens the place that declares R4, in this file or another one.
- **Find All References** (Shift+F12) lists every place in the workspace that cites it. It works on the ID itself too.
- **Rename Symbol** (F2) changes the ID and everything that names it, in every AIL file of the workspace. One undo takes it
  back in all of them.

When R9 is already taken, or a place cannot follow, such as the range `#{R1..R9}`, VS Code shows why and nothing changes.
On a heading without an ID, type the new heading.

A key of another tool, such as `sdd.from`, is not changed, and nor is an ordinary link such as `[later](#later-work)`. A
message tells you where one still names the old ID. In a Markdown file that does not use AIL, renaming a heading works as
VS Code does it without this extension.

VS Code for the web has none of these.

## Seal a text

A [seal](https://cyber-uni.github.io/cyber-agentkit/instruction-language/editing/#seals-after-a-change) records the text that someone approved, so that
a later change to it shows as an error. To seal a statement or a section, do one of these:

- Right-click it, and choose **Seal Statement or Section...**. The command is in the Command Palette too.
- Put the cursor on the underlined line of an `unsealed-section` or `unrecorded-source` warning, and press Ctrl+. (Cmd+. on
  macOS).

VS Code asks who confirmed the text, when `from` does not say so yet. Then it shows the whole text that the seal covers,
and what `from` will hold. Nothing is written until you choose **Seal**. Save the file to keep the seal, or undo it.

![VS Code shows the text of R1 and who confirmed it, and asks whether to seal it](https://raw.githubusercontent.com/cyber-uni/cyber-agentkit/main/packages/vscode-ail/images/seal.png)

A seal on `approved`, `decided`, or `accepted` says that the owner confirmed the text, so choose **Seal** only when they
did. On any other statement it records the text and confirms nothing. To seal a text that changed since its last seal,
use the same command.

VS Code for the web has no sealing.

## Known limits

VS Code colors a file by matching text patterns, without parsing it. So this extension sometimes colors text that AIL
does not read. The errors come from a real parser and are not affected.

These are colored although AIL does not read them:

- IDs, states, and mentions in Markdown files that do not use AIL
- Mentions in headings
- A bold ID that starts a line in the middle of a paragraph
- Any state alone on a line
- Indented `ail` keys in front matter that are not under `metadata`

## Build from source

From the root of the repository:

```sh
pnpm install
pnpm turbo build --filter vscode-ail
code --install-extension packages/vscode-ail/dist/vscode-ail.vsix
```
