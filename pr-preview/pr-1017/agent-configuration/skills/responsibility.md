# Responsibility

> The Required / Optional / Delegated axis — what job an agent-configuration artifact must do itself, may optionally take on, or hands to a named role via dependency inversion.

**Responsibility** is a different question from [kind](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/overview/#kinds-of-skill). Kind answers *how a skill gets chosen* — Selection, Visibility, Effect. Responsibility answers *what job it is on the hook for* once chosen: what it must implement to be that kind of artifact at all, what it may optionally add on top, and what it explicitly refuses to implement itself — handing that job to whatever role fills a name.

This axis applies to any agent-configuration artifact, not just skills: a persona (subagent or skill), a governance, a discipline, a command are all answering the same three questions about themselves.

## The three relations

| Relation | Meaning | Absence means |
|---|---|---|
| **Required** | Must implement — this is what makes the artifact this kind of thing | It isn't doing its job |
| **Optional** | May implement, as an artifact-specific add-on over the default | Nothing breaks; the default behavior stands |
| **Delegated** | Explicitly not implemented here — resolved by loading a named role | The caller falls back to a bundled default, or does without |

Required and Optional both describe things the artifact does itself. Delegated describes something it deliberately does not — the distinction from Optional is not "how important is this," it's "who does the work."

## Delegation is dependency inversion, realized by name

A **Delegated** responsibility is fulfilled the way [Name-only skills](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/name-only-skill/) describe: the artifact loads something by a known name, and falls back to its own bundled default if no override exists. A [reference](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/reference-system/) works this way: the loading skill ships a default, and a user or repository copy layers over it.

This is what lets one artifact's required responsibility stay untouched while its delegated responsibility gets swapped by whoever consumes it. A delegate that is a skill usually sits apart on the [Selection / Visibility / Effect axes](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/overview/#kinds-of-skill) — by-name selection, agent-only visibility, and whatever effect the delegated job needs (often **stance**, when the thing being delegated is voice or judgment rather than a task).

## Responsibility across the existing kinds

| Artifact | Required | Optional | Delegated |
|---|---|---|---|
| [Router skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/router-skill/) | Activation, intake against a fixed list of commands, routing, loading the command's instructions | Rules that hold for every command | A step a team should be able to swap |
| [Gateway skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/gateway-skill/) | Briefing the agent, invoking it, handing back its result | — | The work itself, to the agent definition |
| [Persona](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/persona/) (subagent or skill) | Identity layer (role, expertise, voice) and capability layer (tools, constraints) | Additional constraints beyond a plugin's defaults | — (a persona is typically the delegate, not the delegator) |
| [Command](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/commands/) | Explicit-only invocation, auto-match suppressed | — | — |
| [Governance](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/governances/) | Self-contained rules for a domain | — | — |
| [Discipline](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/disciplines/) | Always-on habit, triggered by event | — | — |
| Public skill (default) | Matching a situation, performing the action | — | — |

Most rows have no Delegated column: delegation is the exception, not the default. It shows up where an artifact's job genuinely splits into "the mechanism" (required, fixed, plugin-owned) and "the manner" (an overlay the consumer should be free to swap).

## Worked example: a router skill delegates a step

The `/skill` [router skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/router-skill/) owns its list of commands: `create`, `check`, `test`, `fix`, and more. A consumer who changes that list has forked the skill, not customized it. So it is **Required**.

Opening a `create` or `fix` reply with the autonomy level holds across commands. It is **Optional**: the skill would still be a router skill without it.

How a skill's criteria get written, and how they get verified, differ between teams. `/skill` loads those steps by interface name, as the references `skill-design.aspects.criteria` and `skill-design.aspects.verification`, and ships a default for each. That is **Delegated**: a repository swaps a step without touching the commands. The [reference system](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/reference-system/interfaces/) says how an implementation is chosen.

## Related

- [Skills](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/overview/) — the Selection / Visibility / Effect axes this one complements
- [Name-only Skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/name-only-skill/) — a skill loaded by name
- [Router Skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/router-skill/) — the running example above
- [Gateway Skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/gateway-skill/) — a skill that delegates the work to an agent
- [Persona](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/agent-configuration/skills/persona/) — the usual shape of a delegated responsibility