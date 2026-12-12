---
"cyber-agentkit": minor
---

A skill test case no longer goes stale when an annotation changes: `fails` and its reason, `notes`, `comment`, `priority`, and `edges`. Only a case's behavioral fields are hashed. A case accepts free-text `notes`, and `skill test` warns about a field no list classifies. A case that carried a `fails` mark is stale once, as its hash changes.
