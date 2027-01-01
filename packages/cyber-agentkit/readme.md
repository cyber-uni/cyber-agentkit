# cyber-agentkit

[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/cyber-uni/cyber-agentkit/blob/main/LICENSE)

**Engineer your agent instructions like software**

AIL, the [agent instruction language](https://cyber-uni.github.io/cyber-agentkit/instruction-language/),
gives AGENTS.md and skills structure, so tools can catch broken references, trace what depends on a
rule, and refactor safely. `cyber-agentkit` is the toolkit that implements it, and works the same way
across harnesses.

For people who write agent instructions:

- **Instruction tooling.** Check, format, and restructure an instruction file that opts in to AIL, and
  compare two wordings of an AGENTS.md section by running both.
- **Skill tooling.** Create, check, and test agent skills, and vet a third-party skill.
- **Customization.** Extend and override the guides a skill loads, without forking it.
- **Prose updates.** Update prose a tool wrote without losing the owner's edits.

For developers who build agent tools:

- **Harness knowledge.** Detect which harness is running, and query what it holds: managed-policy
  locations, plugin storage, installed and enabled plugins, skill naming and directories, and how to
  run it headless.
- **Plugin dependencies.** Check which plugins another plugin needs against what the harness has,
  from the library or with `cyber-agentkit dependency doctor`.
- **Package commands.** Run a package's command from the copy any harness here has installed as a
  plugin, from the library or with `cyber-agentkit exec`.
- **Worktrees.** Lease git worktrees to concurrent agent sessions.

It depends on no other agent tool, so any of them can build on it. It ships as this library, as the
`cyber-agentkit` command, and as an agent plugin of the same name.

The [documentation site](https://cyber-uni.github.io/cyber-agentkit/) covers installing the plugin, every
[command](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/), and every
[skill](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/). This readme documents most library functions.

**Status: released.** A breaking change to the library's API ships in a new major version. The agent
instruction language and the `instruction` commands are experimental, and may change in a minor
release. Every fact this library encodes rests on a vendor source.

## Detect the harness

It detects Claude Code, Cursor, Codex, GitHub Copilot CLI, OpenCode, Kilo Code, Gemini CLI, Qwen
Code, GitHub Copilot in VS Code, Cline, Crush, OpenHands, the Auggie CLI, and Grok Build.

```ts
import { detectHarness } from 'cyber-agentkit'

const result = detectHarness()
// {
//   harness: 'claude-code',
//   candidates: ['claude-code'],
//   evidence: [
//     { harness: 'claude-code', signal: 'CLAUDECODE', research: 'E-CC-D1', description: '…' },
//     { harness: 'claude-code', signal: 'CLAUDE_CODE_CHILD_SESSION', research: 'E-CC-D3', description: '…' },
//   ],
// }
```

Detection reads environment variables that each harness sets on the processes it spawns. It
reports `unknown` instead of guessing when no harness matches, or when more than one does, as when
one harness runs inside another's shell. The matches are listed in `candidates`.
[Harness detection](https://cyber-uni.github.io/cyber-agentkit/concepts/harness-detection/) lists the signal behind each harness, the
contexts where a harness sets nothing, and the harnesses left out for want of a verified signal.

Pass `{ env }` to inspect an environment other than `process.env`.

## Managed policy

```ts
import { managedPolicyLocations } from 'cyber-agentkit'

managedPolicyLocations('claude-code', { platform: 'linux' })
// [
//   { kind: 'server', location: 'claude.ai admin console or a self-hosted Claude apps gateway', … },
//   { kind: 'file', location: '/etc/claude-code/managed-settings.json', … },
//   { kind: 'directory', location: '/etc/claude-code/managed-settings.d', … },
//   { kind: 'file', location: '/etc/claude-code/managed-mcp.json', … },
// ]
```

`kind` is `file` or `directory` for what a caller can read from disk, `macos-managed-preferences`
or `windows-registry` for MDM delivery, and `server` for policy held by the vendor or the
organization. A `server` entry means the local files are not the whole policy.

## Plugin storage

```ts
import { pluginStorage } from 'cyber-agentkit'

pluginStorage('codex')
// {
//   harness: 'codex',
//   configDir: '/home/me/.codex',
//   locations: [
//     { kind: 'plugin-cache', path: '/home/me/.codex/plugins/cache', … },
//     { kind: 'enabled-record', path: '/home/me/.codex/config.toml', … },
//   ],
// }
```

Paths are computed, not checked, so a location may not exist until the first plugin is installed.
Cursor has no `enabled-record`: no file records which of its plugins are enabled.

## Enabled plugins

```ts
import { enabledPlugins } from 'cyber-agentkit'

const result = await enabledPlugins('claude-code')
// {
//   harness: 'claude-code',
//   supported: true,
//   plugins: [{ id: 'my-plugin@my-marketplace', enabled: true, scope: 'project', source: '/repo/.claude/settings.json' }],
//   sources: [{ scope: 'managed', path: '/etc/claude-code/managed-settings.json', found: false }, …],
//   unread: ['server-managed settings (claude.ai admin console or a self-hosted Claude apps gateway)', …],
//   research: ['E-CC-P3', …],
// }
```

| Harness | Files read, highest precedence first |
| --- | --- |
| Claude Code | managed `managed-settings.json`, `.claude/settings.local.json`, `.claude/settings.json`, `<config dir>/settings.json` |
| Codex | `<config dir>/config.toml` |
| GitHub Copilot CLI | managed `managed-settings.json`, `.github/copilot/settings.local.json`, `.github/copilot/settings.json`, `<config dir>/settings.json` |
| Cursor, OpenCode, Kilo Code, Gemini CLI, Qwen Code, Copilot in VS Code, Cline, Crush, OpenHands, Auggie CLI, Grok Build | none: `supported` is `false` |

Only plugins with an explicit entry are reported. A plugin with no entry falls back to a default
this package does not know. When `unread` is not empty, MDM or server-managed policy can still
override the answer.

## Installed plugins

```ts
import { enabledPlugins, installedPlugins } from 'cyber-agentkit'

const installed = await installedPlugins('claude-code')
// {
//   harness: 'claude-code',
//   supported: true,
//   plugins: [{ id: 'my-plugin@my-marketplace', path: '/home/me/.claude/plugins/cache/my-marketplace/my-plugin/1.0.0', version: '1.0.0', scope: 'user', research: ['E-CC-P2'] }],
//   unresolved: [],
//   sources: [{ path: '/home/me/.claude/plugins/installed_plugins.json', found: true }],
//   unread: [],
//   research: ['E-CC-P2'],
// }

// The folder of each enabled plugin:
const enabled = new Set((await enabledPlugins('claude-code')).plugins.filter((p) => p.enabled).map((p) => p.id))
const folders = installed.plugins.filter((p) => enabled.has(p.id)).map((p) => p.path)
```

| Harness | Read from | Folder |
| --- | --- | --- |
| Claude Code | `<config dir>/plugins/installed_plugins.json` | `installPath`; one entry per scope a plugin is installed at |
| Codex | `<config dir>/plugins/cache/<marketplace>/<plugin>/` | `local` if present, else the highest version, as Codex picks it |
| GitHub Copilot CLI | `<config dir>/config.json` `installedPlugins` | `cache_path`; a direct install's `id` is its bare name |
| Cursor, OpenCode, Kilo Code, Gemini CLI, Qwen Code, Copilot in VS Code, Cline, Crush, OpenHands, Auggie CLI, Grok Build | none: `supported` is `false` | — |

`unresolved` lists Codex plugins whose cache mixes semver and non-semver version folders, where the
folder Codex picks depends on its sort. Copilot CLI loads plugins from a marketplace added by local
path in place, without an install record, so they appear in `unread` instead.

## Skill naming

```ts
import { skillInvocation } from 'cyber-agentkit'

skillInvocation('claude-code', { plugin: 'my-plugin', skill: 'review' })?.text // '/my-plugin:review'
skillInvocation('copilot-cli', { plugin: 'my-plugin', skill: 'review' })?.text // '/review'
skillInvocation('codex', { plugin: 'my-plugin', skill: 'review' })?.text // '$my-plugin:review'
skillInvocation('gemini-cli', { plugin: 'my-plugin', skill: 'review' }) // undefined: the model loads skills itself
```

## Plugin dependencies

Only Claude Code's manifest declares dependencies, and only Claude Code installs the missing ones.
Every other harness ignores the field, so the plugin installs and fails later with nothing to say
why. This reads what a plugin declares, checks it against what the running harness has installed and
enabled, and returns the steps that settle the rest. It installs nothing and compares no versions.

```ts
import { checkPluginDependencies, supportsPluginDependencies } from 'cyber-agentkit'

supportsPluginDependencies('claude-code') // true; false for the others

const check = await checkPluginDependencies('codex', { pluginRoot })
// {
//   harness: 'codex',
//   supported: false,
//   autoResolved: false,
//   dependencies: [{ name: 'my-dep', marketplace: 'my-marketplace', state: 'missing' }],
//   problems: [{ code: 'dependency-missing', dependency: 'my-dep@my-marketplace', message: '…' }],
//   steps: ['…'],
//   research: ['E-DEP-2', …],
// }
```

`state` is `enabled`, `installed` (no explicit setting), `disabled`, `missing`, or `unknown` (the
harness keeps no readable install record). A dependency with no marketplace resolves only in the
declaring plugin's own marketplace, as Claude Code does: `declaringMarketplace` when you pass it,
else the marketplace `pluginRoot` is installed from. It is `unknown` when neither is known.
`problems` lists each dependency that is not `enabled` or `installed`, and a manifest that cannot be
parsed, each with a stable `code`: `dependency-missing`, `dependency-disabled`, `dependency-unknown`,
or `manifest-unparsable`. Only a `missing`, `disabled`, or `unknown` dependency gets steps, and on
every harness but Claude Code the first step says nothing is installed for you.

`cyber-agentkit dependency doctor [--plugin <root>] [--harness <id>]` runs the same check from the
command line, for the harness detected running unless `--harness` names one, and the `dependency`
skill runs it as `/dependency doctor`. It exits 0 whenever it answers, with each problem as a status
in the result, and 1 with `harness-not-detected` when no single harness is detected and none is given.

`readPluginDependencies(pluginRoot)` reads the list from `extensions["io.github.cyber-uni.plugin-manager"]`
(or the older `extensions["org.cyberuni.universal-plugin"]`) in the root `plugin.json`, then from
`.claude-plugin/plugin.json`. `declaredPluginDependencies(manifest)` parses a manifest you already
hold. The how-to for a person or agent, `plugin-dependencies`, ships as a
[guide](#customization).

## Skill directories

```ts
import { skillsDirectories } from 'cyber-agentkit'

skillsDirectories('claude-code') // { project: ['.claude/skills'], user: ['.claude/skills'], research: ['E-CC-L1'] }
skillsDirectories('codex')?.project.includes('.agents/skills') // true
skillsDirectories('qwen-code') // undefined: not confirmed
```

Project directories are relative to the project root, user directories to the home directory. Only
directories read by default are listed; admin, bundled, and plugin skills are left out.

## Headless runs

How to run a harness on one prompt with no user present: the command, the model and permission
flags, the output formats and where token usage and cost appear in them, the transcript location,
and the documented exit codes. The library only describes the run; starting the process is up to
you.

```ts
import { headlessCommand, headlessInvocation } from 'cyber-agentkit'

headlessCommand('claude-code', {
  prompt: 'Fix the failing test',
  model: 'sonnet',
  permission: 'unattended',
  outputFormat: 'stream-json',
})
// { executable: 'claude', args: ['-p', '--model', 'sonnet', '--permission-mode', 'bypassPermissions',
//   '--output-format', 'stream-json', '--verbose', 'Fix the failing test'] }

const codex = headlessInvocation('codex')
// codex.outputFormats[1]: { name: 'jsonl', args: ['--json'],
//   usage: { event: 'turn.completed', tokens: 'usage', accumulate: 'sum' } } (no dollar cost)

headlessInvocation('vscode-copilot').supported // false: no headless mode
headlessCommand('opencode', { prompt: 'Fix the failing test', permission: 'unattended' })
// { executable: 'opencode', args: ['run', '--auto', 'Fix the failing test'] }
```

Claude Code, Codex, Copilot CLI, Cursor, Gemini CLI, Qwen Code, Grok Build, OpenCode, Kilo Code, Cline,
Crush, OpenHands, and the Auggie CLI are covered. `permission: 'unattended'` lets the run edit files and run
commands without asking, so use it only in a throwaway checkout. Some of these harnesses act that way with no
argument at all: Crush, OpenHands, and the Auggie CLI. Exit codes are a weak signal: Claude Code documents
zero for success, non-zero for a failure, and 143 for SIGTERM, and a run stopped by a turn or budget cap is
told apart by the `result` message's `subtype`. An OpenHands run whose model call fails still exits zero.

- `modelFlag` is absent for OpenHands, and `headlessCommand` throws when given a model for it. Set
  `LLM_MODEL` and add `--override-with-envs` yourself.
- Cline refuses a prompt with no whitespace in it.
- The Auggie CLI's output formats are those of Auggie 1.x.

For Claude Code, Codex, Copilot CLI, Gemini CLI, and Qwen Code, `isolation` also says where a run keeps its config, skills, plugins, and
login, so a run can be cut off from the user's own setup:

```ts
const { isolation } = headlessInvocation('codex') as HeadlessMode
// { configDir: { env: 'CODEX_HOME', default: '~/.codex' }, projectSkills: '.agents/skills',
//   login: { store: 'config-dir', args: ['--ignore-user-config', '--ignore-rules'],
//     passEnv: ['CODEX_API_KEY', 'CODEX_ACCESS_TOKEN'], … }, leaks: '…AGENTS.md…' }
```

With a variable of `passEnv` set, a run needs no stored login, so its config folder can be an empty one and what
`leaks` names does not reach it. With `login.store` `'env'`, which Copilot CLI, Gemini CLI, and Qwen Code have, such a
variable is the only login a run can use. Cursor has no `isolation`; `isolationGap` says what is missing.

`skill test` builds each run's environment from it.

## Customization

A guide is a named Markdown document that an agent reads on demand, such as a checklist or a set of
weights a skill applies. A plugin ships a contribution, a skill ships its default at
`<skill>/references/<name>.default.md`, and anyone can add their own without editing the plugin: a
repository in `.agents/references/<name>.md`, a person in `~/.agents/references/<name>.md`,
or, for that repository alone, in the git folder of the clone.

```ts
import { loadReference } from 'cyber-agentkit'

const resolved = await loadReference('agent-readiness-weights', {
	root: process.cwd(),
	// The plugin calling the resolver: its own `references/` is the first plugin layer.
	plugin: { name: 'my-plugin', root: pluginRoot },
	// The skill loading the name: its `references/<name>.default.md` joins as the default tier.
	defaultSkill: skillFolder,
})
if (resolved.status === 'found') console.log(resolved.content)
```

`status` is `found`, `missing`, `ambiguous` (nothing orders the plugins holding the name; pick one
of `resolved.options`, such as `my-plugin/agent-readiness-weights`, or settle it with
`reference customize --extends`), or `invalid` (not a reference name). A name not found also has a
`code`, such as `reference-missing`. `loadReference` never throws for a bad name. `warnings` holds each fault
as `{ code, message }`, and `trace` says how the document was built.

A contribution comes from one of six tiers, highest first: managed, local, repo, user, plugin, and default.
Each applies over the tiers below it as its frontmatter `merge` says: `patch` (the default),
`combine`, `replace`, or `remove`. [How extend and override work](https://cyber-uni.github.io/cyber-agentkit/reference-system/resolution/)
gives the folders of each tier, how contributions compose, project sections, and data files, which
are not Markdown. [Interfaces and implementations](https://cyber-uni.github.io/cyber-agentkit/reference-system/interfaces/) covers interface
documents and their implementations. [Contracts](https://cyber-uni.github.io/cyber-agentkit/reference-system/contracts/)
covers a contract, one exact text two parties share: `reference excerpt` quotes it for a brief, and
`reference check-report` checks a report against it.

The plugin ships `delegation.contract`, the contract between a skill that hands work to another agent and
that agent. A skill that delegates follows its `Delegator` section and puts the output of
`reference excerpt delegation.contract Delegatee` (the version line and the `Delegatee` section) into the brief,
rather than linking to it, so the delegatee reads the version the skill shipped with even where `cyber-agentkit`
is not installed.

| Function | Does |
| --- | --- |
| `loadReference(name, options)` | Resolves one name for a root, with every tier read |
| `referenceLayers(options)` | Builds the ordered layers, and finds the skills holding a default, to resolve several names against |
| `resolveReference(name, layers)` | Resolves a name against layers |
| `listReferences(layers)`, `referenceNames(layers)` | Every name the layers hold, one row each, and a row per layer holding it |
| `listReferences(layers, { pattern })` | Every reference by exact name pattern |
| `searchReferences(query, layers)` | Names matching a query by name, description, heading, or body |
| `whereReference(name, layers, options)` | The files a customization is written to, what hides each, and the heading paths below |
| `createReference(options)`, `deleteReference(options)` | Start or delete a contribution; a plugin or skill source folder is `pluginFolder` or `default`, and `plugin` stays the host plugin |
| `customizeReference(options)` | Write the picks or a generated body for a name, as `reference customize` does; runs no model |
| `ReferenceError`, `referenceCodes` | The error a library function throws when it cannot complete, carrying a stable `code`, and the table of codes |
| `repoReferencesDir()`, `userReferencesDir()`, `defaultLayer()` | Single folders and layers |
| `declaredDependencies()`, `packageDir()`, `pluginManifestName()` | A manifest's declared packages, where each is installed, and a plugin's manifest name |
| `harnessSkillFolders()`, `pluginSkillFolders()`, `skillsIn()` | The skill folders a harness reads, and the skills in them, known by their `SKILL.md` name |
| `referenceImplementations(id, layers)` | The implementations of an interface a consumer can load, and those left out with why; given a family `<prefix>.*`, every interface under the prefix |
| `isFamilyName(value)`, `parseReferenceName(value)` | Whether a name is a family `<prefix>.*`, and a name's parts |
| `checkReferences(layers, options)` | Checks interface documents and their implementations, each as `load` composes it |
| `migrateReferences(layers, options)` | The plan `reference migrate` prints for files left in a version 1 form or under a renamed name; applies it with `write: true` |
| `adviseReferences(options)`, `leadsIn(file, text)` | What the given files hard-code that could move into references, as leads with their lines; writes nothing |
| `referenceUses(layers, options)`, `loadsIn(text)` | The references the given files load, whether a bundled default ships beside each, and which tiers answer it |
| `loadAsset(name, options)` | Resolves a skill asset by its full file name, or its name without the extension, through the same tiers. A binary file answers with its path |

## Commands

The `cyber-agentkit` command runs the `reference`, `asset`, `prose-update`, `skill`, `instruction`,
`harness`, `dependency`, and `exec` commands. The [CLI reference](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/) documents each
subcommand, its options, and its output formats:

```sh
npx -y cyber-agentkit reference list
npx -y cyber-agentkit reference load <name> --trace
```

`exec` runs another package's command from a copy this machine has installed, such as one only another
harness holds as a plugin, and falls back to `npx`. See
[Package commands](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/library/#package-commands):

```sh
npx -y cyber-agentkit exec cyberlegion@^2 --help
```

A CLI built on [`clibuilder`](https://www.npmjs.com/package/clibuilder) 12 can host the `reference`
and `asset` commands under its own plugin name. Import them from the `./commands` subpath. Pass
`path`, the command line that reaches them in that CLI, so each command's help examples start with
it:

```ts
import { createReferenceCommand } from 'cyber-agentkit/commands'

app.command(createReferenceCommand({ plugin: { name: 'my-plugin', root: pluginRoot }, path: 'my-plugin reference' }))
```

`createReferenceCommands()` returns each subcommand by name, for a host that mounts them itself, and `createAssetCommand()` takes the
same `path` for the `asset` commands.

## The agent plugin

The package is also an agent plugin, `cyber-agentkit`, for Claude Code, Cursor, Codex, and GitHub
Copilot CLI. It ships the `reference`, `asset`, `skill`, `skillify`, `ail`, `enhance`,
`prose-update`, `dependency`, `dogfood`, and `init-cyber-agentkit` skills. In Claude Code:

```text
/plugin marketplace add cyber-uni/marketplace
/plugin install cyber-agentkit@cyber-uni
```

[Install](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/install/) covers the other harnesses, and the
[skills page](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/) says when to use each skill. A skill that
needs a reference names it in one line, as the `reference` skill's
[`README.md`](https://github.com/cyber-uni/cyber-agentkit/blob/main/packages/cyber-agentkit/skills/reference/README.md)
shows:

```text
Load `skill-design` with the `reference` skill of `cyber-agentkit`.
```

## Prose update

`classify({ found, offered, history })` compares prose a tool wrote earlier, which its owner may have
edited, with the wording the tool offers now. Each part, by heading path, gets one outcome:
`up-to-date`, `update` (the merged text, with the owner's sentences kept), `owners`, `conflict`, or
`undetermined`. It never calls a model. `parseHistory(text)` reads a history of retired wordings,
newest first, and `retire(history, wording, date, reason)` returns that text with the outgoing
wording added.

```ts
import { classify } from 'cyber-agentkit'

// `history` is the history text, or the retired wordings, newest first.
const result = classify({ found, offered, history })
```

## Worktrees

The `./worktrees` subpath leases git worktrees to concurrent agent sessions, so two sessions never
share a checkout. The [Library API](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/library/#worktrees)
page documents its functions and the checks that keep a worktree in use from being reused or removed.

## Why this exists

`universal-plugin`, `buddy-agent-harness`, `repobuddy`, and `cyberlegion/cyber-mux` each need to know
which agent harness they are running under, and each was re-implementing that detection separately.
This package exists so they share one implementation instead.

## License

[MIT](https://github.com/cyber-uni/cyber-agentkit/blob/main/LICENSE)
