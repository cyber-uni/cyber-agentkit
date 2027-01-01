# Evidence

Every source was opened and read on 2027-01-01. "Measured" means the source ran a study. "Recommends" means it gives advice or reports experience without published numbers. Confidence is in the claim as stated. None of the studies compares moving one rule from an instruction to a grader.

## Rule count and following

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E01 | Measured. 20 models, up to 500 keyword rules. The best reached 68% at 500, in three patterns of decline. | IFScale https://arxiv.org/abs/2507.11538 | High for keyword rules |
| E01 | Measured. 10 models, up to 10 text rules and 6 code rules. Following fell as the count rose. | "When Instructions Multiply" https://arxiv.org/abs/2509.21051 | High |
| E02 | Measured. Following was .96 with one rule. With 20, Claude Sonnet .604, Gemini .433, GPT-5-mini .200. Some rules conflict. | "Instruction Stacking Collapse" https://arxiv.org/abs/2608.02639 | Medium to high |
| E02 | Measured. Five models, four formats. The rate of replies meeting every rule was zero by 80 rules. | "Prompt Design at Scale" https://arxiv.org/abs/2607.19257 | High |
| E03 | Measured. 1,650 Claude Code sessions. File size from 25 to 500 lines had no detectable effect on one trivial rule. | https://arxiv.org/abs/2605.10039 | Medium to high for that rule |
| E03 | Measured. Task success on SWE-bench Verified was stable from 0 to 50 rules. | "Guardrails Beat Guidance" https://arxiv.org/abs/2604.11088 | Medium (task success, not compliance) |
| E04 | Measured. 2,053 real instructions: mean compliance 59.8%. 54.4% were followed in every applicable commit and 37.3% in none. 62.9% of the 6,552 checkable instructions could be made into scripts. | "Do They Do as They Are Told?" https://arxiv.org/abs/2611.13709 | Medium to high |
| E04 | Measured. 72.1 to 85.9% by model. Rules against the model's default were followed 3.6 to 7.4 points less. | Harness-IF https://arxiv.org/abs/2608.11727 | Medium to high |
| E04 | Measured. Only 12% of rules in the corpus oblige or forbid an action. | "Canaries in the Harness" https://arxiv.org/abs/2612.30697 | Medium |
| E05 | Measured. Loading skills on demand improves choosing among many skills and slightly raises latency. It helps with large skills and gains little for short ones that are always needed. | https://arxiv.org/abs/2609.35692 and "Skill Blocks" https://arxiv.org/abs/2608.14943 | Medium |

## Gates and scripts

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E06 | Measured. Compliance of 88.3% with executable checks, 67.0% with the prompt only, 50.3% with model reflection, on SWE-bench Lite. | ContextCov https://arxiv.org/abs/2603.00822 | High |
| E07 | Measured. Enforcement during the run: no violations in 104 runs. Without rules: 0.55, 0.21, and 0.31 of runs in three studies. Against prompted rules in the third: 17 points, p = 0.12. Prompting removed protected-file edits and not recursive deletes. Small: 8 to 18 tasks. | "Beyond Prompts: Runtime Contracts for Coding Agents" https://arxiv.org/abs/2611.19549 | Medium |
| E08 | Measured. The same policy text moved two vendors' models in opposite directions. A deterministic verifier removed 466 actions with no loss of needed ones. | SOCpilot https://arxiv.org/abs/2605.05501 | Medium (one case study) |
| E08 | Measured. A policy in the prompt cut violations from 95.3% to 40.7%, by model 25 to 85%, where the needed facts were hidden. | "Policy-Invisible Violations in LLM-Based Agents" https://arxiv.org/abs/2604.12177 | Medium to high |

## Independent review

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E09 | Measured. 17 designs, 7 models. Independent critics: +5.9 to 9.5 points on Terminal-Bench at 1.13 to 1.25 times the cost, +3.9 to 6.6 on SWE-bench at 1.00 to 1.04. Rejecting completion gates cost up to 1.76 times. Four critics: +3.1 points over one, at 1.33 times total cost. | "Rethinking Verification in Agent Harnesses" https://arxiv.org/abs/2610.34577 | High for task success |
| E10 | Measured. An independent policy verifier raised the rate of passing all four trials by 6 to 12 points across three agents, On GPT 5.4, the only model where both were run, it gained 12 points and a self-check with the same checklist gained 4. | PolicyGuard https://arxiv.org/abs/2606.29225 | Medium |
| E10 | Measured. Models did not improve their reasoning answers without outside feedback. | "Large Language Models Cannot Self-Correct Reasoning Yet" https://arxiv.org/abs/2310.01798 | Medium (older models) |
| E10 | Measured. Writing a run down once and checking eight policies against the note took 4.9 times fewer tokens than rereading it. | "Write Once, Check Many" https://arxiv.org/abs/2610.24483 | Medium |
| E11 | Measured. With the same evidence, stating explicit verdicts cut false accepts by 10.7 points in math, and by at most 3 points in another task. | "When Do Explicit Verifier Verdicts Help LLM Agents?" https://arxiv.org/abs/2612.19424 | Medium (not coding) |

## Reliability of graders

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E12 | Measured against an expert. Judging one criterion per call ranked first, by a margin that was not significant, for about three times the input tokens. Errors were nearly all false passes. | https://arxiv.org/abs/2612.24087 | Medium |
| E13 | Measured. Several rubrics in one call: small, mixed changes on deep research, and a large loss on agentic coding at four or five rubrics. | RuVerBench https://arxiv.org/abs/2606.29920 | High |
| E14 | Measured. A four-agent security reviewer labelled 48.5% of paired samples correctly and flagged about 85% of fixed functions. | MultiVer https://arxiv.org/abs/2602.17875 | High for that task |
| E15 | Measured. Two models agree about 60% of the time when both are wrong. | "Correlated Errors in Large Language Models" https://arxiv.org/abs/2506.07962 | High |
| E15 | Measured. Combining several reviews raised code review F1 by up to 43.67%. | SWR-Bench https://arxiv.org/abs/2509.01494 | Medium |

## Vendor guidance

| Id | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E16 | Recommends. A separate call per consideration. | Anthropic, Building effective agents https://www.anthropic.com/engineering/building-effective-agents | High that it says so |
| E16 | Recommends. An isolated judge per dimension, an "Unknown" answer, calibration with people, and nothing graded that the task leaves unclear. | Anthropic, Demystifying evals https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | High that it says so |
| E16 | Reports. Several judges were tried, and one call with one prompt was the most consistent. | Anthropic, Multi-agent research system https://www.anthropic.com/engineering/multi-agent-research-system | High that it says so |
| E16 | Reports. Agents praise their own work. A separate evaluator is still generous but easier to tune. It is worth its cost only beyond what the model does reliably alone. | Anthropic, Harness design https://www.anthropic.com/engineering/harness-design-long-running-apps | High that it says so |
| E17 | Recommends. A rule that cannot bend belongs in a hook or a deny rule. Running out of context is rarely the problem now. A fresh reviewer helps because it has not seen the reasoning. | Claude Code best practices https://code.claude.com/docs/en/best-practices | High that it says so |
| E17 | Price list. Cache writes cost 1.25 times the input price, cache reads 0.1 times. The row read shows $1 input and $5 output. | Claude prompt caching https://platform.claude.com/docs/en/build-with-claude/prompt-caching | High |
