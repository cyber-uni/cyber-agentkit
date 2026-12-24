# Conclusion: highlighting AIL in the most editors (December 2026)

## Last updated

2026-12-24. Versions and pinned sources are listed at the top of `evidence.md`.

## Question

Which smallest set of pieces highlights the agent instruction language (AIL) in the most editors, and in what order
should they be built? Tracked in issue #842.

## Verdict

**Two pieces hold the syntax: the TextMate injection grammar and one language server built on our parser.** Every
other piece worth building is a thin wrapper or a config snippet around one of them.

No single artifact reaches them all. The grammar works in VS Code, its forks, and
github.dev. The language server is the route into JetBrains IDEs, Zed, Neovim, Emacs, Vim, and Sublime Text. Neither
reaches GitHub.com, Helix gets no full coloring from either, and Visual Studio is unproven.

A tree-sitter grammar is not one of the two pieces. It would be a second copy of the syntax that adds little: Zed
cannot add it to its built-in Markdown, and the server already covers Neovim and Emacs (E-C13, E-C18, E-C29).

## Per editor

"Adds" means the route colors AIL on top of the editor's own Markdown highlighting. No route below was run unless the
row says "ran".

| Editor | Can load | Adds without replacing | A user installs by | Published to | Claims |
| --- | --- | --- | --- | --- | --- |
| VS Code | TextMate injection; semantic tokens; token provider API | Grammar: yes. Tokens: yes over the grammar, but only one token provider wins per document | Extensions view or a `.vsix` | VS Marketplace: publisher account, automated review | E-A1 to E-A13 |
| VS Code forks (Cursor, VSCodium, Devin Desktop, Kiro, Positron) | Same as VS Code | Same | Extensions view | Open VSX: GitHub and Eclipse accounts, publisher agreement, token. Antigravity and Trae: unverified | E-A15 to E-A24 |
| github.dev | Declarative web extensions; a server needs a web-worker build | Grammar: yes | Extensions view | As VS Code (which registry: unverified) | E-A50, E-A51 |
| JetBrains IDEs | TextMate bundles; LSP (built in, or the LSP4IJ plugin); native plugin | TextMate: **no**, it never applies to `.md`. LSP4IJ: yes, by its source. Built-in LSP: needs a plugin that asks for Markdown tokens | LSP4IJ: add a server definition, no plugin of ours. Plugin: Marketplace or zip | JetBrains Marketplace: first upload by hand, signed, each update reviewed by a person | E-B1 to E-B29 |
| Visual Studio | TextMate grammar; LSP client; C# classification tagger | Tagger: yes, by design. Grammar on `.md` and semantic tokens on Markdown: **unverified** | `.vsix` | Visual Studio Marketplace: publisher account, VSIX upload | E-A25 to E-A33 |
| Sublime Text | `.sublime-syntax`, TextMate; LSP package; Python plugin | LSP: yes, after the user turns semantic highlighting on. A syntax: no, it becomes a new syntax. No injection found | Package Control | Package Control channel: pull request, reviewed by a person | E-A34 to E-A42 |
| Zed | tree-sitter; language server from an extension | Server: yes, after the user turns semantic tokens on. tree-sitter: **no** for built-in Markdown | Extensions page | `zed-industries/extensions`: pull request, needs a small Rust/WASM shim | E-C10 to E-C17 |
| Neovim | tree-sitter queries and parsers; LSP; Vim syntax | Yes: server tokens are on by default, and queries can extend the built-in ones (ran) | A few lines of config, or a plugin manager | A git repository; no review | E-C18 to E-C23, E-D1, E-D2 |
| Vim | Vim syntax files; LSP through vim-lsp, yegappan/lsp, coc.nvim | Syntax file in `after/`: yes (ran). Tokens: yes, opt-in, one server per buffer | Plugin manager or copy a file | A git repository; no review | E-C24 to E-C28 |
| Helix | tree-sitter; LSP without semantic tokens | Server: diagnostics only. Queries: only by copying the built-in file (ran), and states cannot be colored | Copy query files and theme entries | No plugin registry; only a pull request to Helix itself | E-C2 to E-C9 |
| Emacs | eglot, lsp-mode, tree-sitter font-lock, regexp font-lock | Yes. Tokens need eglot 31.1 or lsp-mode; eglot needs a multiplexer to run beside a second Markdown server | `eglot-server-programs` entry, or a package | MELPA or ELPA for a package (process unverified) | E-C29 to E-C36 |
| GitHub.com | Linguist's own grammars | **No** third-party route | Nothing to install | Only a pull request upstream; an overlay inside `.md` does not meet the usage bar | E-A43 to E-A49 |

Outside the editors, Shiki loads the same grammar, so the documentation site can use it (#839).

## The routes compared

| Route | Reaches | Cost | Colors only opted-in files | Shows check errors |
| --- | --- | --- | --- | --- |
| TextMate injection grammar | VS Code, forks, github.dev, Shiki | Built in #839; one regex copy of the syntax | No | No |
| Language server on our parser | JetBrains, Neovim, Emacs, Vim, Sublime Text, Zed; diagnostics in VS Code and forks | One server; no second copy of the syntax | Yes | Yes |
| tree-sitter grammar | Neovim, Emacs, Helix with copied queries | A full second grammar | No | No |
| Editor-specific formats | Vim syntax file, Visual Studio tagger | One copy of the syntax each | No | No |

What the server must do, from what the research found:

1. **Answer `null`, not an empty set, for a file that does not opt in.** VS Code takes one provider's tokens per
   document, so an empty answer can hide another extension's tokens (E-A4, E-A5). The parser already returns nothing
   for such a file (E-D3).
2. **Use only standard token types.** Zed, JetBrains, and yegappan/lsp leave custom ones unstyled without extra user
   setup (E-B16, E-C15, E-C26).
3. **Locate state words itself.** The parser reports ranges for annotations, identifiers, and mentions, but not for a
   state such as `(approved)` (E-D3). Adding that range is a parser change, which #842 leaves out of scope.

In VS Code, semantic tokens can add color but cannot remove the grammar's. So "color only opted-in files" holds only
in editors that use the server without the grammar. In VS Code the server's gain is check errors.

## Recommended order

| Step | Build | Adds |
| --- | --- | --- |
| P1 | Finish the grammar and VS Code extension (#839), and publish to **both** the VS Marketplace and Open VSX | VS Code, its forks, github.dev, Shiki |
| P2 | Language server: semantic tokens and diagnostics, published to npm, with setup snippets per editor | Neovim, Emacs, JetBrains (through LSP4IJ), Vim, Sublime Text, with no editor plugin to publish. Check errors in all of them |
| P3 | Thin clients: a Zed extension, and a client in the VS Code extension | Zed; check errors in VS Code and forks |
| P4 | Only on demand: a Vim syntax file (Vim without a server), a JetBrains plugin (no manual setup), Helix query snippets, a Visual Studio spike before any promise | The remaining gaps |

The grammar and the server are two copies of the syntax. Keep them in step with shared sample files that both are
tested against.

Before P2 is announced for an editor, run it there. Only Neovim has been run with a language server (E-D1, E-D2), and
that was a throwaway server with a second stand-in server, not marksman.

## What no route covers

- GitHub.com, in files, diffs, or rendered views. Rendered Markdown also hides the `ail` comments (E-A48).
- State coloring in Helix, short of a new tree-sitter grammar (E-C1, E-C2).
- Sublime Text and Zed without the user turning a setting on (E-A38, E-C10).
- Coloring only opted-in files wherever a grammar or syntax file does the coloring.

## Open questions

- **Q1.** Where does the server live? Recommended: its own package beside `ail-textmate`, depending on
  `cyber-agentkit`, so the library gains no LSP dependency. It needs the owner to register the npm name, as #839 does.
- **Q2.** Is a Vim syntax file for users without a server worth a third copy of the syntax? Recommended: not until
  someone asks.

## Hypotheses tested

| Hypothesis | Result |
| --- | --- |
| The grammar plus one language server with semantic tokens covers most editors | **Confirmed, with exceptions**: Helix has no semantic tokens, GitHub.com takes neither, Visual Studio is unproven |
| JetBrains can load the grammar as a bundle but may not support injection | **Overturned in part**: it loads the bundle, ignores injection, and never applies it to `.md` anyway |
| A tree-sitter grammar reaches Zed, Neovim, Helix, and Emacs, at the cost of a second copy | **Overturned for Zed**, which cannot add to built-in Markdown; Helix needs copied query files too; Neovim holds; Emacs is unrun |

## Not verified

Nothing was run in VS Code, JetBrains, Visual Studio, Sublime Text, Zed, Emacs, or the Vim LSP plugins. The free
editions of JetBrains IDEs other than IDEA and PyCharm, and the Android Studio release that carries LSP, are unconfirmed
(E-B9, E-B11, E-B12). The VS Marketplace terms that keep forks off it were read from a search summary (E-A14).
