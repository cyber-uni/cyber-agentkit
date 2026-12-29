---
"cyber-agentkit": minor
---

A block now has one `ail` comment for the language's keys and every tool's keys, such as `<!-- ail seal: 0123abcd; sdd.why: cost -->`. A second comment, a tool's included, is warned of as `multiple-comments`, and `instruction format` merges it. It refuses a tool's key written in both comments. The opt-in comment still takes only the language's keys.

New functions part a tool's id from its key, so a tool never writes or parses the dot: `annotateInstructionToolKey`, `groupKeysByTool`, `readAnnotationCommentByTool`, and `writeAnnotationCommentByTool`.
