# Evidence — Where harnesses read subagent definitions

All entries dated 2026-12-04, read from vendor documentation. Status values: verified, unverified. Confidence:
**High** means the vendor page states it outright. **Medium** means the page implies it (an example, a template, or
a redirect from the vendor's own URL), or only a summary of the page was read. **Low** means indirect.

Each page was fetched as raw text (`curl`) and the quoted lines checked, except where a row says a summary was read.

## Claude Code

| ID | Claim | Source | Type | Status | Confidence |
| --- | --- | --- | --- | --- | --- |
| E-SA-CC-1 | Project subagents live in `.claude/agents/` and user subagents in `~/.claude/agents/`, both scanned recursively; "the subdirectory path doesn't affect how a subagent is identified or invoked, because identity comes only from the `name` frontmatter field." | https://code.claude.com/docs/en/sub-agents | Vendor doc | verified | High |
| E-SA-CC-2 | A subagent is a Markdown file with YAML frontmatter between `---` markers; the body is its system prompt. "Only `name` and `description` are required." `name` cannot contain `:`; "The filename doesn't have to match." Optional fields include `tools`, `disallowedTools`, `model`, `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `hooks`, `memory`, `effort`, `isolation`, `color`, `initialPrompt`. | https://code.claude.com/docs/en/sub-agents ("Write subagent files", "Supported frontmatter fields") | Vendor doc | verified | High |
| E-SA-CC-3 | When names collide, the order is managed settings, the `--agents` flag, project `.claude/agents/`, user `~/.claude/agents/`, then plugin `agents/`. | https://code.claude.com/docs/en/sub-agents (location table) | Vendor doc | verified | High |

## Cursor

`https://cursor.com/docs/subagents` answers with a 308 redirect to `https://docs.grok.com/build/agents-window/subagents`,
whose page names Cursor's folders and its legacy `cursor-agent` CLI. The rows below rest on that redirected page.

| ID | Claim | Source | Type | Status | Confidence |
| --- | --- | --- | --- | --- | --- |
| E-SA-CUR-1 | Project subagents live in `.cursor/agents/`, `.claude/agents/` (Claude compatibility), and `.grok/agents/`; user subagents in `~/.cursor/agents/`, `~/.claude/agents/`, and `~/.grok/agents/`. The `.grok/` folders load only with "Include Third-Party Plugins, Skills, and Other Configs" on. The legacy CLI (`cursor-agent`) and Cloud Agents "don't read subagents from your home folder". | https://cursor.com/docs/subagents.md (redirects to https://docs.grok.com/build/agents-window/subagents.md), "File locations" | Vendor doc | verified | High |
| E-SA-CUR-2 | "Project subagents take precedence when names conflict. When multiple locations contain subagents with the same name, `.cursor/` takes precedence over `.claude/` or `.grok/`." | Same page | Vendor doc | verified | High |
| E-SA-CUR-3 | A subagent is a Markdown file with YAML frontmatter. No field is required: `name` ("Derived from filename"), `description`, `model` (default `inherit`), `readonly`, `is_background`. | Same page, "Configuration fields" | Vendor doc | verified | High |

## Codex

| ID | Claim | Source | Type | Status | Confidence |
| --- | --- | --- | --- | --- | --- |
| E-SA-CODEX-1 | Custom agents are standalone TOML files, one agent per file, in `~/.codex/agents/` for personal agents or `.codex/agents/` for project-scoped ones. | https://developers.openai.com/codex/subagents (redirects to https://learn.chatgpt.com/docs/agent-configuration/subagents.md) | Vendor doc | verified | High |
| E-SA-CODEX-2 | "Every standalone custom agent file must define:" `name`, `description`, and `developer_instructions`. Optional keys include `model`, `model_reasoning_effort`, `sandbox_mode`, `mcp_servers`, and `skills.config`. | Same page | Vendor doc | verified | High |
| E-SA-CODEX-3 | "Codex identifies the custom agent by its `name` field. Matching the filename to the agent name is the simplest convention, but the `name` field is the source of truth." A custom agent named like a built-in overrides it. | Same page | Vendor doc | verified | High |
| E-SA-CODEX-4 | The page states no rule for a project and a user agent of the same name. | Same page | Vendor doc | unverified (absence) | Medium |

## GitHub Copilot CLI

| ID | Claim | Source | Type | Status | Confidence |
| --- | --- | --- | --- | --- | --- |
| E-SA-COPILOT-1 | A custom agent is "a Markdown file with an `.agent.md` or `.md` extension". Project agents go in `.github/agents/`, user agents in `~/.copilot/agents/`. | https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/create-custom-agents-for-cli | Vendor doc | verified | High |
| E-SA-COPILOT-2 | The ID is the file name without `.agent.md` or `.md`; a file in a subfolder of `agents` has the subfolder in its ID, joined by `--`. "The optional `name` field does not affect deduplication." | Same page | Vendor doc | verified | High |
| E-SA-COPILOT-3 | "If personal and repository custom agents have the same ID, the personal agent is used." | Same page | Vendor doc | verified | High |
| E-SA-COPILOT-4 | Only `description` is required; `name` is an optional display name. Other fields include `tools`, `model`, and `mcp-servers`. | https://docs.github.com/en/copilot/reference/custom-agents-configuration | Vendor doc | verified | Medium (summary read) |

## GitHub Copilot in VS Code

| ID | Claim | Source | Type | Status | Confidence |
| --- | --- | --- | --- | --- | --- |
| E-SA-VSC-1 | Workspace agents: `.github/agents` (`.agent.md` or `.md`) and `.claude/agents` (`.md` in the Claude format). User agents: `~/.copilot/agents` and `~/.claude/agents`. The Local harness keeps user agents in VS Code profile storage instead. `chat.agentFilesLocations` adds folders. | https://code.visualstudio.com/docs/agents/reference/custom-agent-file-reference.md | Vendor doc | verified | High |
| E-SA-VSC-2 | "Custom agents were previously known as custom chat modes. If you have `.chatmode.md` files, rename them to `.agent.md`." | Same page | Vendor doc | verified | High |
| E-SA-VSC-3 | Fields are optional unless noted; `description` is required, and `name` defaults to the file name. Files in `.claude/agents` use the Claude format, where `name` is also required. | Same page | Vendor doc | verified | Medium (summary read) |

## OpenCode

| ID | Claim | Source | Type | Status | Confidence |
| --- | --- | --- | --- | --- | --- |
| E-SA-OC-1 | Markdown agents live in `~/.config/opencode/agents/<name>.md` and `.opencode/agents/<name>.md`; project `.opencode` folders are found from the current folder up to the filesystem root. | https://opencode.ai/docs/agents/ ("Locations") | Vendor doc | verified | High |
| E-SA-OC-2 | "A nested path becomes part of the agent ID" (`.opencode/agents/team/reviewer.md` is `team/reviewer`). An optional frontmatter `name` "overrides the path-derived agent ID". Frontmatter accepts the fields of an `agents` config entry (`description`, `mode`, `model`, `permissions`, …); the body is the system prompt. No field is marked required. | Same page ("Formats") | Vendor doc | verified | High |

## Kilo Code

| ID | Claim | Source | Type | Status | Confidence |
| --- | --- | --- | --- | --- | --- |
| E-SA-KILO-1 | Agents are Markdown files with YAML frontmatter in `~/.config/kilo/agents/` (global) and `.kilo/agents/` (project). "The filename (without `.md`) becomes the agent name." | https://kilo.ai/docs/customize/custom-subagents | Vendor doc | verified | High |
| E-SA-KILO-2 | Later sources override earlier ones: built-ins, global config, project `kilo.jsonc`, global agent Markdown, then project agent Markdown. Frontmatter fields include `description`, `mode`, `model`, `permission`, `hidden`, `steps`; none is marked required. | Same page ("Configuration Precedence") | Vendor doc | verified | High |

## Gemini CLI

| ID | Claim | Source | Type | Status | Confidence |
| --- | --- | --- | --- | --- | --- |
| E-SA-GEM-1 | Custom agents live in `.gemini/agents/*.md` (project) and `~/.gemini/agents/*.md` (user); the file must start with YAML frontmatter and its body is the system prompt. | https://github.com/google-gemini/gemini-cli/blob/main/docs/core/subagents.md | Vendor doc | verified | High |
| E-SA-GEM-2 | Required: `name` ("Unique identifier (slug) used as the tool name for the agent. Only lowercase letters, numbers, hyphens, and underscores") and `description`. Optional: `kind`, `tools`, `mcpServers`, `model`, `temperature`, `max_turns`, `timeout_mins`. The page states no project-over-user rule. | Same page | Vendor doc | verified | High |

## Qwen Code

| ID | Claim | Source | Type | Status | Confidence |
| --- | --- | --- | --- | --- | --- |
| E-SA-QWEN-1 | "Subagents are stored as Markdown files": project `.qwen/agents/` ("highest precedence"), user `~/.qwen/agents/` ("fallback"), and installed extensions. | https://qwenlm.github.io/qwen-code-docs/en/users/features/sub-agents/ ("Storage Locations") | Vendor doc | verified | High |
| E-SA-QWEN-2 | The "Basic Structure" has `name` and `description`, and marks only `model`, `approvalMode`, `tools`, and `disallowedTools` optional. So `name` and `description` are required and `name` is the identity. | Same page | Vendor doc | verified | Medium |

## OpenHands

| ID | Claim | Source | Type | Status | Confidence |
| --- | --- | --- | --- | --- | --- |
| E-SA-OH-1 | File-based agents are Markdown with YAML frontmatter, scanned in priority order, first match wins: `{project}/.agents/agents/*.md`, `{project}/.openhands/agents/*.md`, `~/.agents/agents/*.md`, `~/.openhands/agents/*.md`. Project agents beat user agents of the same name. | https://docs.openhands.dev/sdk/guides/agent-file-based.md | Vendor doc | verified | High |
| E-SA-OH-2 | Only `name` is required; `description`, `tools`, and `model` are optional. | Same page (field table) | Vendor doc | verified | Medium (summary read) |

## Auggie CLI (Augment)

| ID | Claim | Source | Type | Status | Confidence |
| --- | --- | --- | --- | --- | --- |
| E-SA-AUG-1 | A subagent is a Markdown file in `~/.augment/agents/` (user) or `./.augment/agents/` (workspace). "Workspace agents override user agents with the same name." A custom agent with a built-in's name overrides it. | https://docs.augmentcode.com/cli/subagents | Vendor doc | verified | High |
| E-SA-AUG-2 | `name` is not required: "Defaults to the filename without `.md`". The field table marks no field required (`description`, `model`, `tools`, `color`, …). | Same page | Vendor doc | verified | Medium (table read by summary, `name` row checked) |

## Cline

| ID | Claim | Source | Type | Status | Confidence |
| --- | --- | --- | --- | --- | --- |
| E-SA-CLINE-1 | The CLI configuration page lists `~/.cline/agents/` ("Global agent definitions") and `.cline/agents/` ("Project agent definitions"). | https://docs.cline.bot/cli/configuration | Vendor doc | verified | High |
| E-SA-CLINE-2 | No page found documents the file format, fields, or name of an agent definition; the subagents page covers only the built-in subagents. | https://docs.cline.bot/features/subagents ; the docs index | Vendor doc | unverified (absence) | Medium |

## Crush

| ID | Claim | Source | Type | Status | Confidence |
| --- | --- | --- | --- | --- | --- |
| E-SA-CRUSH-1 | No documented agent-definition folder or `agents` config key; the only subagent setting turns subagents off. | https://github.com/charmbracelet/crush/blob/main/README.md ; https://github.com/charmbracelet/crush/blob/main/internal/skills/builtin/crush-config/SKILL.md | Vendor doc and source | unverified (absence) | Medium |
