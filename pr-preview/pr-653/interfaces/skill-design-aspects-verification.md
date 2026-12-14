# skill-design.aspects.verification

> What an implementation of the Verification aspect of /skill must contain: how a skill's eval cases and rubrics are written, run, and saved.

What an implementation of the Verification aspect of /skill must contain: how a skill's eval cases and rubrics are written, run, and saved.

**Status:** stable

**Tags:** skill-design, aspect, verification, evals

## Defined by

- [cyber-agentkit](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit)

## Implementations

- [cyber-agentkit default](https://github.com/cyber-uni/cyber-agentkit/blob/main/packages/cyber-agentkit/references/skill-design.aspects.verification.md)

## Used by

- [cyber-agentkit:skill](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/skill)

## Interface document

[https://github.com/cyber-uni/cyber-agentkit/blob/main/packages/cyber-agentkit/references/skill-design.aspects.verification.interface.md](https://github.com/cyber-uni/cyber-agentkit/blob/main/packages/cyber-agentkit/references/skill-design.aspects.verification.interface.md)

The `skill` skill works through a skill's aspects in turn. This one is a `one` interface, so a team
swaps the whole aspect by shipping its own `skill-design.aspects.verification` that implements it, in a
plugin or in the repo or user tier. The default ships with cyber-agentkit.

Read it from the command line: `npx -y cyber-agentkit reference registry show skill-design.aspects.verification`. To change it, run `npx -y cyber-agentkit reference registry update skill-design.aspects.verification`; to remove it, `npx -y cyber-agentkit reference registry remove skill-design.aspects.verification`. Each opens a pull request only after you confirm.

[Edit this entry on GitHub](https://github.com/cyber-uni/cyber-agentkit/blob/main/registry/interfaces/skill-design.aspects.verification.md)