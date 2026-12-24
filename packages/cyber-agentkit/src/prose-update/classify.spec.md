---
tests:
  - classify.test.ts
metadata:
  ail.implements.prose-update: ../../.agents/spec/prose-update/README.md
---

# Classify a found text against an offered wording and a history

## Intent

Classifies each part of a found text against an offered wording and the history of retired wordings, and merges where
it can, as `prose-update` R1 says. Callers such as the judge of `instruction-enhance` use it unchanged.
