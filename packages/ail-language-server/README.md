# ail-language-server

A language server for the [agent instruction language](https://cyber-uni.github.io/cyber-agentkit/instruction-language/)
(AIL). In any editor that speaks the Language Server Protocol, it gives a Markdown file that opts in:

- semantic tokens for comments, keys, targets, IDs, states, mentions, and the `ail` keys in front matter, using
  standard LSP token types only
- the problems `cyber-agentkit instruction check` reports, on the same lines, as you type
- [completion](#completion) of ids, of the file and of other files, of keys and states, and of files and folders where a
  path goes
- [go to definition](#references) of a guide named by `ref:`, and a hint on a name that stands for nothing
- [hover](#hover): what a key, a state, or the version means, with a link to its documentation
- [code lens](#code-lens): above each id, how many places in the workspace cite it
- [go to definition, find references, and rename](#definition-references-and-rename) for ids, across the workspace
- [sealing](#seal) a statement or a section, in an editor that shows the text and asks first

A file that does not opt in gets no tokens (`null`, so another server's colors still show), no problems, no
suggestions, no code lens, no hovers, no definition, references, or rename, and no seal. That
includes the check's `missed-opt-in` warning.

## Completion

| Where you type | What is suggested |
| --- | --- |
| After `[#` in the text, and after `#` in `depends` or `ail.depends` | The ids the file declares, each with its heading or first words |
| After another file's path and `#`, such as `depends: rules.md#` or `[rules.md#` | The ids that file declares, also those not saved yet when it is open |
| After `ref:`, such as `depends: ref:` or `[ref:` | The guides that can be read from here, each with its description |
| In an `ail` comment, where a key goes | The keys that have an effect there, such as `depends`, `remove`, and `over` |
| Under `metadata` in front matter | `ail.depends`, `ail.extends`, `ail.imports.`, and `ail.implements.` |
| After the bold ID of a list item or a paragraph | The states, such as `(approved)` |
| Where a path goes: `depends`, `extends`, `imports.`, `implements.`, their `ail.` forms, and a mention such as `[../` | The files and folders there |

A suggestion brings what the check would ask for next. A key comes with a value, which you can type over. A state that
needs a source comes with a `from` comment. An unquoted `ail.depends: #` is quoted, since YAML reads `#` as a comment.
Nothing is suggested in code, or in a file that does not opt in.

A path is read from the folder of the file, as the check reads it. `.git` and `node_modules` are not listed, and nor is
a name the place cannot hold, such as one with `,` or `#`. A value YAML would misread is quoted. A mention lists folders
and Markdown files, once what you typed holds a `/`. An untitled document gets no paths.

Completion was tried in VS Code. It was not tried in the other editors below. VS Code asks for suggestions in Markdown
only after `#`, `(`, a space, and similar marks. After a letter, press Ctrl+Space.

## References

A target such as `ref:commit.message` names a guide. Go to definition opens its file. When a guide is made of several
files, such as a plugin's and the project's changes to it, all are offered, the one that wins first. They are the files
that `cyber-agentkit reference load --trace` reports, in its order, without those it marks as not used or not read. From
`ref:commit.message#tone` you land on that section, in each of the files that hold it.

A name that stands for nothing gets a hint, never an error, since what a name stands for depends on the machine.
`instruction check` does not report it. This works in `depends`, `extends`, `imports.`, and `implements.`, their `ail.`
forms in front matter, and mentions.

Names are resolved from the workspace folder that holds the file. A file of a skill also gets the defaults that skill
ships, and a file of a plugin gets that plugin's own guides. The guides of installed plugins depend on the harness. When
the editor's environment names none, which is usual, each harness found on the machine is asked in turn, and the first
one that has the name answers.

Answers are kept for 30 seconds and looked up once you pause typing, so a hint may come a moment after the other
problems. A guide that changes outside the workspace is seen after that time, at your next edit.

This was tried in VS Code. It was not tried in the other editors below.

## Hover

On a key such as `from` or `seal`, on a state such as `(decided)`, or on the version, hover says what it means in a
sentence or two and links to its documentation. It works in comments and for the `ail` keys in front matter. For another
tool's key, such as `sdd.from`, it says whose key it is and that AIL does not read it. What the key means is for that tool
to say.

The problems `unrecorded-source` and `unsealed-section` carry a link of their own, and their messages say how to fix them.

This was tried in VS Code. It was not tried in the other editors below.

## Code lens

Above each id a file declares, a line tells how many places cite it, such as "3 references". A place is a mention or a
target of `depends` or `extends` that names the id, in any AIL file of the workspace, open or not. The number follows as
you type in any of them. A heading without an id of its own, which is named by its words, gets a line once it is cited.

Files that Git ignores, and `node_modules`, are not counted unless they are open. Nor is a citation through a reference,
such as `ref:commit.message#R1`. An untitled document has no lines.

Choosing the line lists the places where the editor has a command for it. An editor says so by passing
`{ "showReferences": true }` as its initialization options and providing the command `ail.showReferences`, which takes a
URI, a position, and a list of locations. Without it, the line is text only. The server learns of a file changed outside
the editor only if the editor watches files for it (`workspace/didChangeWatchedFiles`).

Code lens was tried in VS Code. It was not tried in the other editors below. To turn it off in VS Code, see the
[extension](../vscode-ail/README.md#what-cites-an-id).

## Definition, references, and rename

| Request | On | What it gives |
| --- | --- | --- |
| Go to definition | A mention, or a target of `depends` or `extends` that names an id | Where the id is declared, in this file or another one. A range such as `#{R1..R3}` gives each id it takes in |
| Find references | An id, or a place that cites it | The places [code lens](#code-lens) counts |
| Rename | An id, or a place that cites it | One edit that changes the id and everything that names it |

All three read the text of an open file as the editor holds it, saved or not.

Rename follows the rules of `cyber-agentkit instruction rename`. It looks in the AIL files of the workspace, and it is all
or nothing: when the new id is taken or not valid, or one place cannot follow, such as a range that takes the id in, the
editor shows why and nothing changes. A heading without an id of its own is renamed by its words. An edit names the
version of each open file, where the editor takes that.

- The key `from` follows, as the command does it, although it is not listed as a reference.
- A tool's own key, such as `sdd.from`, does not follow. Nor does a `ref:` target such as `ref:commit.message#R1`, or an
  ordinary Markdown link to a heading. When one names the id, a message says where.
- A seal that was valid and covers a renamed id is written again, as the command does it, since the text says the same. A
  broken seal stays broken, and a rename never adds one.

In an editor that asks several servers for a rename, this one has to come first: a Markdown server that renames headings,
as VS Code's own does, changes links and not what AIL reads.

They were tried in VS Code, and not in the other editors below.

## Seal

A seal can say that the owner confirmed a text, so the server never writes one. It answers what a seal would cover and
write, by the library code behind `cyber-agentkit instruction seal`, and the editor shows that and asks.

An editor opts in by passing `{ "seal": true }` as its initialization options and providing the command `ail.seal`, which
takes a URI and a position. It then gets code actions that run the command: on the problems `unsealed-section` and
`unrecorded-source`, and on an id that is not sealed as it is. None is a fix for a whole file or a preferred one, so
"fix all" seals nothing. Without the option there are no code actions.

The command sends the request `ail/seal` with `textDocument`, `position`, and maybe `from`. The answer holds:

| Field | What it holds |
| --- | --- |
| `name`, `kind` | The statement or section at the position, the innermost one |
| `covered` | The text the seal covers, to show |
| `confirms` | Whether the seal says that the owner confirmed it, which it does on `approved`, `decided`, and `accepted` |
| `from` | What `from` holds after the write |
| `ask` | `who` or `source` when `from` is missing, or is for a text that changed since; send the request again with the answer |
| `edits`, `version` | What to write once the user says so, and the version of the document it is for |

The request `ail/optsIn` with `uri` answers whether an open document opts in. Sealing was tried in VS Code only.

## Get the server

The package is not published to npm yet, so build it from the repository:

```sh
git clone https://github.com/cyber-uni/cyber-agentkit
cd cyber-agentkit
pnpm install
pnpm build
```

The server is then started with:

```sh
node /path/to/cyber-agentkit/packages/ail-language-server/bin/ail-language-server.mjs --stdio
```

It needs Node 22.12 or later. In the steps below, replace `/path/to/cyber-agentkit` with your clone, and `node` with its
full path if your editor does not find it.

## Editors

For VS Code, install the [extension](../vscode-ail/README.md), which carries this server. The other editors are set up by
hand.

Only an editor marked **run** is supported. Each was run on Linux with a file that opts in and has one error, and with a
Markdown file that does not opt in, which got nothing from the server.

| Editor | Run | Version run | Seen |
| --- | --- | --- | --- |
| [Neovim](#neovim) | yes | 0.13.0, beside marksman 2026-12-18 | colors and errors |
| [Vim](#vim) | yes | 9.2 (patch 1584), yegappan/lsp `f3651dfd` | colors and errors |
| [Emacs](#emacs) | yes, in a terminal | 30.2, eglot 1.27 | colors and errors |
| [Emacs](#emacs) with its bundled eglot | yes, in a terminal | 30.2, eglot 1.17.30 | errors only |
| [Sublime Text](#sublime-text) | yes | build 4215, LSP 2.16.0 | colors and errors |
| [PyCharm](#jetbrains-ides) | yes | 2026.3.2 (open-source build), LSP4IJ 0.31.1 | colors and errors |

Which token types get a color of their own is up to your color scheme.

### Neovim

```lua
vim.lsp.config('ail', {
  cmd = { 'node', '/path/to/cyber-agentkit/packages/ail-language-server/bin/ail-language-server.mjs', '--stdio' },
  filetypes = { 'markdown' },
  root_markers = { '.git' },
})
vim.lsp.enable('ail')
```

No plugin is needed. Under the default color scheme, comments, the `ail` tag, keys, and paths are colored, but IDs,
states, and mentioned IDs look like plain text. To color them, link their groups, for example:

```lua
vim.api.nvim_set_hl(0, '@lsp.type.type.markdown', { link = 'Function' })
vim.api.nvim_set_hl(0, '@lsp.type.enumMember.markdown', { link = 'Special' })
```

(The two groups were checked to resolve to a color under the default scheme.) marksman also sends tokens for a mention
such as `[#R1]`, at the same priority, so a color scheme may show its color there. A [recorded
run](docs/neovim-run.md) shows both servers together.

### Vim

With [yegappan/lsp](https://github.com/yegappan/lsp) installed as `~/.vim/pack/downloads/opt/lsp`:

```vim
filetype plugin on
syntax on
packadd lsp
autocmd User LspSetup call LspOptionsSet(#{semanticHighlight: v:true})
autocmd User LspSetup call LspAddServer([#{
      \ name: 'ail',
      \ filetype: 'markdown',
      \ path: 'node',
      \ args: ['/path/to/cyber-agentkit/packages/ail-language-server/bin/ail-language-server.mjs', '--stdio']
      \ }])
```

`semanticHighlight` is off by default in this plugin, so that line is required. `:LspDiag show` lists the errors. Other
LSP clients for Vim were not run.

### Emacs

Eglot shows semantic tokens from version 1.20. The one bundled with Emacs 30.2 is older and shows errors only. To
upgrade it, and get `markdown-mode`, evaluate:

```elisp
(require 'package)
(setq package-install-upgrade-built-in t)
(package-initialize)
(package-refresh-contents)
(package-install (cadr (assq 'eglot package-archive-contents)))
(package-install 'markdown-mode)
```

Then in your init file:

```elisp
(with-eval-after-load 'eglot
  (add-to-list 'eglot-server-programs
               '(markdown-mode . ("node" "/path/to/cyber-agentkit/packages/ail-language-server/bin/ail-language-server.mjs" "--stdio"))))
(add-hook 'markdown-mode-hook #'eglot-ensure)
```

Eglot runs one server per buffer, so this entry replaces its default Markdown server, such as marksman. lsp-mode,
graphical Emacs, and Emacs 31 were not run.

### Sublime Text

1. Run **Tools > Install Package Control**, then **Package Control: Install Package** and pick **LSP**. Unpacking LSP into
   `Packages` by hand fails, since its libraries come with Package Control.
2. Put this in `Packages/User/LSP.sublime-settings`:

   ```json
   {
       "semantic_highlighting": true,
       "clients": {
           "ail": {
               "enabled": true,
               "command": ["node", "/path/to/cyber-agentkit/packages/ail-language-server/bin/ail-language-server.mjs", "--stdio"],
               "selector": "text.html.markdown"
           }
       }
   }
   ```

   The run gave the full path of `node`. Without `semantic_highlighting`, errors show and colors do not.
3. The default color scheme, Mariana, needs nothing more. A custom color scheme without a rule for semantic tokens shows
   errors only; add this to its `rules`:

   ```json
   {"scope": "meta.semantic-token", "background": "#00000001"}
   ```

### JetBrains IDEs

Only PyCharm was run. Other JetBrains IDEs that take the LSP4IJ plugin should work the same way, but were not tried.

1. Install the **LSP4IJ** plugin.
2. In **Settings > Languages & Frameworks > Language Servers**, press **+**.
3. On the **Server** tab, name it `ail` and set the command to
   `node /path/to/cyber-agentkit/packages/ail-language-server/bin/ail-language-server.mjs --stdio`.
4. On the **Mappings** tab, add the file name pattern `*.md`. It worked with the language ID left empty.

Under the default dark theme, the `ail` comment and states stand out, while IDs and mentions look close to plain text.

## What it does not do

- No quick fixes but those that seal.
- Completion suggests no asset names, and no ids of a reference (after `ref:name#`).
- A `#id` that none of a guide's files hold gets no hint. Go to definition then opens the files at the top.
- An editor other than VS Code may not list a chosen folder's entries until you ask again.
- An edge to another file is checked against the text your editor holds when that file is open, saved or not, and
  against the file on disk otherwise. So it can differ from `instruction check`, which reads saved files, until you
  save. A change made outside the editor shows at your next edit or save.
- `asset:` targets are looked for from the workspace folder that holds the file, or the file's folder when there is
  none, as `instruction check` looks from the folder it runs in. A plugin's assets are found only when the editor's
  environment names the harness, which it usually does not.
- A comment with text after its `-->` is reported but not colored.
- In VS Code, a server can add color but not remove what the
  [grammar](../ail-textmate/README.md) colors. So the VS Code extension takes only the errors from this server.
