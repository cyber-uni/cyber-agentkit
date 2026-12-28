<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/assets/logo-dark.svg">
    <img src="apps/web/src/assets/logo-light.svg" alt="cyber-agentkit logo" width="96" height="96">
  </picture>
</p>

# cyber-agentkit

[![npm](https://img.shields.io/npm/v/cyber-agentkit.svg)](https://www.npmjs.com/package/cyber-agentkit)
[![release](https://github.com/cyber-uni/cyber-agentkit/actions/workflows/release.yml/badge.svg)](https://github.com/cyber-uni/cyber-agentkit/actions/workflows/release.yml)
![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

**Engineer your agent instructions like software**

Your AGENTS.md and skills steer every agent you run, yet nothing tells you when they break. AIL gives them structure, so tools can catch broken references, trace what depends on a rule, and refactor safely. Then run real agents to see which wording works better.

Installs in Claude Code, Codex, Cursor, and GitHub Copilot CLI.

`cyber-agentkit` is an agent-harness-agnostic toolkit, for people who write instructions for AI
coding agents and developers who build agent tools.

**Status: released.** `cyber-agentkit` is published on npm and follows semantic versioning: a
breaking change to the library's API ships in a new major version. The agent instruction language
and the `instruction` commands are experimental, and may change in a minor release.

## Install

It ships as a library, as the `cyber-agentkit` command, and as an agent plugin of the same name for
Claude Code, Cursor, Codex, and GitHub Copilot CLI. Add the marketplace, then install the plugin
with your harness's command:

```sh
# Claude Code
claude plugin marketplace add cyber-uni/marketplace
claude plugin install cyber-agentkit@cyber-uni

# Codex
codex plugin marketplace add cyber-uni/marketplace
codex plugin add cyber-agentkit@cyber-uni

# Copilot CLI
copilot plugin marketplace add cyber-uni/marketplace
copilot plugin install cyber-agentkit@cyber-uni
```

[Install](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/install/) covers Cursor, Copilot in VS Code, and the
library and command from npm.

## Your agent instructions, checked like code

"Follow the commit rules above" works until someone renames that heading. Nothing reports the
break, and the agent has to guess. AIL, the
[agent instruction language](https://cyber-uni.github.io/cyber-agentkit/instruction-language/),
lets the text name the section instead:

```md
<!-- ail 0.1 -->

# AGENTS.md

## Commit discipline

Commit each unit of work.

## Releases

Follow [#commit-discipline] before you tag a release.
```

- Catch broken references in CI with `instruction check`.
- Rename, move, split, or merge a section, and its references are updated with it.
- See what relies on a rule before you change it.
- Rerun only the skill tests an edit affects.
- It is still plain Markdown, and a file that does not opt in is not affected.

AIL is experimental:
[its syntax and commands may change](https://cyber-uni.github.io/cyber-agentkit/instruction-language/).

## What you can do

| You want to | What cyber-agentkit does | Start here |
| --- | --- | --- |
| Write and test skills | The `skill` skill creates a skill, checks its files without starting a model, tests it by running its eval cases, and vets a third-party skill before you install it | [`skill` skill](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/skill/), [skill testing](https://cyber-uni.github.io/cyber-agentkit/skill-testing/) |
| Improve `AGENTS.md` | Compares two wordings of a section by running both on the same cases, on Claude Code or Codex, and reports how often each meets your criteria | [`instruction` skill](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/instruction/) |
| Customize skills without forking | Change how a skill works without forking it. Extend its guides, override only the parts you want to change, and keep getting the author's updates. Your agent reads one merged guide, without the text you replaced | [Customization](https://cyber-uni.github.io/cyber-agentkit/reference-system/), [public registry](https://cyber-uni.github.io/cyber-agentkit/registry/) |
| Build a tool on the library | Detects the running harness, queries what it holds, checks a plugin's dependencies, loads guides that users and repositories can customize, and leases git worktrees to concurrent sessions. It depends on no other agent tool | [Library API](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/library/) |

The plugin also ships `prose-update`, which updates prose a tool wrote without losing the owner's
edits.

## Why a shared library

Every tool that works across AI coding agents, such as a plugin installer, a doctor script, or a
config migrator, ends up solving the same basics for each harness on its own: which harness is
running, where it keeps its plugins and policy, what a plugin needs, where an override lives. Each
solves them with its own guesses about env vars, file paths, and process trees, and each guess
decays differently as vendors change their tooling.

`cyber-agentkit` does each of these once, so
[`universal-plugin`](https://github.com/cyberuni/universal-plugin),
[`buddy-agent-harness`](https://github.com/repobuddy/buddy-agent-harness), `repobuddy`, and
`cyberlegion/cyber-mux` can share one implementation.

```ts
import { detectHarness, skillsDirectories } from 'cyber-agentkit'

const { harness } = detectHarness() // 'claude-code', 'codex', …, or 'unknown'
if (harness !== 'unknown') skillsDirectories(harness)
```

Harness detection covers Claude Code, Cursor, Codex, GitHub Copilot CLI, OpenCode, Kilo Code, Gemini
CLI, Qwen Code, GitHub Copilot in VS Code, Cline, Crush, OpenHands, the Auggie CLI, and Grok Build. It reports
`unknown` rather than guess when no harness matches or when more than one does.

The [documentation site](https://cyber-uni.github.io/cyber-agentkit/) also documents every
[command](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/) and
[skill](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/), and
[harness detection](https://cyber-uni.github.io/cyber-agentkit/concepts/harness-detection/) gives the signal behind each harness.
The [package readme](packages/cyber-agentkit/readme.md) documents most library functions.

## Research first

Every harness fact the library encodes rests on a vendor source, recorded with its URL and a
confidence rating. Results carry the IDs of the claims behind them. The library does not detect a
harness it has not verified: Goose, Antigravity, Rovo Dev, Kiro, Amp, Factory Droid, Devin Desktop,
and Warp are left out because none has a verified signal.

## Layout

| Path | Contents |
| --- | --- |
| `packages/cyber-agentkit` | The published library |
| [`packages/ail-language-server`](packages/ail-language-server/README.md) | A language server for the agent instruction language, with [setup steps per editor](packages/ail-language-server/README.md#editors) |
| [`packages/vscode-ail`](packages/vscode-ail/README.md) | The VS Code extension for the agent instruction language: colors, and check errors as you type |
| `.research/` | Vendor findings, each claim recorded with a source URL |
| `apps/web` | The documentation site |

## Related

[`universal-plugin`](https://github.com/cyberuni/universal-plugin) builds cross-runtime AI agent
plugins from one canonical manifest; it consumes this library rather than duplicating its own
harness detection. [`buddy-agent-harness`](https://github.com/repobuddy/buddy-agent-harness) sets up
a repository's own agent configuration on the consuming side.

## License

MIT
