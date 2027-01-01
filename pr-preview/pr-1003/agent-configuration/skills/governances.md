# Governances

> What governances are — versioned, agent-readable rule sets that tell agents what to do.

**Governances** are versioned, agent-readable rule sets that encode *what* to do — imperative rules, conventions, and standards that agents load on demand to complete a workflow correctly.

They answer the question the agent has right now: "what are the rules for this?" [ADRs](https://cyberuni.github.io/cyberplace/concepts/adrs/) answer a different question: "why did we decide this?" Agents read governances. Humans read ADRs.

## Structure

A governance is a dense, self-contained document:

- **Imperative rules** — must, should, do not; no tutorials or background
- **No rationale sections** — no `## Why` or `## Background`; that belongs in ADRs
- **Self-contained** — agent completes the workflow from the governance alone
- **References at end** — only links to other governances or external docs

## Loading governances

Agents load governances via CLI, not by reading files directly:

```bash
npx cyberplace@<version> governance show skill-design
npx cyberplace@<version> governance show skill-design --format agent
```

Pinning the version ensures agents always get rules that match the installed tooling.

## Available governances

| Name | Purpose |
| ---- | ------- |
| [skill-design](https://cyberuni.github.io/cyberplace/governances/skill-design/) | Rules for authoring `SKILL.md` files |
| [skill-repo-structure](https://cyberuni.github.io/cyberplace/governances/skill-repo-structure/) | Rules for organizing a skill library repository |
| [agent-tool-output](https://cyberuni.github.io/cyberplace/governances/agent-tool-output/) | Output rules for scripts, hooks, and CLIs that agents invoke |
| [cli-resolution](https://cyberuni.github.io/cyberplace/governances/cli-resolution/) | Strategy for invoking a Node CLI that may be global, repo-local, or absent |
| [universal-plugin](https://cyberuni.github.io/cyberplace/governances/universal-plugin/) | Format spec for plugins that work across multiple agent harnesses |

## Governances as references

A `cyber-agentkit` [reference](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1003/reference-system/) is another way to ship rules an agent loads by name. A plugin ships the text, and a user or repository can layer changes over it, without editing the plugin.

## Governance vs Discipline

Both governance and discipline are verified the same way: give the agent a scenario, observe what it does, check the outcome. The distinction is not how you test compliance — it is:

| | Governance | Discipline |
|---|---|---|
| **When active** | On demand, per workflow | Always-on, any agent or sub |
| **Content shape** | Normative rules for a specific domain | Cross-cutting behavioral habits |
| **Static analysis** | Yes — a check such as `/skill check` reads an artifact against written rules | No — only verifiable by observing behavior |

**Tagline:** Governance defines what is correct. Discipline defines what is habitual.

## Related

- [ADRs](https://cyberuni.github.io/cyberplace/concepts/adrs/) — why the rules are what they are
- [Disciplines](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1003/agent-configuration/skills/disciplines/) — always-on behavioral habits
- [Governances overview](https://cyberuni.github.io/cyberplace/governances/overview/) — CLI usage and authoring rules
- [Agent Configuration](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1003/agent-configuration/overview/) — where always-on rules live