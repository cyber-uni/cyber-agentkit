---
"cyber-agentkit": patch
---

Read worktree leases written before the rename to cyber-agentkit. `parseLeaseReason` also accepts a lock whose `library` is `@cyberuni/agent-harness`. Such a worktree now classifies as `self` and leased, so `acquire` and `pruneWorktrees` leave it to its holder, and `release()` clears it instead of returning `lost`. New leases still record `cyber-agentkit`. `LeaseReason.library` now types either tag.
