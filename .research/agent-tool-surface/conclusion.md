# Conclusion: what should a tool built on one primitive expose to agents?

## Last updated

December 2026 (first pass, 2026-12-25).

## Question

A tool has one primitive, and several command groups that are facades over it. What should its MCP
server expose to agents: one tool per command, a few tools shaped around jobs, or only the
primitive? And should the tools carry the names of the commands? The case that raised it is
[DNA](https://github.com/cyberuni/dna), where facts, aliases, lists and views are all datums.

## Verdict

Expose one tool for each job that an agent has, and nothing twice. Do not copy every command, and
do not offer only the primitive.

No source tested this exact case. The verdict joins vendor guidance, what comparable products
changed after use, and one controlled test on small models.

## Reference material

| Decide | Rule | Rests on |
|---|---|---|
| What becomes a tool | A question or task that an agent brings. Leave out what a person does once, such as set-up, backup and updates | E101, E103, E202, E207 |
| When to merge | Variants of one job with the same inputs and the same effect | E104, E206, E210 |
| When to split | The effect, the required inputs, or the permission differs. Always split reading, writing and deleting | E104, E105, E106, E204, E208 |
| The primitive | Leave it out when the job tools cover the need. When it must be there, make it the only way to do what it does, with reading apart from writing | E203, E209, E211, E302 |
| How many | About 15 or fewer. A gateway of search and execute is for hundreds of operations | E107, E108, E110 |
| Names | Letters, digits, `_` and `-`, at most 64 characters, one prefix for the product | E109, E111 |
| Names against the command line | Use the same noun and verb where tool and command do the same job. This is inference, not a finding | E205, gap |
| Parameters | Separate top-level parameters, with the names that agents guess. Explain each one | E303, E212 |
| A renamed tool | The old name stays callable for a time, and is never listed | E206, E207, E213 |
| Agents with a shell | Offer the command line with a skill. Offer MCP for agents without a shell. Do not hand one agent both by default | E112, E214, E305 |

## Confidence

High that neither a full mirror nor overlapping tools is advised. Medium that one tool per job beats
the primitive alone for a store that models have not seen in training. Low on an exact number of
tools, and on naming tools after commands.

## Strongest supporting evidence

- E203: Notion, a store whose primitive is the block, gave up its server with one tool per endpoint.
  Its new one works on pages and Markdown, not on blocks.
- E205: Basic Memory had 27 tools, and several jobs had two of them. Version 1.0 has one tool per
  job. Its command line kept the second set of commands, as a facade for people.
- E301: the only controlled test of granularity. Four tools beat both one tool and 8 to 10 tools.
- E101, E103, E104: Anthropic and OpenAI both advise against mirroring an API.

## Strongest weakening or contradictory evidence

- E306: Claude chose as well among 200 or 300 tools as among 50. For recent models, many tools cost
  tokens more than accuracy.
- E206 against E208: GitHub merged tools behind a `method` parameter without a loss. Sentry and
  Basic Memory split such tools again. Basic Memory was also driven by a policy of Google.
- E211: Stripe and Cloudflare do expose a generic surface, over APIs with hundreds of operations or
  more.
- E302: strong models did as well with code execution alone as with rich tools, in a domain that they
  know from training.

## What is not supported

- A fixed limit such as "30 to 50 tools". Anthropic states it without data (E108).
- "The command line beats MCP", or the reverse. Results point both ways (E305).
- The widely quoted fall from 92.4% to 78.2%. The paper corrected it to 100% to 94.4% (E307).

## Where evidence is thin

- No comparison of the primitive, the facades, and both, for one product.
- No guidance on how names of tools and commands should relate.
- No test of one tool with an `action` parameter against narrow tools on a frontier model.
- Several numbers were read in a summary of the paper. [evidence.md](evidence.md) marks them.

## What should be checked again later

- An eval in the product itself: the same tasks with the full surface, with one tool per job, and
  with only the primitive, on a top, a middle and a low tier of model.
- Whether hosts keep loading tool definitions on demand (E110), which makes the count matter less.
