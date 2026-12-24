# init-cyber-agentkit

> Set up a repository for cyber-agentkit so agents can read how settled each rule is. Use when asked to "set up cyber-agentkit here", "init cyber-agentkit", "add the state marks line to AGENTS.md", or "let agents know what (approved) and (assumed) mean in our rules".

The `init-cyber-agentkit` skill of the `cyber-agentkit` plugin.

## What it does

Sets up a repository for cyber-agentkit: it adds the one line that tells agents what state marks such as `(approved)`
mean, to the always-loaded instruction file the repository already has, and opts that file in with `instruction init`.
The author sees the line before it is written. It does not set up an agent configuration or move instructions between
files. Installed as a Claude Code plugin, it is `/cyber-agentkit:init-cyber-agentkit` (pnpm install: `pnpm-cyber-agentkit-init-cyber-agentkit`) (pnpm install:
`pnpm-cyber-agentkit-init-cyber-agentkit`).

## When it triggers

The harness loads the skill when a request matches its description:

> Set up a repository for cyber-agentkit so agents can read how settled each rule is. Use when asked to "set up cyber-agentkit here", "init cyber-agentkit", "add the state marks line to AGENTS.md", or "let agents know what (approved) and (assumed) mean in our rules".

## Customization

This skill loads no reference, so it has no customization points.

## Evals

This skill has no saved eval result yet. [`skill test`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/skill/) saves one when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/init-cyber-agentkit`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/init-cyber-agentkit)