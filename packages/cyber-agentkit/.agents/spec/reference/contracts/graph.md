# reference/contracts — decision graph

Decisions a consumer can observe; the criteria they come from are in [README.md](./README.md). The parent's
[graph](../graph.md) holds the edges every child shares.

| Edge | Decision | Outcome |
| --- | --- | --- |
| E87 | a reference whose `contract:` is a mapping, or named `<id>.contract` | checked as a contract: its block, its name, its parties in order, and no version line in its body, or it fails |
| E88 | `excerpt <name> <party>` | the version line, a blank line, then the party's section word for word; refused for a name not a contract or a party not listed |
| E89 | a contract a customization changes | its id or version differs from the shipped copy's, or it fails |
| E90 | `check --since <ref>` on a contract file | its text unchanged since the ref, or its version higher, or it fails |
| E91 | `check-report <name> <file>` | passed, with its status, or the first wrong line of the three it opens with |
