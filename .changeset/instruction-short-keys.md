---
"cyber-agentkit": minor
---

Let an instruction file give a file, a URL, or a reference a short key, and use the key wherever a dependency or a mention names it. Declare it with `ail.imports.<key>` in front matter, or `imports.<key>` in the comment that opts the file in, and write `depends: ctl#setup` or `[ctl#R4]`. `ail.implements.<key>` also says the file fulfils what the target asks for. `instruction` commands, `skill check`, and `skill test` follow the keys, and adding one re-runs no eval case.

A key for a URL takes the name of a part of the page, as in `spec#Key_Terms`, also when the URL has a `#` part of its own. In a dependency any other text after the `#`, such as an issue number, fails the check. In square brackets it stays ordinary text, so `[tools#123]` can still name an issue.

Front matter that writes one declaration twice cannot be read. The library functions that find, trace, or change an id answer `repeated-declaration` for such a file, with its path and line, and refuse a trace or a change when another file you name is one. `judgeSections` and `planEnhance` give it that status too, and `applyEnhancement` and `adoptSections` refuse it with that code.

`instruction check` now warns of another tool's key in the comment that opts a file in, and `instruction format` keeps that tool's own comment apart from it.
