---
"cyber-agentkit": patch
---

`instruction rename`, `delete`, `move`, `split`, and `merge` read their result back and write nothing when an edge or a mention would name nothing, or another section or entry than before. Such a change stops with the new `broken-edge` error, or as ambiguous.

They also work where they used to break a file: an id with a namespace, an underlined heading, a code block fenced with four backticks, a managed region at the end of the file, and a split whose section has more headings after the new part. `delete` refuses while an address goes through the id, and `rename` accepts an id another parent already uses.
