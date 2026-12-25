# Evidence log

Retrieved 2026-12-25. Status: supported, weakened, or unverified. "Summary" in the notes means that
the page was read through a tool that summarizes it, so check the number before quoting it.

## Vendors and the specification

| ID | Claim | Source | Type | Status | Confidence | Notes |
|---|---|---|---|---|---|---|
| E101 | Tools that merely wrap existing functions or endpoints are a common error; build a few for high-impact workflows | [Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents), 2025-09-11 | Vendor post | Supported | High | Opinion with charts, no readable numbers |
| E102 | "Too many tools or overlapping tools can also distract agents"; each tool needs a clear, distinct purpose | Same as E101 | Vendor post | Supported | High | |
| E103 | "Do not mirror an internal API without considering how people will ask for and use the capability" | [OpenAI developer docs](https://developers.openai.com) on plugins | Vendor docs | Supported | High | Undated |
| E104 | Anthropic: group `create_pr`, `review_pr`, `merge_pr` into one tool with an `action`. OpenAI: one tool for each distinct action, split where permission or risk differs | [Claude tool use docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use), OpenAI developer docs | Vendor docs | Supported | High | The two disagree |
| E105 | A tool that accepts both safe and unsafe methods is rejected from the connector directory | Claude connector review criteria | Vendor docs | Supported | High | Undated |
| E106 | Annotations are hints; the defaults assume that a tool writes and destroys | [MCP 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28) | Specification | Supported | High | Hosts use them for approval |
| E107 | Under about 15 actions, one tool each; for dozens to hundreds, search and execute | Anthropic's skill for building MCP servers | Vendor skill | Supported | Medium | OpenAI suggests fewer than 20 at the start of a turn |
| E108 | "Claude's ability to pick the right tool degrades once you exceed 30-50 available tools" | [Tool search tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool) | Vendor docs | Weakened | Low | No model, sample or method given; see E306 |
| E109 | Names: MCP allows dots and 128 characters, the Claude API no dots, the directory of Claude 64 characters | MCP 2026-07-28, Claude docs | Specification, vendor docs | Supported | High | The strictest wins |
| E110 | Claude Code loads only names of tools and server instructions at the start; Cursor does alike | Claude Code and Cursor docs | Vendor docs | Supported | High | VS Code still has a limit of 128 per request |
| E111 | A prefix or a suffix as namespace has effects that differ by model | Same as E101 | Vendor post | Supported | Medium | Test it |
| E112 | "Mature integrations will ship all three": API, command line, and MCP for cloud agents | Anthropic post on MCP in production, 2026 | Vendor post | Supported | High | OpenAI also advises a command line with a skill |

## Practice

| ID | Claim | Source | Type | Status | Confidence | Notes |
|---|---|---|---|---|---|---|
| E202 | GitHub: `list_issues` and `search_issues` "used to be confused often" | [Offline evaluation of the GitHub MCP server](https://github.blog/ai-and-ml/generative-ai/measuring-what-matters-how-offline-evaluation-of-github-mcp-server-works/), 2025-10-30 | Maker's post | Supported | Medium | Summary |
| E203 | Notion replaced a server with one tool per endpoint, because of token use from block data in JSON; the new one works on pages with Markdown | [Notion's hosted MCP server](https://www.notion.com/blog/notions-hosted-mcp-server-an-inside-look), 2025-07-15 | Maker's post | Supported | High | |
| E204 | GitHub offers tools of one operation behind flags: an allowlist "only works if each tool does what its name says" | [github-mcp-server#3352](https://github.com/github/github-mcp-server/pull/3352), 2026-09-30 | Pull request | Supported | High | Read directly |
| E205 | Basic Memory: 27 tools, "several jobs have two of them"; 1.0 has one tool per job, and the command line keeps its POSIX commands | [basic-memory#1827](https://github.com/basicmachines-co/basic-memory/issues/1827), 2026-10 | Issue | Supported | High | Read directly. The nearest case |
| E206 | GitHub merged reading tools of pull requests into `pull_request_read` with a `method`, with no regressions on its benchmarks; old names resolve silently | [github-mcp-server#1172](https://github.com/github/github-mcp-server/pull/1172), 2025-10 | Pull request | Supported | High | No numbers published |
| E207 | Sentry: a tool exists for a question that a user brings; tools for one job must not be listed twice; old names stay callable and unlisted | [toolkit#1906](https://github.com/getsentry/toolkit/pull/1906), 2026-11 | Pull request | Supported | High | Read directly in part |
| E208 | Sentry split one search into one per dataset: 1,130 tokens became 4,238, and "misrouting still happens" | [toolkit#1374](https://github.com/getsentry/toolkit/pull/1374), 2026-10-02 | Pull request | Supported | High | Read directly |
| E209 | Sentry took its search-and-execute gateway off the list, since hosts search tools themselves and the gateway hid tools | [toolkit#1868](https://github.com/getsentry/toolkit/pull/1868), 2026-11-03 | Pull request | Supported | High | Read directly. Called temporary |
| E210 | Grafana merged near-duplicates to make the choice easier | [mcp-grafana#596](https://github.com/grafana/mcp-grafana/pull/596), 2026 | Pull request | Supported | High | Effect not measured |
| E211 | Stripe exposes search, details, read and write over its API; Cloudflare search and execute over 2,500 endpoints | [Stripe MCP](https://docs.stripe.com/mcp), [Code mode](https://blog.cloudflare.com/code-mode-mcp/), 2026-02-20 | Maker's docs, post | Supported | High | Reason given is tokens. No success rates |
| E212 | Agents guess names of parameters; accepting the guessed ones unlisted avoids errors | [basic-memory#690](https://github.com/basicmachines-co/basic-memory/issues/690), 2026 | Issue | Supported | High | |
| E213 | Basic Memory split tools with a `command` parameter again in 1.1. A policy of Google against generic dispatchers was a driver | [basic-memory#2030](https://github.com/basicmachines-co/basic-memory/issues/2030), 2026-11 | Issue | Supported | High | Read directly. No numbers seen for the split |
| E214 | Beads and Playwright steer agents with a shell to the command line; the tools of Beads carry its command verbs | [beads](https://github.com/gastownhall/beads), [playwright-mcp](https://github.com/microsoft/playwright-mcp), 2026-12 | Repository | Supported | High | Claimed savings not verified |

## Measurements

| ID | Claim | Source | Type | Status | Confidence | Notes |
|---|---|---|---|---|---|---|
| E301 | Four tools beat the finest split by 16.4% and a single tool by 33.6% in completed tasks (0.49, 0.42, 0.36) | [MCP-GRANITE](https://arxiv.org/abs/2609.24161), 2026-09 | Preprint | Supported | Medium | Percentages read in the abstract, rates by summary. Nine local models up to 20.9B, simulated servers |
| E302 | Code execution alone tied with rich tools on Claude Sonnet 4.6 and GPT-5.5 | [arXiv 2607.10569](https://arxiv.org/abs/2607.10569), 2026 | Preprint | Supported | Medium | Summary. Coding, not a private store |
| E303 | The parameter schema shifts the choice most, names less; models favor separate top-level parameters | [arXiv 2610.14334](https://arxiv.org/abs/2610.14334), 2026-10 | Preprint | Supported | Medium | Read in the abstract. Measures choice among equal tools |
| E304 | How often a model takes a planted decoy ranges about 36-fold, lowest for Claude Opus 4.8 and highest for Llama 3.1 8B | [Canary tools](https://arxiv.org/abs/2608.04719), 2026-08 | Preprint | Supported | Medium | Read in the abstract. Decoys are planted, not sibling commands |
| E305 | MCP against command line: no general winner | [Scale AI](https://labs.scale.com/blog/mcp-vs-cli), [MICA](https://arxiv.org/abs/2610.34298), [Arize](https://arize.com/blog/mcp-vs-cli-skills-for-agents-what-our-eval-found-and-which-you-should-use/), 2026 | Vendor posts, preprint | Supported | Medium | Partly summary. Scale: offering both did not make models route well |
| E306 | Claude's choice of tools stayed flat up to 200 tools, and to 300 in a second study | [arXiv 2612.08227](https://arxiv.org/abs/2612.08227), [arXiv 2605.26165](https://arxiv.org/abs/2605.26165), 2026 | Preprints | Supported | Medium | The extra tools did not compete for the same job. Intervals allow some decline |
| E307 | Exposing 640 in place of 15 tools lowered Qwen from 100% to 94.4% | [MCP Gateway](https://arxiv.org/abs/2607.15593), 2026 | Paper | Supported | Medium | Corrects an earlier 92.4% to 78.2% |
| E308 | Tool search: 79.5% to 88.1% with Opus 4.5 in Anthropic's eval; 87% to 82% success in the AXI study | [Advanced tool use](https://www.anthropic.com/engineering/advanced-tool-use), 2025-11; [AXI study](https://github.com/kunchenguid/axi/blob/main/bench-github/published-results/STUDY.md), 2026-03 | Vendor post, author's benchmark | Weakened | Low | Each measures its own product. The AXI prose contradicts its table |
