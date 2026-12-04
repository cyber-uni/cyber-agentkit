---
description: The contract between a lead and the worker it hands a task to.
contract:
  id: handoff
  version: 3
  parties: [Lead, Worker]
---

## Lead

Write the task, and reject a reply that does not quote the version line.

## Worker

Do only the task. Reply with the version line first, then what you did.
