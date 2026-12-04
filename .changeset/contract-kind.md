---
'cyber-agentkit': minor
---

A reference can be a contract: one exact text two parties share, named by its version. A `contract:` block in its frontmatter gives its id, version, and parties, and `reference check` fails a contract whose block is malformed, whose parties are missing or out of order, whose body still carries a version line, or whose customized text keeps the shipped id and version. `reference excerpt <name> <party>` prints the version line and a party's section word for word for a brief, `reference check --since <ref>` fails a contract whose text changed without a version bump, and `reference check-report <name> <file>` checks a report opens with the version line, `Model:`, and `Status:`.
