---
"cyber-agentkit": minor
---

Rename the lowest model tier from `small` to `low`, per civitas decision 0014. `skill test --model` and `--judge`, an
eval case's `model:`, and the tier table of each headless definition (`low`, `mid`, `top`) now take `low`. `small`
still runs as `low` for one release, and `skill test` warns `deprecated-tier` wherever it is named; a headless
definition's `modelTiers` keeps a deprecated `small` key beside `low` for the same release.
