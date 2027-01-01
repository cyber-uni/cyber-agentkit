# Router Skill

> What router skills are — one skill named after its object that sends each request to one of its commands, such as /skill and /reference.

A **router skill** is a hub for several commands on one object. It is named after that object, its commands take the specific verbs, and it sends each request to one of them. `/skill` routes to `create`, `check`, and `test`. `/reference` routes to commands such as `create`, `delete`, and `list`.

[Verbs and skill names](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/concepts/verbs/) says when to make one, and how to name its commands.

Use a router skill when several jobs share an object, and a separate skill for each would crowd the skill list and make the descriptions compete.

## Responsibilities

A router skill's job splits along the [Required / Optional / Delegated](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/agent-configuration/skills/responsibility/) axis.

**Required** — the front door to the commands:

- **Activation** — the user invokes the skill by name, such as `/skill`, or a request matches its description
- **Intake** — when the request could mean two commands, the skill asks which, against its own fixed list of commands
- **Routing** — the skill picks one command
- **Loading** — the skill loads that command's instructions, usually one file under `references/`, and follows it

**Optional** — rules that hold for every command. For example, `/skill` opens a `create`, `fix`, `update`, or `enhance` reply with the autonomy level it works at.

**Delegated** — a part of a command that a team should be able to swap. `/skill` loads its Criteria and Verification steps as [references](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/reference-system/), so a repository can change them without forking the list of commands. See the [worked example](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/agent-configuration/skills/responsibility/#worked-example-a-router-skill-delegates-a-step).

Keep in `SKILL.md` what every command needs, and put each command's steps in its own file. A run then reads only the command it uses.

## Why not use always-on configuration

Always-on [agent configuration](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/agent-configuration/overview/) is appropriate when a rule should apply to every task in a repository. A router skill is appropriate when the work is occasional: the agent sees one description until a request calls for it.

## Router Skill vs Other Concepts

A router skill is close kin to a [Command](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/agent-configuration/skills/commands/) — a user can name both — but they differ on two of the three axes that distinguish any skill (see [Skills](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/agent-configuration/skills/overview/#kinds-of-skill)):

| Concept | Selection | Effect |
|---|---|---|
| Router skill | situational or explicit — `/skill check` names it directly; a description match on "my skill doesn't trigger" catches it situationally | routing — sends the request to one of its commands |
| [Gateway skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/agent-configuration/skills/gateway-skill/) | situational or explicit | routing — sends the request to an agent |
| Command | explicit only — `/name`, never auto-matched | action — the command itself is the work |
| Skill (default) | situational | action |

A command in the sense of this table is a skill of its own with automatic invocation suppressed. A router skill's commands are different: they are parts of one skill, and the user reaches each through it, such as `/reference check`.

## Example: `/skill`

`/skill` is the router skill for work on agent skills. Its `SKILL.md` holds a table of commands, each with the situation it serves and the file that carries its steps:

| Command | Use it when | Instructions |
| --- | --- | --- |
| `help` | the author wants to know what each command does, or which one fits | `references/help.md` |
| `create [description]` | the author wants a new skill for a job they describe | `references/create.md` |
| `check [skill]` | the author wants to know whether a skill as written meets each aspect | `references/check.md` |
| `test [skill]` | the author wants a skill's evals run | `references/test.md` |

With a named command, it routes directly:

```text
/skill check release-notes
```

With no command named, it reads the intent from the request:

```text
/skill my skill doesn't trigger
```

If the request fits two commands, it asks which one.

What a router skill does with no arguments is its author's choice. Showing its help is optional. When it does, it shows the list that `help` shows, as `/skill` and `/skill help` do. See [Router skills with no arguments](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/concepts/verbs/#router-skills-with-no-arguments). The [`/skill` page](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/packages/cyber-agentkit/skills/skill/) lists every command.

## Related

- [Verbs and skill names](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/concepts/verbs/) — how a router skill and its commands are named, and what `help` and `status` mean
- [Gateway Skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/agent-configuration/skills/gateway-skill/) — the way in to an agent definition
- [Skills](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/agent-configuration/skills/overview/) — Selection, Visibility, and Effect axes
- [Responsibility](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/agent-configuration/skills/responsibility/) — Required / Optional / Delegated
- [Commands](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/agent-configuration/skills/commands/) — the explicit-only, action-effect counterpart