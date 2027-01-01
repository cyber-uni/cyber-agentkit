# Agent Configuration

> What agent configuration is — the collective term for all instructions an agent runtime loads to shape behavior.

**Agent configuration** is the collective term for agent instructions and settings for an agent harness. This page covers the instructions. The harness's settings, such as permissions and hooks, are described on the [cyberplace Agent Configuration page](https://cyberuni.github.io/cyberplace/agent-configuration/overview/).

## Agent instructions

**Agent instructions** are prose that an agent reads and follows.

Well written agent instructions make a huge difference. So it is important to understand how to write good agent instructions. A few qualities matter most:

| Topic | What it's about |
| ----- | ---------------- |
| **[Purpose](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1035/agent-configuration/instruction-purpose/)** | What the block is *for* — procedure, criteria, policy, reference, menu, tone, or structure. Mismatched purpose is the most common source of confused instructions. |
| **[Target](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1035/agent-configuration/instruction-target/)** | Who consumes the output — the user, a subagent, a peer agent, or an artifact. |
| **Word choice** | Precise, unambiguous terms. Hedge words ("try to", "consider", "usually") give the model room to skip the instruction; state the rule as a fact. |
| **Tone** | The manner of address — formal, casual, terse — separate from what's actually being said. Two instructions can carry identical content in different tones. |
| **Grammar** | Mood should match purpose: imperative ("Run the tests") for procedure, declarative ("The build output lives in `dist/`") for reference. |
| **Specificity** | Concrete thresholds and examples beat vague guidance — "cap lists at 5 items" over "keep it short." |
| **Structure** | Headings and formatting that signal purpose at a glance; scannable lists over dense prose paragraphs. |

Purpose has its own page because it's the axis with the most nuance and the most room for error; the rest are noted here for now.

## Ids and dependencies

A long instruction file can opt in to [AIL](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1035/instruction-language/), which names its sections and records what each one depends on. Tools can then check the file and restructure it without breaking a reference.

## Skills

A skill is the on-demand unit of agent instructions. The [Skills overview](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1035/agent-configuration/skills/overview/) lays out the kinds of skill and the axes that tell them apart.