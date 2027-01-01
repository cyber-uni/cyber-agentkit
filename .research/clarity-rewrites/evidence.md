# Evidence

Read on 2027-01-01.

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E01 | Two pull requests list clarity rewrites as before, after, and reason: 14 and 33. | https://github.com/cyber-uni/cyber-agentkit/pull/735 and https://github.com/cyber-uni/cyber-agentkit/pull/741 | High |
| E01 | Three others hold clarity fixes: a word with two antecedents, an "or" that meant "and", and a budget that did not say both limits apply. | https://github.com/cyber-uni/cyber-agentkit/pull/782, https://github.com/cyber-uni/cyber-agentkit/pull/494, https://github.com/cyber-uni/cyber-agentkit/pull/400 | High |
| E02 | Measured here. "Or" to "and": 2 of 3 runs to 3 of 3. Three runs are a quick look. | https://github.com/cyber-uni/cyber-agentkit/pull/494 | Low to medium |
| E02 | Measured here. Two rewordings of one line scored 6 of 6 and 5 of 6, against 6 of 6 for the original. | https://github.com/cyber-uni/cyber-agentkit/pull/282 | Low to medium |
| E02 | Measured here. Two instruction changes together took a case from 0 of 3 to 3 of 3. | https://github.com/cyber-uni/cyber-agentkit/pull/836 | Low to medium |
| E02 | Measured here. A longer, more explicit line: 0 of 24 runs to 24 of 24, tuned on the same cases. | https://github.com/cyber-uni/cyber-agentkit/pull/832 | Medium |
| E03 | Measured here. The 33 pairs went from 2,108 to 2,661 tokens (`o200k_base`). 27 grew and 6 shrank. | Counted from https://github.com/cyber-uni/cyber-agentkit/pull/741 | High |
| E04 | A vendor recommends exact scripts for fragile steps, and general instructions where several approaches work. | Anthropic, skill best practices https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices | High that it says so |
| E05 | The owner decided on 2026-12-17 that the rewrites are recorded and their essence extracted. Where the record lives and which tool applies the rules are open. | https://github.com/cyber-uni/cyber-agentkit/issues/745 | High |

The evidence behind the related rules W4 to W7, W12, and W14 is in [instruction-wording](../instruction-wording/evidence.md).
