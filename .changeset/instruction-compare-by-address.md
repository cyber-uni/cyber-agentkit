---
"cyber-agentkit": minor
---

Name a wording for `cyber-agentkit instruction compare` by the section's id, such as `AGENTS.md#commits`, in a file that opts in to the instruction language. The comparison finds the section by its id, so it still finds it after the heading is reworded, and the default cases file and the saved results go under the id, so they stay with the section. An id path or a trailing part of one works as it does for `instruction find`, and an address that matches sections under different parents fails and lists each full id path. A name that matches no id but matches a heading still finds that heading's section, and a file that does not opt in is looked up by heading as before. A section named by heading keeps its cases and results under the heading anchor.
