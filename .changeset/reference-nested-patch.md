---
"cyber-agentkit": patch
---

A `patch` layer keeps the text of a nested section it repeats with no text of its own, at any depth, as it already did for a top section. Before, a patch of a section two levels down, such as `# Guide`, `## Area`, `### Voice`, left `## Area` with no text, and a merge marker on `### Voice` warned `marker-unmatched` though the lower layer holds it; a nested heading repeated with nothing under it came out empty. Such a section now also keeps the subsections the layer does not name, and a marker on a deeper section applies to the lower section it matches, warning only when nothing below matches it. A subsection the layer gives text of its own still replaces the lower one whole, as before.
