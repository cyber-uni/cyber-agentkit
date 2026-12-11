---
"cyber-agentkit": minor
---

`reference docs <query>` prints the few documentation sections that match a question, each with its heading path and site URL, plus the installed references they name, in under 3,000 characters. It reads the hand-written pages now bundled in the package (`docs/`, copied from the site's content), so it works offline and answers for the installed version. It runs no model and writes nothing. The `reference` skill gets a Docs route, `/reference docs <query>` (#608).
