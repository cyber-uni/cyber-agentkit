---
"cyber-agentkit": patch
---

`skill test --accept` of only some cases (a `--case` run, or a run stopped at the usage limit) no longer leaves the previous run's cost, run count, and duration in `expected.json`: the header sums the cost and runs of its entries and names the runs they come from in `totalsFrom`. `--estimate` prices a run with no recorded cost at the average of the runs the entries record, before falling back to the last saved result.
