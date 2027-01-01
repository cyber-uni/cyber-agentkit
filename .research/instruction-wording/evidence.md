# Evidence

Every source was opened and read on 2027-01-01. "Measured" means the source ran a study. "Recommends" means it gives advice without published numbers. Confidence is in the claim as stated, not in how well it carries over to agent instructions.

## Studies on language models

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E01 | Measured. One policy in four styles, 86 tasks, 3 repeats. Compliance for prescriptive, explanatory, conditional, prohibitive: Claude Opus 5 78.0, 77.2, 64.2, 70.7%; Claude Sonnet 5 71.6, 49.4, 35.6, 17.3%; gpt-oss-120b 6.7, 20.4, 0.8, 0.4%. Qwen3-Coder-Next stayed near zero with no significant difference. Limit: one policy and one sentence per style. | "Do Coding Agents Follow AGENTS.md?" https://arxiv.org/abs/2611.04367 | High for the result, medium for the general rule |
| E02 | Measured, small. Claude Haiku 5.5 followed the prescriptive, conditional, and never-without wordings in 4, 5, and 5 of 8 runs. The tool flags the last two forms. | rule-wording README https://github.com/manuelpaulo/rule-wording | Low (8 runs per wording) |
| E03 | Measured. Claude Code on SWE-bench Verified, over 5,000 runs. Random and curated rules both gained 13.8 points. Every rule that helped alone was a negative constraint and every rule that hurt was a positive directive. One rule of 18 reached p = 0.016, and the authors say that would not survive correction. Measures task success, not compliance. | "Guardrails Beat Guidance" https://arxiv.org/abs/2604.11088 | Medium |
| E04 | Measured. A prohibited word was produced more often as the context suggested it more strongly (5% to 44%), on Qwen2.5-7B only. Version 1's figures were corrected in version 2. Separately, older models did worse on negated prompts as they grew. | "Semantic Gravity Wells" https://arxiv.org/abs/2601.08070 and "Can Large Language Models Truly Understand Prompts?" https://arxiv.org/abs/2209.12711 | Medium for each, low for current models |
| E05 | Measured. Removing stopwords, articles, or punctuation lowered accuracy on MMLU and BABILong for most of the small models tested. Llama 3 8B on MMLU: .430 as written, .365 without stopwords, .415 without articles. One model lost nothing without articles. | LLM-Microscope https://arxiv.org/abs/2502.15007 | Medium (models of 1.5 to 8 billion parameters) |
| E06 | Measured. Removing stopwords cut 29.6% of tokens at a similarity of 0.913. An aggressive setting cut 40.3% at 0.876. Commonsense reasoning failed. Similarity is not accuracy. | "Lexical Prompt Compression for Large Language Models" https://arxiv.org/abs/2609.13154 | Medium |
| E07 | Measured. 40 SkillsBench tasks. Skills up to 54% shorter, cost per task the same or slightly higher. Keeping a subset of the original sentences kept success (+1.7 points, -7.5 to +9.2). A model's rewrite lowered a small model from 42.5% to between 29.2% and 37.5% (largest drop: adjusted p = 0.080). In SkillsBench itself, compact skills gained 19.0 points, standard 21.5, detailed 14.5, comprehensive 0.7 (5 tasks). | "Shortening agent skills leaves LLM agent cost unchanged" https://arxiv.org/abs/2607.03048 and SkillsBench https://arxiv.org/abs/2602.12670 | Medium to high |
| E08 | Measured. Ambiguous descriptions cut first-try accuracy by 25 to 30%, incomplete by 20 to 25%, contradictory by up to 40%. In a second study the average loss was 7.22 points and the largest 32.35. In a third, models rarely detected underspecified requests, and interaction raised performance by up to 74%. | https://arxiv.org/abs/2507.20439, Orchid https://arxiv.org/abs/2604.21505, Ambig-SWE https://arxiv.org/abs/2502.13069 | High for task descriptions, medium for standing rules |
| E10 | Measured. Over 90% of commonsense sentences with a modal such as "must" or "should" were judged obligations. The model order of strength was ought to, must, should, have to; the human order was must, ought to, should, have to. | "Deontological Keyword Bias" https://arxiv.org/abs/2506.11068 | Medium |
| E11 | Measured. Models can resolve an ambiguous reference or detect that it is ambiguous, but struggle to balance the two. Models of 7 to 8 billion parameters rarely noticed ambiguous plurals without being asked to look. | Correct-Detect https://arxiv.org/abs/2509.14456 and "Can LLMs Detect Ambiguous Plural Reference?" https://arxiv.org/abs/2510.04581 | Medium, low for instructions |
| E13 | Measured. 1,650 Claude Code sessions. File size (25 to 500 lines), position, file structure, and a conflicting rule had no detectable effect on following one trivial annotation rule. Compliance fell within a session (odds ratio 0.944 per function). | "Instruction Adherence in Coding Agent Configuration Files" https://arxiv.org/abs/2605.10039 | Medium to high for that rule |
| E19 | Measured. 19 models kept the order of probability words, with the widest spread for "possible". Among 924 people, readings matched the intended range 66% of the time with the number in brackets and 32% without. | https://arxiv.org/abs/2608.26327 and https://pmc.ncbi.nlm.nih.gov/articles/PMC6469752/ | Medium for models, high for people |
| E22 | Measured. Five models, four formats. No format had a reliable advantage, and the rate of following every rule reached zero by 80 rules in all of them. | "Prompt Design at Scale" https://arxiv.org/abs/2607.19257 | Medium |

## Vendor guidance

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E09a | Recommends. Say what to do instead of what not to do; give the reason; soften "CRITICAL: You MUST". | Anthropic, prompting best practices https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices | High that it says so |
| E09b | Recommends. Use one term throughout a skill; justify each paragraph's tokens. | Anthropic, skill best practices https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices | High that it says so |
| E09c | Recommends. Emphasis mostly makes Claude over-apply a rule; put a rule that cannot bend in a hook. | Claude Code best practices https://code.claude.com/docs/en/best-practices | High that it says so |
| E09d | Recommends. Contradictory or vague instructions are more damaging to GPT-5 than to other models. | OpenAI, GPT-5 prompting guide https://developers.openai.com/cookbook/examples/gpt-5/gpt-5_prompting_guide | High that it says so |
| E09e | Recommends. Be precise and direct, and define ambiguous terms. | Google, Gemini prompting strategies https://ai.google.dev/gemini-api/docs/prompting-strategies | High that it says so |

## Controlled language

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E12a | Standard. The rules cited by number: 1.3, 1.11, 2.1, 4.2, 4.5, 5.1, 5.2, 5.4. | ASD-STE100 Issue 9 https://www.asd-ste100.org/assets/files/ASD-STE100_ISSUE9.pdf | High |
| E12b | Measured on 130 engineering students. STE raised comprehension for the harder procedure, had no effect on the easier one, saved no time, and helped non-native readers most. It was not compared with good non-STE writing. | Holmback, Shubert, Spyridakis, CLAW 1996 https://mt-archive.net/90/CLAW-1996-Holmback.pdf | Medium (one study, old, people only) |

## Legal and accounting drafting

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E14 | Standard. "Must", "shall", and "is required" are unconditional. "Should" is presumptively mandatory. "May", "might", and "could" ask for consideration. For "should consider", only the considering is presumptively mandatory. | PCAOB Rule 3101 https://pcaobus.org/about/rules-rulemaking/rules/rule_3101 | High |
| E15 | Standard. MUST, SHOULD, and MAY are defined, and to be used with care and sparingly. Only the capitalized forms carry the meaning. | RFC 2119 https://www.rfc-editor.org/rfc/rfc2119 and RFC 8174 https://www.rfc-editor.org/rfc/rfc8174 | High |
| E16 | Recommends. One idea per sentence; subject, verb, object; avoid "should" and "ought to" as unclear obligations; say "and" or "or" in a list. Non-authoritative staff guidance. | IAASB staff, Drafting Principles and Guidelines https://ifacweb.blob.core.windows.net/publicfiles/2024-06/IAASB-Drafting-Principles-Guidelines.pdf | High that it says so |
| E17 | Recommends. State the effect before a long list of conditions (1.1.10). One complex idea may be best in one sentence (1.1.12). Avoid excessive emphasis (1.1.17). Prefer the positive, but a prohibition may be best negative (1.2.2, 1.2.3). No double negatives (1.2.5). Avoid "shall" (1.2.9). Weigh what a definition costs the reader (4.1.2), and put no rule in one (4.1.8). Define a key term up front (4.1.20). | UK Office of the Parliamentary Counsel, Drafting Guidance https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/666328/drafting_guidance_Dec_2017.pdf (the file served is dated December 2026) | High that it says so |
| E18 | Recommends. Use the same word over and over for the same thing; do not use one word in two senses; prefer the singular; "means" for complete definitions and "includes" for open ones; avoid provisos; prefer "shall". | US House Legislative Counsel, Manual on Drafting Style, 2022 https://legcounsel.house.gov/sites/evo-subsites/legcounsel-evo.house.gov/files/documents/ManualDraftStyle_2022.pdf | High that it says so |
| E20 | Measured on people. Center-embedded clauses lowered recall most and uncommon words next. Passive voice and nonstandard capitals made no measurable difference. Read as an abstract and a press release only. | Martínez, Mollica, Gibson, Cognition 2022 https://doi.org/10.1016/j.cognition.2022.105070 and https://www.eurekalert.org/news-releases/945642 | Medium to high |
| E21 | Measured on lawyers. They recalled legal style worse than plain style, and rated simplified contracts equally enforceable. | "Even lawyers do not like legalese", PNAS 2023 https://pmc.ncbi.nlm.nih.gov/articles/PMC10266064/ | High |

## Measured in this repository

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| M01 | Token counts of sentence pairs, in `topic.md`. Both tokenizers gave the same counts for the pairs shown. Length only. | Counted for this topic with `o200k_base` and `cl100k_base` | High for those tokenizers |
| M02 | The 33 before-and-after pairs of one pull request went from 2,108 to 2,661 tokens. 27 grew and 6 shrank. | Counted from https://github.com/cyber-uni/cyber-agentkit/pull/741 with `o200k_base` | High |
| R01 | The line explaining decision marks grew longer, and settled rules were left alone in 24 of 24 tidy runs, from 0 of 24. The new line also says more, so this is not a test of length alone. It was tuned on the same cases. | https://github.com/cyber-uni/cyber-agentkit/issues/826 and https://github.com/cyber-uni/cyber-agentkit/pull/832 | Medium |
| R02 | With two conflicting texts in view and nothing to say which wins, the agent stopped to ask in 9 of 10 runs, or followed the hinted text in 9 and 10 of 10. With labels it followed the project's text in 10 of 10. One model, Claude Sonnet 5.6. | [Recorded rounds](../../.agents/instruction-design/records/customization-conflict/README.md) | Medium |

## Looked for and not read

- A 2016 or later review of controlled language studies, on HAL: blocked by a bot check.
- The full text of the 2022 Cognition paper: blocked by a human check.
- No study testing STE, or any controlled language, on agents was found by search.
