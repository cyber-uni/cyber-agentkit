---
"cyber-agentkit": patch
---

A `patch` layer that only repeats a section's heading to reach a deeper section keeps that section's own text, at any depth. Before, a patch of a section two levels down, such as `# Guide`, `## Area`, `### Voice`, left `## Area` with no text, and a merge marker on `### Voice` warned `marker-unmatched` though the lower layer holds it. Such a passed-through section now also keeps the subsections the layer does not name, and a marker on the deeper section applies to the lower section it matches, warning only when nothing below matches it. A subsection the layer gives text of its own still replaces the lower one whole, as before.
