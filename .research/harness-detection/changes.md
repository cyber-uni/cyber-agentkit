# Changes

## 2026-09-26 — created

Opened for [cyberuni/agent-harness#1](https://github.com/cyberuni/agent-harness/issues/1), covering
R1–R5 for Claude Code, Cursor, Codex, and GitHub Copilot CLI.

Corrections made before the topic was first committed, after checking the first pass against
vendor sources:

- Copilot CLI managed policy. The first pass said no local file exists. GitHub documents
  `managed-settings.json` paths for Linux, macOS, and Windows, plus MDM and server-managed delivery.
  E-COPILOT-M1 to M4 were rewritten.
- Copilot CLI detection variables. `COPILOT_CLI=1`, `COPILOT_AGENT_SESSION_ID`, and
  `COPILOT_PLUGIN_ROOT` were raised from observed-but-undocumented to High on the strength of the
  vendor changelog.
- Cursor detection. `CURSOR_AGENT` was raised to High on the strength of Cursor's terminal page.
- Codex detection. `CODEX_COMPANION_*` were reattributed to the parent Claude Code session.
  `CODEX_CI=1` was confirmed in source.
- Removed account-identifying values (a team id and team name) from E-CUR-M2.

## 2026-09-26 — Copilot CLI slash form sourced

Added E-COPILOT-S6, GitHub's own statement that a skill is invoked by its name after a forward
slash, so the `/<skill>` form in R4 no longer rests on the `skill list` output alone.

## 2026-09-26 — Cursor IDE agent

Read the Cursor IDE's shipped code (3.18.9) to settle whether its agent sets `CURSOR_AGENT=1`. It
does, on agent terminals and agent shell commands (E-CUR-D11). The IDE's MCP servers do not get it,
and only the CLI exports `CURSOR_INVOKED_AS` (E-CUR-D12). Detection needs no change: both report
`cursor`. The open question is narrowed to confirming this in a live IDE session.

## 2026-09-26 — wave 1 of #6

Added OpenCode, Kilo Code, Gemini CLI, Qwen Code, GitHub Copilot in VS Code, and Cline to R1–R5
(E-OC, E-KILO, E-GEM, E-QWEN, E-VSC, E-CLINE), and checked the survey's reported retirements
(E-RET). Every wave-1 harness has a verified detection signal. Corrections to the #6 leads:

- Qwen Code does not set `GEMINI_CLI`, and its `QWEN_CODE` value is `1`, not empty.
- Kilo Code's own marker is `KILO=1`; `KILO_PID` replaces `OPENCODE_PID` rather than joining it.
- The VS Code release note's `VSCODE_AGENT` does not exist; the variable is `COPILOT_AGENT`.
- Aider is stalled, not discontinued.

Corrected before commit: the first pass missed the `GEMINI_CLI_HOME` and `QWEN_HOME` overrides and
the XDG config path of OpenCode and Kilo Code (E-GEM-P2, E-QWEN-P4, E-OC-P4, E-KILO-P4).

## 2026-09-27 — wave 2 of #6

Added Crush, Goose, OpenHands, the Auggie CLI, Antigravity, and Rovo Dev to the evidence (E-CRUSH,
E-GOOSE, E-OH, E-AUG, E-AGY, E-ROVO), and re-checked detection for Kiro, Amp, Factory Droid, Devin
Desktop, and Warp (E-KIRO, E-AMP, E-DROID, E-DEVIN, E-WARP). Crush, OpenHands, and the Auggie CLI
(hooks only) have verified signals. The other eight are recorded under "Wave 2: no verified signal"
in the conclusion. Corrections to the #6 leads:

- Goose's documented `GOOSE_TERMINAL=1` is set only on recipe check commands, not on the shell tool.
- OpenHands has no `OPENHANDS=1`; it marks shell commands with `AI_AGENT=openhands`.
- Crush sets `CRUSH=1` beside the shared `AGENT` and `AI_AGENT`.
- Goose moved to `aaif-goose/goose`; OpenHands' runtime moved to `OpenHands/software-agent-sdk`.

Corrected before commit: the hook-executor line anchor in E-OH-D4, and Factory Droid's npm package,
which is `droid`, not `factory-cli`.

## 2026-09-28 — skill directories (R6)

Added where each harness reads skills (E-CC-L1, E-CUR-L1, E-CODEX-L1, E-GEM-L1, E-KILO-L1), for
repobuddy/buddy-agent-harness#161, which moves its skills-path facts and its drift checks here.
E-GEM-L1 supersedes E-GEM-S1 on the directories: Gemini CLI also reads the `.agents/skills` alias
at both scopes, and the alias wins a name clash. E-KILO-L1 carries over buddy-agent-harness's
E-KILO-01: the documented `.agents/skills` is disputed, so Kilo Code's directories stay unconfirmed.
Re-checked Cline's docs: they still name no `.agents/skills` path, although `vercel-labs/skills`
lists Cline as universal.

## 2026-09-28 — installed plugin folders (R7)

Added R7 for [#38](https://github.com/cyberuni/agent-harness/issues/38). Read Codex's active-version
rule from source at rust-v0.153.4 (E-CODEX-P8). Installed a marketplace plugin, a direct plugin, and
a local-marketplace plugin into scratch `COPILOT_HOME` folders with Copilot CLI 1.0.88 and recorded
the `config.json` install record (E-COPILOT-P10–P12). E-COPILOT-P13 qualifies E-COPILOT-P2: the XDG
split read from the bundle did not move a plugin install out of `~/.copilot`.

## 2026-09-28 — R8 instruction files and the vendor-docs drift watch

For [#36](https://github.com/cyberuni/agent-harness/issues/36). Added R8, the instruction files each
harness reads, one row per harness from its vendor docs (E-CC-I1, E-CUR-I1, E-CODEX-I1,
E-COPILOT-I1, E-VSC-I1, E-OC-I1, E-KILO-I1, E-GEM-I1, E-QWEN-I1, E-CLINE-I1, E-CRUSH-I1, E-OH-I1,
E-AUG-I1). Kilo Code's and VS Code's pages were fetched from the docs source in the vendor's own
repository, since their sites serve no markdown.

E-OC-S1 now also cites the published opencode.ai skills page, which names the same directories as
the pinned source it was read from.

Re-checked Gemini CLI's skills page against the open registry finding: it names the `.agents/skills`
alias for both tiers, so E-GEM-L1 stands and the finding is closed.

The new drift watch surfaced two skills-axis disagreements, recorded under "Drift watch" in the
conclusion and left open for research: the Auggie CLI and Kilo Code skills pages now name more
directories than E-AUG-S1 and E-KILO-L1 record.

## 2026-09-28 — live captures for #33

Captured the OpenHands CLI 1.16.0 live (E-OH-D9–D11). A local mock LLM drove one terminal command
and one hook, so no model account was needed. This corrects E-OH-D7:

- The CLI's terminal commands carry no `AI_AGENT`. The CLI pins SDK 1.21.0, and the SDK started
  setting `AI_AGENT=openhands` in 1.40.1.
- The CLI's hook commands carry `OPENHANDS_EVENT_TYPE` and `OPENHANDS_PROJECT_DIR`, so the hook rule
  still detects them.

The detection rules are unchanged. What changed is which OpenHands builds the `AI_AGENT` rule
reaches.

## 2026-09-28 — live capture attempt for #33

Tried to capture live environments for the nine harnesses in "Wave 2: no verified signal". None
could be run from this research's WSL machine: no CLI was installed, and Antigravity IDE and Warp
were installed only as Windows GUI apps, which an agent cannot drive. This attempt added no evidence
rows and changed no detection rule. Added a capture protocol to [topic.md](./topic.md) so a person at
each harness can record a comparable capture. Its OpenHands row points at the CLI capture above.

## 2026-10-04 — R9 headless invocation

For [cyberuni/cyber-sdd#69](https://github.com/cyberuni/cyber-sdd/issues/69), which moves a
headless agent runner into ACED. Added R9 and the `H` evidence rows: Claude Code 2.1.289 and Codex
0.159.3 from vendor docs, local `--help`, and Codex source; Copilot CLI 1.0.90 and cursor-agent
2026.09.28 from docs and local help; Gemini CLI and Qwen Code from their docs in the vendor repos.
Confirmed by direct experiment that Claude Code rejects `--output-format stream-json` without
`--verbose` (E-CC-H4), and read Codex's session path from source at 4ad985e (E-CODEX-H4). OpenCode,
Kilo Code, Cline, Crush, OpenHands, and the Auggie CLI have one-shot modes but stay `unknown` until
their pages are read directly.

## 2026-10-04 — skills drift from #43

For [#43](https://github.com/cyberuni/agent-harness/issues/43), the drift check's report. Checked
each finding against the vendor:

- Auggie CLI. Its skills page now lists `.augment/skills`, `.claude/skills`, and `.agents/skills`,
  project and user, in that precedence (E-AUG-S4). `skillsDirectories('augment')` now returns all
  three.
- Kilo Code. The page and the source at main agree on `.kilo/skills`, `.agents/skills`, and
  `.claude/skills` at both scopes, and the tracker bug about global `.agents` skills was fixed
  (E-KILO-L2, superseding the contested E-KILO-L1). `skillsDirectories('kilo')` no longer returns
  `undefined`. `.github/skills` and `.well-known/skills` on the page are config examples, not
  defaults.
- Cline. The registry's `.agents/skills` is right: both Cline clients read it at both scopes,
  though the docs still do not name it (E-CLINE-S3). `skillsDirectories('cline')` now includes it,
  and the drift baseline gained `sourceBacked` so a source-only directory is not reported as
  undocumented.

Seen on the way, not yet researched: Kilo's skills page now says every skill is a slash command,
against E-KILO-S2.

## 2026-10-04 — Kilo skills are slash commands

For [#56](https://github.com/cyberuni/agent-harness/issues/56). Checked the lead from #43 against
Kilo's skills page and the source at main (76bcfd4). Both products register every loaded skill as a
slash command under its bare name; on a clash with a custom command or MCP prompt the skill becomes
`/<skill>:skill` (E-KILO-S3). That supersedes E-KILO-S2. Prose invocation still works.
`skillInvocation('kilo')` now returns `/<skill>`, not namespaced.

## 2026-10-20 — skill-resolution cross-references

`.research/skill-resolution` (#114) settled two open questions here: Cursor keeps per-plugin enabled state on its
server, and two Codex plugins' same-named skills are told apart by a `<plugin>:` prefix. It also found R4 and R6 rows
that need correcting (Codex and Copilot CLI plugin skill namespacing, Cursor's `.grok/skills`, Copilot CLI's
conditional `~/.agents/skills`). A note under R4 points to them; the tables and `skillsDirectories()` are not changed
here, since that is library work.

## 2026-10-20 — skill-resolution corrections folded into R4 and R6

The R4 rows for Codex and Copilot CLI, and the R6 rows for Cursor and Copilot CLI, now carry the corrections
`skill-resolution` recorded: Codex plugin skills are `<plugin>:<skill>` (E-SR-CODEX-5); Copilot CLI namespaces a
plugin skill only when two enabled plugins share its name (E-SR-COPILOT-8); Cursor also reads `.grok/skills`, in the
order E-SR-CUR-10 gives; Copilot CLI reads its user skill folders only while `COPILOT_HOME` is the default
(E-SR-COPILOT-9). `skillsDirectories()` follows (#113). `skillInvocation('codex')` still returns the bare
`$<skill>`: the `reference` skill's README table that checks it is generated by `universal-plugin`, which takes its
forms from `@cyberuni/agent-harness`, so the two move together.

## 2026-10-20 — Codex plugin skill mentions

For [#118](https://github.com/cyber-uni/cyber-agentkit/issues/118). E-CODEX-S3, which found no `plugin:skill` mention
syntax, is superseded by `skill-resolution` E-SR-CODEX-18: Codex's `$` mention parser accepts `:`, so a user types a
plugin skill as `$<plugin>:<skill>`. `skillInvocation('codex')` now returns that form. Copilot CLI keeps `/<skill>`:
it lists a plugin skill as `<plugin>:<skill>` only while two plugins collide (E-SR-COPILOT-8), and typing that form
is not verified.

## 2026-10-20 — OpenCode skills are slash commands

For [#59](https://github.com/cyber-uni/cyber-agentkit/issues/59). The lead from Kilo (E-KILO-S3) holds upstream. In
OpenCode's source at v1.18.34 and at the latest release, v1.19.3, every loaded skill is also a `/<skill>` command. A
built-in, config command, or MCP prompt with the same name wins, and the skill then gets no command. A run of 1.18.34
listed a project skill among the server's commands (E-OC-S3). That supersedes E-OC-S2's invocation claim, whose
uniqueness claim `skill-resolution` already contradicted. The unreleased 2.x on `dev` is different: its docs, already
published, make the command an opt-in (`opencode/slash`), and its code registers no skill commands (E-OC-S4).
`skillInvocation('opencode')` now returns `/<skill>`, not namespaced. R4's OpenCode row and the open questions are
updated.

## 2026-11-10 — skill-test credentials folder

Added E-CC-D11: the undocumented `CLAUDE_SECURESTORAGE_CONFIG_DIR`, which `skill test` uses to give each run an empty Claude
config folder while the login stays in the real one.

## 2026-11-11 (Bash timeouts)

- Added E-CC-D12: the Bash timeout variables and `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS`, from the vendor docs, used to limit one shell command in skill test runs.

## 2026-11-12 — skill test on other harnesses

For [#163](https://github.com/cyber-uni/cyber-agentkit/issues/163). Added E-CC-H7 (`--plugin-dir`), E-CC-H8 and
E-CC-H9 (`claude plugin eval`'s case format and JSON result), E-CODEX-H6 (Codex keeps its login in `CODEX_HOME`, and
`--ignore-user-config` keeps it there), and E-CODEX-H7 (how a `codex exec --json` run shows a skill's use, and that the
global `AGENTS.md` still loads). `headlessInvocation()` now declares, for Claude Code and Codex, where a run's config,
skills, plugins, and login live, and `skill test` builds each run's environment from that.

## 2026-11-12 (skill test containment)

- Added E-CC-D13 to E-CC-D16: the macOS keychain naming of `CLAUDE_SECURESTORAGE_CONFIG_DIR`, the claude.ai connectors switch, the Bash sandbox and working-folder settings with live runs, and `claude auth status`, used to contain skill test runs and check their login.

## 2026-11-13 (skill vet trust list)

- Added E-CC-P8: the source shapes and exact matching of Claude Code's `strictKnownMarketplaces` allowlist, which `/skill vet`'s trust list entries follow.

## 2026-11-14 (skill test loads plugin dependencies)

- Added E-CC-H10: a plugin whose declared dependency is not loaded is listed with a `dependency-unsatisfied` error by
  `claude plugin list --json`, which `skill test` reads to check every plugin loads before it runs a case.
- Added E-CC-H11: `claude plugin eval` loads only the target plugin, so `skill test --backend plugin-eval` cannot test
  a plugin that declares dependencies.

## 2026-11-14 (skill test shell after a cd)

- Added E-CC-D17: `CLAUDE_BASH_MAINTAIN_PROJECT_WORKING_DIR` and why a `cd` into a loaded plugin's folder breaks the
  Bash sandbox, from the vendor docs and bubblewrap arguments logged from live runs. `skill test` sets the variable so a
  run's shell keeps working after such a `cd`.

## 2026-11-14 (skill test shell after a cd, second look)

- Added E-CC-D18: the sandbox's per-folder mounts follow the session's working folder, which lags the shell's by a few
  commands. With `CLAUDE_BASH_MAINTAIN_PROJECT_WORKING_DIR` set, no scripted `cd` into the plugin copy broke a run. The
  bwrap failures in the second full run came from a script built before E-CC-D17's fix.
- Corrected E-CC-D17: the hidden paths are in the session's working folder, not the shell's current one.

## 2026-11-15 (claude plugin eval scaffold failures)

- Added E-CC-H12: a failing `scaffold_script` ends the run before any model call, with the error
  `scaffold failed (exit <code>): <stderr>`; the scaffold runs unsandboxed in the workspace with a temporary home.

## 2026-11-15 (Claude Code model tiers)

- Added E-CC-H13: the `haiku`, `sonnet`, and `opus` aliases name a small, a mid, and a top tier, each following the
  vendor's latest model of its line. `skill test` maps its tiers to them.

## 2026-11-15 (skill test usage limit)

- Added E-CC-D19: the error text a Claude Code run ends with when the account's usage limit is reached, from the saved
  replies of three full `skill test` runs. `skill test` recognizes it as limit reached and starts no new run.

## 2026-11-15 (skill test plugin copy made safe to cd into)

- Added E-CC-D20: the paths the Bash sandbox mounts over in each folder, and that a plugin copy holding each of them
  ahead, with its git folder outside it, keeps the shell working after a `cd` into it without
  `CLAUDE_BASH_MAINTAIN_PROJECT_WORKING_DIR`.

## 2026-11-15 (documented login for skill test runs)

- Added E-CC-D21: the vendor docs still name no setting that keeps a claude.ai login apart from the config folder, and
  Claude Code 2.1.325 still reads `CLAUDE_SECURESTORAGE_CONFIG_DIR`. `skill test` keeps the variable and names it when a
  run cannot log in ([cyber-agentkit#199](https://github.com/cyber-uni/cyber-agentkit/issues/199)).

## 2026-11-15 (skill test dependency copies hold the sandbox mount points)

- Added E-CC-D22: a dependency copy without `.mcp.json` made the Bash sandbox fail every command with `bwrap: Can't find
  source path`. `skill test` now makes each mount point ahead in every dependency copy, and counts a run that hits the
  error as a sandbox failure ([cyber-agentkit#289](https://github.com/cyber-uni/cyber-agentkit/issues/289)).

## 2026-11-15 (the file-tool limits hold with the OS sandbox off)

- Added E-CC-D23: with `sandbox: { enabled: false }`, the two `permissions.block*OutsideWorkingDirectories` settings
  still refuse Read, Write, Grep, and Glob outside the working folder. `skill test`'s folder-only sandbox template
  keeps them and turns only the OS sandbox off ([cyber-agentkit#302](https://github.com/cyber-uni/cyber-agentkit/issues/302)).

## 2026-11-19 (VS Code instruction locations moved)

- Re-verified E-VSC-I1. VS Code removed the "Types of instruction files" section from its custom-instructions page; the
  locations now live in the custom instructions reference, listed per harness (Copilot, Claude, Codex, Local). New
  paths: `.claude/CLAUDE.md`, `~/.claude/CLAUDE.md`, and `~/.copilot/copilot-instructions.md`. The weekly drift check
  had failed on the missing heading since 2026-11-02; its vendor baseline now reads the new section.
- Re-checked E-OC-S1. The OpenCode skills page renamed its "Place files" section to "Discovery". It names the same six
  directories and the same walk up to the project root, so the claim stands. The page now also documents a `skills`
  array in `opencode.json` that adds directories or HTTP catalogs; `skillsDirectories` does not read config, so that
  array is not recorded.
- Re-checked E-OC-I1. OpenCode's rules page now redirects to a new instructions page. The page names the same four
  files under "Scope" and "CLAUDE.md fallback", so the claim stands. It adds that OpenCode loads every `AGENTS.md` from
  the workspace up to the project root, and nested ones below the workspace as the agent reads them.

## 2026-11-21 (Codex skill metadata, installed harnesses)

- Added E-CODEX-K1 to K4 and R10: Codex reads `agents/openai.yaml` beside a skill's `SKILL.md` (its
  `interface`, `dependencies.tools`, and `policy` keys), read from openai/codex at `1476a08` and the Codex
  skills docs. `skill doctor` reads the file when it checks Codex.
- Added R11: a harness counts as installed when its verified headless executable (R9) is on `PATH`.
  `skill doctor --all-harnesses` checks those harnesses beside the running one.

## 2026-11-22 (installed signals for IDE-only harnesses)

- Added E-CUR-N1 to N3 and E-VSC-N1 to N5, and the R11 table "IDE-only harnesses": every candidate signal that
  the Cursor IDE or Copilot in VS Code is installed (a `cursor` or `code` command, app and user-data folders,
  the Copilot Chat extension folder) was checked against vendor docs and source and rejected. Neither harness
  is reported installed. VS Code was read at microsoft/vscode `82a40f4` (1.148.0) and microsoft/vscode-docs
  `5077ff7`.
- Lead E-CUR-N3: Cursor's CLI page now names the command `agent`; its installer still links `cursor-agent`.

## 2026-12-01 (slash-command expansion record)

- Added E-CC-H14: a typed `/<skill>` makes no `Skill` call; the session transcript records the expansion as
  `<command-name>`, and `claude plugin eval`'s trace lists only the commands the run resolves. `skill test` grades
  a trigger case typed as the skill's slash command by these
  ([cyber-agentkit#437](https://github.com/cyber-uni/cyber-agentkit/issues/437)).

## 2026-12-01 (subagent tool)

- Added E-CC-H15 (the subagent tool is `Agent`, `Task` its old name), E-CC-H16 (`claude plugin eval` leaves `Agent`
  callable when a case does not list it), and E-CODEX-H8 (Codex turns subagents on by default). `skill test` gives a
  case's runs the subagent tool from these
  ([cyber-agentkit#439](https://github.com/cyber-uni/cyber-agentkit/issues/439)).

## 2026-12-01 (tier rename)

- E-CC-H13 now names the `haiku` tier `low`, not `small`, after civitas
  [decision 0014](https://cyber-uni.github.io/decisions/0014-model-tiers/); the claim itself is unchanged
  ([cyber-agentkit#431](https://github.com/cyber-uni/cyber-agentkit/issues/431)).

## 2026-12-10 (the model a run ran on)

- Added E-CC-H17: Claude Code's `initialize` answer names the model ID each alias and `default` runs on, before any
  model call, and a run's `modelUsage` names the models it called. Added E-CODEX-H9: `codex exec --json` names no
  model. `skill test` keys a baseline on the first and records the model each run ran on
  ([cyber-agentkit#567](https://github.com/cyber-uni/cyber-agentkit/issues/567)).

## 2026-12-13 (Grok Build)

Added Grok Build as harness `grok` for [cyber-agentkit#650](https://github.com/cyber-uni/cyber-agentkit/issues/650).
Live dump of Grok Build TUI 2.0.21 plus the vendor user guide (Configuration, Hooks, Sessions) and
`grok --help`. Cursor's R1 rules now fail when Grok's markers are present, because Grok still sets
`CURSOR_AGENT=1` and injects `CURSOR_VERSION` / `CURSOR_PROJECT_DIR` on Cursor-compat hooks. `agent` and
`cursor-agent` on PATH can be Grok's installer aliases of the same `agent-host` binary; they are not harness
IDs. R11 reports grok from `grok` only, and does not report cursor from a `cursor-agent` that is the same
file as `grok`. R8 now watches Grok's public Discovery section
(https://docs.grok.com/build/features/project-rules.md). R2–R7 and MCP detection are not recorded.

## 2026-12-16 (the model of a run's main loop)

- Added E-CC-H18: a run's `modelUsage` counts its subagents' and internal calls' models beside the main loop's, so
  only the session transcript tells which model ran the main loop: its assistant entries outside a subagent name the
  model of each reply. `skill test` records the main loop's model from it, not from a token count
  ([cyber-agentkit#700](https://github.com/cyber-uni/cyber-agentkit/issues/700)).

## 2026-12-23 (hooks see a subagent's tool calls)

- Added E-CC-H19: a `PreToolUse` hook runs for a subagent's tool calls too, and its input names the folder the call was
  made from. `skill test` records from it which skills' files a baseline run opened
  ([cyber-agentkit#830](https://github.com/cyber-uni/cyber-agentkit/issues/830)).

## 2026-12-24 (plugin component locations)

- Added E-CC-D24: where Claude Code finds each plugin component, and that `bin/` is on the Bash tool's `PATH`. `skill
  test` counts these in every baseline key ([cyber-agentkit#869](https://github.com/cyber-uni/cyber-agentkit/issues/869)).

## 2026-12-25 — Claude Code writes its config after close

Added E-CC-H20 for [cyber-uni/cyber-agentkit#911](https://github.com/cyber-uni/cyber-agentkit/issues/911).

## 2027-01-01 (Gemini CLI accounts)

Added E-GEM-A1 to A3: since 2026-06-18 Gemini CLI no longer serves Google AI Pro, Google AI Ultra, or free
individual accounts, and Google sends those users to Antigravity CLI. It still runs on an organization
license or an API or Vertex key. The `GEMINI_CLI=1` rule is unchanged
([cyber-agentkit#63](https://github.com/cyber-uni/cyber-agentkit/issues/63)).

## 2027-01-01 — forked skills

Added E-CC-H21 for [cyber-uni/cyber-agentkit#943](https://github.com/cyber-uni/cyber-agentkit/issues/943): a skill with
`context: fork` runs on a subagent, and `skill test` stubs it the same way.

## 2027-01-01 (headless runs of six more harnesses)

Added E-OC-H2 to H3, E-KILO-H2 to H3, E-CLINE-H2 to H3, E-CRUSH-H2 to H3, E-OH-H2 to H3, and E-AUG-H2 to H3, and
marked the headless mode of all six as supported
([cyber-agentkit#277](https://github.com/cyber-uni/cyber-agentkit/issues/277)). Five were run against a local mock
model server; Auggie needs an account and rests on its docs and bundle. An OpenHands run that fails to call its model
still exits 0. OpenCode 2.x, Crush 1.x, and Auggie 1.x are newer than the versions run.

## 2027-01-01 (isolation of four more harnesses)

Added E-COPILOT-H4 to H6, E-CUR-H4 to H6, E-GEM-H4 to H5, and E-QWEN-H3 to H4: where a headless run of each keeps
config, skills, plugins, and login, and how its output shows a skill's use
([cyber-agentkit#276](https://github.com/cyber-uni/cyber-agentkit/issues/276)). Copilot CLI, Gemini CLI, and Qwen Code
were run against a local mock model server. Cursor was not run: its CLI docs now redirect to Grok Build's, and how its
output shows a skill's use is unknown.

## 2027-01-01 — Codex: a login without the global AGENTS.md

For [cyber-agentkit#278](https://github.com/cyber-uni/cyber-agentkit/issues/278). Added E-CODEX-H10: no flag skips the
global `AGENTS.md`, and a login given by `CODEX_API_KEY` or `CODEX_ACCESS_TOKEN` works with an empty `CODEX_HOME`. Added
E-CODEX-H11: `codex login status` tells whether a stored login is found, without a model call, and misses `CODEX_API_KEY`.

## 2027-01-01 — What a Copilot CLI, Gemini CLI, and Qwen Code run prints

For [cyber-agentkit#276](https://github.com/cyber-uni/cyber-agentkit/issues/276). Added E-COPILOT-H7, E-COPILOT-H8,
E-GEM-H6, and E-QWEN-H5: where a run's reply, error, and tokens appear, read on a local mock model. Added E-CUR-H7: what
Cursor's bundle says of its output, and that its stored login could not be used to check it.
