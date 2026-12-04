---
'cyber-agentkit': minor
---

The plugin ships the `delegation.contract` reference, the contract between a skill that delegates work and the agent it delegates to, as a contract at version 1 (`contract: { id: delegation, version: 1, parties: [Delegator, Delegatee] }`). Its `Delegator` section says how to write the brief, to quote the contract with `reference excerpt delegation.contract Delegatee`, and to reject a report `reference check-report` fails; its `Delegatee` section says how to treat the brief and what the report holds.
