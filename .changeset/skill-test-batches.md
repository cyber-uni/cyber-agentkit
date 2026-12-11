---
"cyber-agentkit": minor
---

`skill test` recovers from a usage-limit stop and keeps a large test within its budget. `--resume` now works after the stopped test saved `evals/**/expected.json` entries of its own, which it refused with `resume-changed`. `--accept-passing` writes an entry only for each case that passed, so a failing or stopped run keeps every passing case and a plain rerun covers the rest. A test over its budget splits into batches of whole cases within `--batch-cost` and `--batch-runs` (the budget by default): it runs the first batch, saves its passing cases, and prints the line for the next, while `--batches all` runs every batch and stops cleanly at the usage limit. `--estimate` lists the batches.
