# Research

| Topic | Question |
| --- | --- |
| [harness-detection](./harness-detection/conclusion.md) | How to identify which AI agent harness (Claude Code, Cursor, Codex, GitHub Copilot CLI) a process runs under, and where each keeps its managed policy, plugin storage, enabled plugins, and skill naming |
| [worktree-management](./worktree-management/conclusion.md) | What our tools and coding agents need from a worktree library, how existing tools and harnesses manage worktrees, and how to reuse an idle worktree safely |
| [plugin-dependencies-and-overrides](./plugin-dependencies-and-overrides/conclusion.md) | How a plugin contributes a reference override, which harnesses support plugin dependencies and in which manifest field, and the order to migrate to `cyber-agentkit` before `repobuddy` depends on it |
| [plugin-dependency-prior-art](./plugin-dependency-prior-art/conclusion.md) | Existing systems that solve similar problems to plugin dependency declaration, a read-only doctor, neutral names with default/override/pin, and a namespaced extension key |
| [design-spec-criteria](./design-spec-criteria/conclusion.md) | What a design spec should contain and the high-level criteria that judge it, drawing on cyber-truss, the SDD spec bars, and external spec practice |
| [machine-wide-content](./machine-wide-content/conclusion.md) | Which harnesses read skills, plugins, and instructions from a machine-wide folder, where managed (team or company) content lives, and what `cyber-agentkit` needs to read |
| [skill-resolution](./skill-resolution/conclusion.md) | Where each harness keeps a plugin's skills, how an installed plugin maps to its folder, which copy of a same-named skill runs, whether a running skill is told its folder, and whether a plugin-root `references/` is in the Agent Plugins spec |
| [prose-update](./prose-update/conclusion.md) | How to merge prose a tool wrote and the owner edited when the tool ships a new wording: three-way merge at sentence level with a retired-wordings history as the base, when to escalate to an agent, and prior art |
| [skill-design-interface](./skill-design-interface/conclusion.md) | What stages skill-writing tools share, whether any separates configuration from process, which aspects the `skill-design` interface needs, and which plugin owns the interface, the front door, and the implementations |
| [skill-install-counts](./skill-install-counts/conclusion.md) | Where a tool can get a verified, machine-readable install count for a third-party agent skill, and which signals (stars, clones, downloads) must not be labelled as installs |
| [skill-instruction-language-prior-art](./skill-instruction-language-prior-art/conclusion.md) | How SPL, ACDL, Formal-LLM, and FASTRIC define their languages, and which of those definition choices transfer to an optional dialect over Agent Skills Markdown |
| [skill-description-display](./skill-description-display/conclusion.md) | How many characters of a skill description each harness shows in its slash menu before truncating, and what cap applies to the description the model sees |
| [capability-references](./capability-references/conclusion.md) | Whether the reference system should formalize a capability reference (one system's implementation of an interface keyed by system), what it holds, what counts as a system, and how it stays current |
| [circular-spec-references](./circular-spec-references/conclusion.md) | Whether mutual or circular references between documents an agent reads (specs, skills, instructions) degrade its comprehension or task accuracy, or cause loops or drift |
| [subagent-definitions](./subagent-definitions/conclusion.md) | Which harnesses read subagent (custom agent) definitions from files, from which project and user folders, in what format, with which required fields, and how each names an agent |
| [eval-system-priority](./eval-system-priority/conclusion.md) | What other agent and LLM eval runners do about ordering, weighting, scoring, gating, sampling, and flakiness, and which of those ideas the skill-test category plan does not already have |
| [editor-highlighting](./editor-highlighting/conclusion.md) | Which smallest set of pieces highlights the agent instruction language in the most editors, and in what order to build them |
| [agent-tool-surface](./agent-tool-surface/conclusion.md) | What an MCP server should expose when several command groups are facades over one primitive: a tool per command, a tool per job, or only the primitive; and how names of tools relate to commands |
| [session-start-hooks](./session-start-hooks/conclusion.md) | On which harnesses a tool can install a SessionStart hook that adds a text to the context, where the hook goes, what it prints, and which instruction files each harness already loads |
| [agent-instruction-skill-trigger](./agent-instruction-skill-trigger/conclusion.md) | Which way of triggering (description, file pattern, `AGENTS.md` line, hook) gets an agent to load a skill when it edits agent instructions, on each harness, and how often |
| [instruction-wording](./instruction-wording/conclusion.md) | Which sentence forms and word choices save tokens in an agent instruction, which keep it from being misread or skipped, and what ASD-STE100, law, and accounting drafting offer |
| [clarity-rewrites](./clarity-rewrites/conclusion.md) | Which kinds of clarity rewrite reviews in this repository keep making (before, after, and reason), and the short set of rules they come down to |
| [instruction-or-verification](./instruction-or-verification/conclusion.md) | When a rule belongs in a skill's instruction, and when in a gate, a script, or a single-aspect grader that checks the finished work, with a way to decide rule by rule |

Each topic under `.research/<topic-slug>/` holds four files: `conclusion.md` (the current best
answer), `topic.md` (the full investigation), `evidence.md` (claims with source URLs and
confidence), and `changes.md` (update history). See the root [AGENTS.md](../AGENTS.md) for the
pattern.
