# Instruction wording

## Last updated

January 2027

## Question

Which sentence forms and word choices let an agent instruction carry the same meaning in fewer tokens, which keep it from being misread or skipped, where does ASD-STE100 (Simplified Technical English) help agents, and what do legal and accounting drafting offer?

## Verdict

Wording changes how often an agent follows a rule, but the effect depends on the model. The one study that varies only the wording of a coding-agent rule found that "if you do X, do Y" was followed less often than a direct command wherever style made a difference, and that "never X without Y" fell to 17.3% on Claude Sonnet 5 against 71.6% for the direct command (E01). A small replication on Claude Haiku 5.5 found no effect (E02). No other rule below has a direct test on agent instructions of that kind. They rest on neighbouring studies, on studies of human readers, or on vendor advice, and each says which.

Tokens are saved by removing whole phrases, sentences, and rules, not by removing small words. Dropping articles saves about two tokens in a short sentence and lowered accuracy slightly on most small models tested (E05, M01). A shorter instruction file also saves less than it seems: shortening skills by up to 54% left the cost per task the same or slightly higher, because the skill is a small, mostly cached part of what the agent reads (E07). Clarity usually costs tokens: the 33 clarity rewrites of one pull request made their statements 26% longer in total (M02).

STE helps where it fixes meaning: one term per item, one instruction per sentence, commands in the active voice, and no dropped words. Its limits were set for human readers, and no study was found that tests STE on agents. The fixed dictionary, the 20-word limit, and the rule to put a condition first have no support for agents, and the last one runs against E01.

Law and accounting offer a small set of devices worth borrowing: defined terms, one word per level of obligation, the same word for the same thing, and lists that say "all" or "any". Their hard-to-read habits are separate from those devices. In studies of human readers the worst habit was a definition placed in the middle of a sentence, and lawyers rated simplified contracts as equally enforceable (E20, E21).

## Rules worth adopting

Confidence is in the rule as advice for agent instructions. "Basis" says what kind of evidence it is: **study** (measured on language models), **human** (measured on people), **vendor** (recommended by a model vendor), **drafting** (a legal, accounting, or STE drafting standard), **inference** (ours).

| Id | Rule | Confidence | Basis |
| --- | --- | --- | --- |
| W1 | Write a direct command that names the action and its object, and put the scope in the object: "Run the tests before each commit that touches `src`." Keep "if" or "when" for a real branch. | Medium | study (E01), against it E02, E12a |
| W2 | Replace "never X without Y" with the action wanted: "Do Y before X." | Medium | study (E01), against it E02 |
| W3 | State what to do. Use a plain "do not" for a true boundary, such as an action the agent must not take. | Low to medium | vendor (E09a), drafting (E17); studies conflict (E03, E04) |
| W4 | Put one behavior in one rule, and one instruction in one sentence. | Medium | drafting (E12a, E16, E17), inference |
| W5 | Use one term for one thing, and define it once, before or where it is first used. Everywhere else, use the term. | Medium | drafting (E12a, E16, E17, E18), vendor (E09b) |
| W6 | Name the thing when "it", "this", or "another" could point to two things. | Low to medium | study nearby (E11), inference |
| W7 | To save tokens, cut whole phrases, sentences, and rules that change nothing. Keep articles and other small words. | Medium | study (E05, E06, E07), drafting (E12a) |
| W8 | Use one word for each level of obligation, and say once what each means. Do not rely on a model to hear "should" as weaker than "must". | Low to medium | study nearby (E10), drafting (E14, E15) |
| W9 | Do not add capitals or "IMPORTANT" to fix a rule that is missed. | Medium | vendor (E09c), drafting (E15, E17) |
| W10 | Remove contradictions, or say which rule wins. | Medium | study (E08), vendor (E09d), our own runs (R02), against it E13 |
| W11 | Do not put a definition or a long condition inside a sentence. Give it its own sentence. | Low for agents, high for people | human (E20), drafting (E16, E17) |
| W12 | Give a number or a test instead of a word of degree such as "large" or "likely". | Low to medium | study nearby (E19), human (E19) |
| W13 | Give the reason when the agent must judge cases the rule does not name. Do not expect a reason to raise compliance with a mechanical rule. | Low to medium | vendor (E09a), against it E01 |
| W14 | Re-run the evals of a working instruction after rewording it. Do not have a model rewrite it only to save tokens. | Medium | study (E07) |

## Where STE100 helps agents

| STE rule | For agents | Why |
| --- | --- | --- |
| One technical noun per item (1.11), and approved words only in their approved meaning (1.3) | Adopt the idea, not the dictionary | Same as W5. Agents know far more than the dictionary's words, and no evidence was found that a small vocabulary helps them. |
| Nouns of at most three words (2.1) | Useful guide | A longer noun string hides which word modifies which. Inference. |
| Active voice, and commands in the imperative | Adopt | Saves tokens (M01) and names the actor. On people, passive voice alone did no harm (E20). |
| Do not omit words to shorten a sentence (4.2), and use articles (4.5) | Adopt | Agrees with E05. |
| One instruction per sentence (5.2) | Adopt | Same as W4. |
| At most 20 words per sentence (5.1) | Use as a prompt to look, not a limit | No study on agents was found. In our own runs a longer line beat a shorter one (R01). |
| A condition the reader must know first comes first (5.4) | Do not adopt as a default | E01 found opening conditions followed less often. UK drafting guidance also puts the effect before a long list of conditions (E17). |

STE's own evidence is about people. In the 1996 study, it helped readers of the harder of two procedures and made no difference for the easier one, and the comparison was with ordinary text, not with good plain writing (E12b).

## What law and accounting offer

| Borrow: removes ambiguity | Leave: makes text hard to read |
| --- | --- |
| A defined term, used the same way each time | A definition set inside the sentence that uses it |
| A fixed word for each level of duty (PCAOB Rule 3101, RFC 2119) | "Shall" used for several jobs |
| "Means" for a closed definition, "includes" for an open one | Old or rare words where a common one exists |
| A list that says whether all or any of its items apply | Exceptions attached by "provided that" |
| The singular, so that one rule is about one thing | Chains of cross-references |
| One idea per sentence | Capitals for weight |

Two cautions come from the drafters themselves. A definition has a price, since the reader has to put the meaning back together (E17). And a rule placed inside a definition is easily missed, so a definition should only define.

## Confidence

Medium for W1, W2, W4, W5, W7, W9, W10, and W14. Lower for the rest. One wording study carries W1 and W2, and it tests one policy with one sentence per style.

## Strongest support

- The wording study: one rule, four styles, 86 tasks, four agent and model pairs (E01). https://arxiv.org/abs/2611.04367
- Shortening agent skills: 40 tasks, ten conditions, no cost saving, and lower success after a model rewrote the skill for a small model (E07). https://arxiv.org/abs/2607.03048
- Contradictory task descriptions lowered code accuracy by up to 40% (E08). https://arxiv.org/abs/2507.20439
- Lawyers understood plain contracts better and rated them equally enforceable (E21). https://pmc.ncbi.nlm.nih.gov/articles/PMC10266064/

## Strongest counterevidence

- Haiku 5.5 showed no wording effect in eight runs per style (E02), so W1 and W2 may not hold for small models, or the sample was too small to show it.
- In 5,000 runs on SWE-bench Verified, the individual rules that helped were all prohibitions and the ones that hurt were all positive directions (E03). That is the opposite of the usual vendor advice behind W3. It measures whether the task succeeded, not whether the rule was followed.
- In 1,650 Claude Code sessions, file size, rule position, file structure, and conflicting rules had no detectable effect on one simple rule (E13). That speaks against expecting much from W7 or W10 for a rule that easy.
- UK drafting guidance says one complex idea is sometimes best in a single sentence (E17), against a mechanical reading of W4.

## Not supported

- That STE improves how agents follow instructions. No study was found that tests it.
- That a shorter skill lowers the cost of a task (E07 found it did not).
- That Markdown, tables, or plain text differ reliably in how well rules are followed. A study of four formats found no dependable advantage (E22).
- That positive wording always beats negative wording. The studies conflict (E01, E03, E04).

## Thin evidence

- W5 and W6 have no direct test on agent instructions. The evidence is that models handle ambiguous references badly in other tasks.
- W8: the study of "must" and "should" measures how models judge sentences, not whether they obey them.
- The token counts here use OpenAI tokenizers. Claude's tokenizer is not public, so the sizes may differ. The direction should not.
- The Cognition 2022 paper on legal language was read as an abstract and a university press release, because the full text was not open.

## Recheck triggers

- A second wording study with several rules, or several sentences per style.
- A test of a controlled language, STE or another, on agents.
- A new model generation, since the best style already differs between models.
- Our own `instruction compare` runs on W1 or W2.
