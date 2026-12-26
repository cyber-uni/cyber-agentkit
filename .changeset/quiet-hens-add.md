---
"cyber-agentkit": minor
---

Asking `skill test` or `instruction compare` for more runs of an unchanged case now keeps the saved runs and makes only the missing ones, so going from 3 runs to 5 costs 2 new runs per case, with each arm or wording, and the verdict counts all 5. When the skill or wording, case, checks, harness, model, or judge changed, every run is new. `--estimate` and `--plan` count and price only the new runs, and the report says how many were reused, from which result. Under `skill test --runs`, a skill that keeps the default pass mark now passes on more than half of the runs, such as 3 of 5 rather than 4 of 5; a stricter mark of its own keeps its share.
