# What a tool built on one primitive should expose to agents (December 2026)

## Question

When several command groups are facades over one primitive, should an MCP server expose one tool per
command, a few tools shaped around jobs, or only the primitive? How should the names of the tools
relate to those of the command line?

## Scope

In scope: the set of tools, their granularity, overlap, names, parameters and separation by effect;
the command line with a skill as an alternative. Out of scope: transport, authentication, and how a
host renders tools.

## Source angles

- A1 Vendors and the specification: Anthropic, OpenAI, MCP 2026-07-28, limits of hosts (E1xx).
- A2 Practice: what products with a command line, an API or one primitive expose, and what they
  changed (E2xx).
- A3 Measurements: papers and published benchmarks (E3xx).

## Findings

### Neither end is advised

Vendors warn against wrapping each endpoint (E101, E103) and against tools without a clear purpose
of their own (E102). A single tool that both reads and writes is refused by the directory of Claude
(E105).

### Products moved towards jobs

Notion left the block and the endpoint behind (E203). Sentry states that a tool exists for a question
that a user brings, and not as a proxy (E207). Basic Memory went from two tools for one job to one
(E205). It is the nearest case: its command line kept a facade that its MCP server dropped.

### Merge variants, split effects

GitHub, Grafana and Notion merged near-duplicates (E206, E210). Sentry split one search into one per
dataset, at a cost in tokens (E208). GitHub needed tools of one operation so that a list of allowed
tools means what it says (E204). The two directions fit together when a merge stays within one job
and one effect. That rule is our reading. No source tests it.

### Overlap is the clearest fault

Agents confused `list_issues` with `search_issues` (E202). Hosts that search tools by name and
description must not find two for one job (E207). How often a model takes a decoy differs widely
(E304).

### The count is mostly a cost in tokens

See E306 and E108. Hosts now load definitions on demand (E110), and Sentry took its own gateway away
for that reason (E209).

### Names and parameters

The form of the parameters moves the choice more than the name of the tool (E303). Basic Memory and
Beads name tools after commands, while GitHub, Sentry and Notion do not (E205, E214). Nobody gives a
measured reason for either. Using one vocabulary is our advice, because an agent that reads the
documentation of the command line then knows the tools as well.

## Contradictions

- Anthropic's platform docs advise one tool with an `action` parameter. OpenAI advises against one
  tool with many modes (E104).
- Advice on the count runs from under 20 to about 100 (E107, E108).
- Tool search raised accuracy in Anthropic's own eval, and lowered success in the AXI study (E308).

## Open questions

- Does a facade beside its primitive mislead a frontier model? Nobody has measured it.
- Do tools named after commands help an agent that also reads the documentation?

## Sources consulted

See [evidence.md](evidence.md).
