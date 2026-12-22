---
"cyber-agentkit": minor
---

`<!-- ail 2.0 -->`, or any opt-in comment with a version other than `1.0`, is now an `unknown-version` error, as it already is in front matter. The file was read as 1.0 without a word before, so `instruction check` passed and `instruction format` could rewrite it by the wrong rules.
