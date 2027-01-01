# Getting started with AIL

> See AIL in your editor with the extension, then ask your agent to opt an AGENTS.md or a SKILL.md in, check it, and change it.

You read AIL in your editor, and your agent writes it. This page sets up both.

## 1. Install the editor extension

In VS Code, search for **Agent Instruction Language (AIL)** in the Extensions view and install it. It is published as
[`unional.vscode-ail`](https://marketplace.visualstudio.com/items?itemName=unional.vscode-ail) on the Marketplace and on
[Open VSX](https://open-vsx.org/extension/unional/vscode-ail).

Open a Markdown file that uses AIL, such as this `AGENTS.md`:

```markdown title="AGENTS.md"
<!-- ail 0.1 -->

# AGENTS.md

## Commit discipline

Commit each unit of work.

## Releases

Follow [#commit-discipline] before you tag a release.
```

The extension colors the `ail` comments, their keys and targets, ids such as `**R1**`, states such as `(approved)`, and
mentions such as `[#commit-discipline]`.

## 2. See the mistakes

Extension version 0.2.0 also underlines mistakes as you type, and lists them in the Problems panel. For example, change
the mention to `[#commit-rules]`: no section has that id, so the line is underlined. Change it back, and the underline
goes away. Only a file that opts in is checked, and VS Code for the web shows colors only.

Version 0.2.0 is not published yet. The Marketplace and Open VSX carry 0.1.0, which only colors. Until then, ask your agent
to check the file.

## Complete as you type

Extension version 0.4.0 suggests what to write:

- the ids of the file, each with its heading or first words, after `[#` in the text and after `#` in `depends`
- the keys that have an effect there, inside an `ail` comment or under `metadata` in front matter
- the states, such as `(approved)`, after the bold ID of a list item or a paragraph
- files and folders where a path goes, such as `depends: ../`

Type `[#` in the example above and pick `commit-discipline` from the list. VS Code asks by itself after `#`, `(`, a
space, and similar marks. After a letter, press Ctrl+Space.

From version 0.6.0, it also suggests the ids of another file, after its path and `#`, as in `depends: rules.md#`, and
shows above each id how many places cite it. Go to Definition (F12), Find All References (Shift+F12), and Rename Symbol
(F2) work on ids, across the files of the workspace. Neither version is published yet. VS Code for the web has none of
these.

For a [reference](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/instruction-language/references/#dependencies) such as `ref:commit.message`, version
0.6.0 suggests the guides you have after `ref:`, opens the guide with F12, and marks a name that stands for nothing here.

Version 0.6.0 also says what a word means: point at a key such as `from`, a state such as `(decided)`, or the version.

Using another editor? The [language server](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/ail-language-server)
gives Neovim, Vim, Emacs, Sublime Text, and PyCharm the colors and the errors. You build it from the repository.
It also answers completion requests, which were tried in VS Code only.

## 3. Ask your agent

[Install the `cyber-agentkit` plugin](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/packages/cyber-agentkit/install/) in your agent harness. Then ask in
plain words. The agent loads the [`ail` skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/packages/cyber-agentkit/skills/ail/) and
runs the commands itself.

| You want to | Ask, for example |
| --- | --- |
| Start using AIL in a file | "Opt AGENTS.md in to the instruction language." |
| Find broken references | "Check AGENTS.md for broken references." |
| Record what a section relies on | "Releases relies on Commit discipline. Record that in AGENTS.md, then check it." |
| See who relies on a section | "What depends on the Commit discipline section?" |
| Rename a section | "Rename the Commit discipline section to Commit rules." |
| Keep it that way | "Make CI fail on broken or non-canonical instruction files." |

When you ask it to opt a file in, the agent shows what it would add, such as a `depends` line for each file a section
already links to. It writes when you have asked it to. It leaves your wording inside the sections as written.

## Opt out

Delete the opening `<!-- ail 0.1 -->` comment, or the `ail` line in the front matter. The other `ail` comments then mean
nothing to any tool, and you can delete them when you like, or ask your agent to.