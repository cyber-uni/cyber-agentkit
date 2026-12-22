---
"cyber-agentkit": minor
---

An opted-in file can mention a declared id without depending on it: a `depends` target with an address in square brackets, such as `[#R4]` or `[spec.md#{R1, R3..R5}]`, in a paragraph, a list item, or a table row.

`instruction check` fails on a mention that names nothing and warns about one that Markdown reads as a link, `instruction trace` lists mentions, `instruction delete` refuses while one is left, and `rename`, `move`, `split`, and `merge` rewrite them. A mention never makes an eval result stale. The model holds them in `mentions`.
