<!-- ail 0.1 -->

# AGENTS.md — cyber-agentkit

No agent-layer dependencies. This package sits under the agent tools (`universal-plugin`,
`buddy-agent-harness`, `repobuddy`, `cyber-*`), so it must never depend on one of them or on
another agent-layer package. Ordinary npm libraries (`yaml`, `clibuilder`)
are fine, but the package declares no runtime `dependencies`: `yaml` is bundled into `dist`, the bin
bundles `clibuilder`, and it is an optional peer for `./commands` so a
consumer of `.`, `./exec`, `./worktrees`, or `./instruction-language` installs nothing extra. The root entry (`.`) keeps its published declarations free of `@types/node` and of
`clibuilder`; the clibuilder commands live behind the `./commands` subpath. `execPackage` lives behind `./exec`, with `@cyberuni/upx` bundled into it, so the root entry carries neither. The content hash lives behind `./content-hash`, which imports only Node's own modules, so a skill can bundle it. The parser lives behind `./instruction-language` so a bundler can leave out the rest of the package. Commands answer by
returning `result()` or `document()` from `clibuilder/axi`, and read the global `--format` as `this.format`;
`src/command-output` keeps only what clibuilder does not cover, and no subpath exports it.

## Screaming Architecture

Folders under `src/` are named after **domain concepts**, not technical roles. Add a new top-level
folder only when a new domain concept warrants it. Do not create generic folders like `src/utils/`
or `src/helpers/`.

## Facts about harnesses cite research

<!-- ail depends: ../../AGENTS.md#research-structure -->

Any claim in this package's source or comments about what a harness does — a manifest path, a
policy file location, a naming convention — must trace back to `.research/harness-detection` (or a
later research topic that supersedes it). Do not encode a guess as a fact. Each encoded fact names
the evidence ID it rests on (for example `research: 'E-CC-D1'`), so a reviewer can check it against
`evidence.md`. When a signal is ambiguous, report `unknown` rather than guess.
