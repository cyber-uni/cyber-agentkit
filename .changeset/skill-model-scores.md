---
'cyber-agentkit': minor
---

`skill test` and `skill report` show each model's own score and case results side by side when two models ran the same case. There is no score, pass, or verdict across models.

The expected result keeps one entry per model for a case, named by the model that ran, with the other models' entries under `otherModels`. A run is compared with its own model's entries, and a baseline is reused only for the model it was recorded on. Expected results from before are read as they are.
