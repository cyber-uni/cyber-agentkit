---
"cyber-agentkit": minor
---

`instruction compare` now runs each case 5 times per wording by default, with a criterion passing on a majority of the runs, and checks an estimate against a budget before the first run. Over the budget it starts nothing and says how to go on. The budget is $10 or 100 agent runs, with judge calls counted toward the cost, and a `## compare budget` heading of the `skill-design.autonomy` reference, or a `## test budget` you set, changes it. `--budget-cost` and `--budget-runs` change it for one comparison.
