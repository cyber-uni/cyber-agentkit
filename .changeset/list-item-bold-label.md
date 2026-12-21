---
"cyber-agentkit": minor
---

A list item of an opted-in instruction file declares its entry id through its bold leading label: `- **E65** (induced) text` declares `E65`. The `id` key in the item's annotation no longer gives it an id. Bare (`- E65 text`) and backticked labels declare nothing, and neither does a bold label followed by a comma or semicolon, nor bold text that is not a label such as `**Note**`. Paragraphs still take their id from the annotation.
