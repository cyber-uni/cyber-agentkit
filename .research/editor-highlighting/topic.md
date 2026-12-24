# Highlighting AIL in the most editors (December 2026)

## Question

Which smallest set of pieces highlights the agent instruction language in the most editors, and in what order should
they be built? Tracked in issue #842. VS Code is being built in issue #839.

## Scope

In scope: VS Code and its forks, JetBrains IDEs, Visual Studio, Sublime Text, Zed, Neovim, Vim, Helix, Emacs, and code
shown on GitHub. For each: what it loads, whether that adds to its Markdown highlighting, how a user installs it, and
how it is published.

Out of scope: building any of it, and changing the language or its parser.

## What has to be colored

The syntax is defined in `docs/agent-instruction-language.md`: `ail` comments with their keys and targets, bold ids,
states such as `(approved)`, mentions such as `[#R4]`, and the `ail` keys in front matter. All of it sits inside
Markdown, so a route that replaces the editor's Markdown highlighting is a weak fit.

## Method

Three parallel research passes over vendor documentation and source, by editor group, followed by spot checks of the
claims the order depends on and one throwaway run of a language server in Neovim. Claims are in `evidence.md`: E-A for
VS Code, Visual Studio, Sublime Text, and GitHub; E-B for JetBrains; E-C for Zed, Neovim, Vim, Helix, and Emacs; E-D
for the checks made for this topic.

## Findings by route

**TextMate injection grammar.** VS Code documents injection into another language's grammar, so AIL adds to Markdown
there. JetBrains reads the bundle but neither `injectTo` nor `injectionSelector`, and its Markdown plugin keeps `.md`.
Sublime Text documents no injection. Zed, Neovim, Vim, Helix, and Emacs load no TextMate grammar as far as their
documentation shows.

**Language server with semantic tokens.** Supported and additive in most editors, with three limits. Some have it off
until the user turns it on (Zed, Sublime Text, Vim plugins). Several take tokens from only one server per document
(VS Code, Sublime Text, Vim plugins, eglot, lsp-mode), so another Markdown server that offers tokens competes with ours.
marksman, a common one, advertises them (E-C19). Helix has no semantic tokens at all.

**tree-sitter.** A query-only addition on the existing Markdown nodes can color ids, mentions, and comments in Neovim
and, with copied query files, in Helix. It cannot color a state, which has no parse node. A full grammar could, at the
cost of a second copy of the syntax, and Zed could still not add it to Markdown.

**Editor-specific formats.** A Vim syntax file in `after/` matched every form when run, and needs no server. A C#
classification tagger is the documented additive route in Visual Studio. A Sublime Text Python plugin can mark
regions, which is not the same as syntax color.

**GitHub.** Third parties change highlighting only through Linguist. An overlay has no file extension of its own, so it
does not meet Linguist's usage requirement.

## Result

See `conclusion.md`.
