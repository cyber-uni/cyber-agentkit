# Init cyber-agentkit

Sets up a repository for cyber-agentkit: it adds the one line that tells agents what state marks such as `(approved)`
mean, to the always-loaded instruction file the repository already has, and opts that file in with `instruction init`.
The author sees the line before it is written. It does not set up an agent configuration or move instructions between
files. Installed as a Claude Code plugin, it is `/cyber-agentkit:init-cyber-agentkit` (pnpm install: `pnpm-cyber-agentkit-init-cyber-agentkit`) (pnpm install:
`pnpm-cyber-agentkit-init-cyber-agentkit`).

## Research

Skipped: the job was designed in the instruction language design, decision D14. `instruction init` opts one file in and
stays the command for that; repository setup skills such as buddy-agent-harness's create the instruction files and add
no state line.
