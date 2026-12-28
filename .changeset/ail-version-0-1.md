---
'cyber-agentkit': minor
---

Write `0.1` as the version of the agent instruction language: `ail: "0.1"` in front matter, or `<!-- ail 0.1 -->` before
the first heading. The language is experimental, and the number now says so. While it is `0.x`, a change that breaks
existing files raises the minor number.

- `instruction init` and the `enhance` skill opt a file in with `0.1`.
- A file that says `1.0` still works. `instruction check` warns with `deprecated-version`, and the warning never fails the
  check, even with `--strict`. The next major release stops reading `1.0`.
- Earlier releases reject `0.1`, so change a file only once everything that reads it uses this release.
- The model `parseInstructionFile` returns has `versionLine`, the line that declares the version.
