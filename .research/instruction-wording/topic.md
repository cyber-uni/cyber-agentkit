# Instruction wording (January 2027)

## Question

Which sentence forms and word choices make an agent instruction cheap to read and hard to misread, and which of the rules found in Simplified Technical English, plain-language, legal, and accounting drafting carry over to agents?

Asked in [cyber-agentkit#683](https://github.com/cyber-uni/cyber-agentkit/issues/683).

## Scope

In scope: the wording of one instruction or rule. Evidence of four kinds: studies on language models, studies on human readers, vendor guidance, and drafting standards.

Out of scope: the structure of instruction files (see [skill-instruction-language-prior-art](../skill-instruction-language-prior-art/conclusion.md)), what makes a skill load (see [agent-instruction-skill-trigger](../agent-instruction-skill-trigger/conclusion.md)), and whether a rule should be in the instruction at all. Applying the rules to a tool is also out of scope.

## How it was done

Every source in `evidence.md` was opened and read on 2027-01-01. For the long papers that means the abstract, the results used here, and the limits. Claims from search results alone were left out. For each rule a source against it was looked for.

Two small measurements were made for this topic (M01, M02), by counting tokens with the `o200k_base` and `cl100k_base` tokenizers. They cost nothing and measure length only, not behavior. No agent runs were made.

## Findings

### Which forms are followed less often

The closest study gives agents one policy, adding a `# @tracked` comment to certain functions, in four styles (E01).

| Style | Form | Opus 5 | Sonnet 5 | gpt-oss-120b |
| --- | --- | --- | --- | --- |
| Prescriptive | Do X | 78.0% | 71.6% | 6.7% |
| Explanatory | Do X, because Y | 77.2% | 49.4% | 20.4% |
| Conditional | If you do Z, do X | 64.2% | 35.6% | 0.8% |
| Prohibitive | Never Z without X | 70.7% | 17.3% | 0.4% |

Three things follow. The conditional form lost to the direct and the explained command in every pair with a significant effect. The best style differed by model. And the model mattered more than the style: a weak model followed no style well. A fourth model, Qwen3-Coder-Next, was near zero throughout and showed no significant difference.

The study has one sentence per style, so it cannot separate the style from that sentence. It also tests one simple, unusual rule. A linter built from this study ran its own check on Haiku 5.5 and found 4, 5, and 5 of 8, which is no effect (E02).

Our reading: a rule that opens with "if" asks the agent to notice the case first, and the case may pass unnoticed. Folding the scope into the object ("each function you add") keeps the action in front. That is an inference. It does not apply to a true branch, where the agent has to do one of two things.

### Positive or negative

The evidence conflicts, and part of the conflict is that the studies measure different things.

- Vendor: Anthropic advises telling Claude what to do instead of what not to do (E09a).
- Against it: across 5,000 Claude Code runs, each rule that helped on its own was a prohibition such as "do not refactor unrelated code", and each rule that hurt was a positive direction such as "follow code style" (E03). Only one rule was significant alone (p = 0.016), on 35 tasks, and the authors say it would not survive correction. Random rules helped as much as curated ones.
- For it: when a word was strongly suggested by the context, a small model told not to use it used it far more often (E04). This was one model of 7 billion parameters.
- Older models did worse on negated prompts as they grew (E04). Those models predate current ones.

"Do not refactor unrelated code" and "never commit without tests" are different forms. The first draws a boundary around an action. The second hides a wanted action inside a double negative. W2 removes the second form and W3 keeps the first. UK drafting guidance draws the same line: it prefers the positive, allows that a prohibition may be best in the negative, and warns against double negatives (E17).

### What costs and saves tokens

M01 counted tokens for pairs of sentences with the same meaning.

| Change | Before | After | Tokens |
| --- | --- | --- | --- |
| Drop a wind-up | It is important to make sure that you always run the tests before you commit. | Run the tests before you commit. | 16 to 7 |
| Drop emphasis | CRITICAL: You MUST ALWAYS run the tests before you commit. | Run the tests before you commit. | 13 to 7 |
| Active for passive | The file must be read by the agent before it is edited. | Read the file before you edit it. | 13 to 8 |
| Verb for a noun phrase | Perform a verification of the links in the file. | Verify the links in the file. | 10 to 7 |
| Command for "you should" | You should run the tests before you commit. | Run the tests before you commit. | 9 to 7 |
| "To" for "in order to" | Read the log in order to find the error. | Read the log to find the error. | 10 to 8 |
| Drop the articles | Read the file before you edit the section. | Read file before you edit section. | 9 to 7 |
| Name the thing | Move the section, then check the file and format it. | Move the section, then check the file and format the file. | 12 to 13 |
| Direct for "never without" | Never commit without running the tests. | Run the tests before each commit. | 7 to 7 |
| List for a joined sentence | Before you commit, run the tests, the linter, and the type check, and write a changeset. | The same four actions as a list | 23 to 27 |
| Add a reason | Write no ellipses. | Write no ellipses, because a speech engine reads the reply. | 6 to 14 |

Defining a 12-word phrase once and citing it three times took 29 tokens against 45 for repeating it. So W1, W2, W5, and W9 cost nothing or save tokens. W6 costs one token. Dropping articles saves as little as dropping "you should", and it is the only saving in the table that removes words the sentence needs.

Studies of removed words agree. On small models, removing stopwords lowered multiple-choice accuracy clearly (Llama 3 8B from .430 to .365), and removing only articles lowered it slightly (.415), with one model showing no loss (E05). A compression study kept text similarity above 0.9 while removing 29.6% of tokens, but similarity is not accuracy, and its aggressive setting failed on commonsense reasoning (E06).

The saving is also smaller than it looks in an agent run. E07 shortened skills by up to 54% and the cost per task did not fall. Keeping a subset of the original sentences kept the success rate (+1.7 points, interval -7.5 to +9.2). Having a model rewrite the skill lowered a small model's success from 42.5% to between 29.2% and 37.5%. The largest of those drops had an adjusted p of 0.080, so it is a strong hint, not proof. SkillsBench found that compact and standard skills helped more than detailed ones, and that the few comprehensive ones barely helped (E07).

Clarity often costs tokens. M02 counted the 33 before-and-after pairs of [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741): 2,108 tokens before and 2,661 after. 27 grew and 6 shrank. They are spec statements, not agent instructions, and some gained detail.

### Ambiguity and contradiction

Code models given unclear task descriptions lost accuracy: 25 to 30% for ambiguous ones and up to 40% for contradictory ones in one study (E08). Another, with ambiguity added at the level of words, syntax, and meaning, found an average loss of 7.22 points and at most 32.35 (E08). Agents also rarely notice that a request is underspecified (E08), so the writer cannot count on a question back.

These studies change the task, not a standing rule, so they show the harm of an unclear request. For standing rules the evidence is mixed. OpenAI says contradictory or vague instructions hurt GPT-5 more than other models (E09d). In our own runs, two conflicting texts with nothing to say which wins made the agent stop and ask in 9 of 10 runs, or follow the wrong text in 9 or 10 of 10 when a hint pointed to it. A label saying whose rule it was settled it in 10 of 10 (R02). Against this, a large study of Claude Code found no detectable effect of a conflicting rule on one trivial annotation rule (E13).

On pronouns, models asked to resolve an ambiguous reference could be steered to answer or to notice the ambiguity, but struggled to do both (E11). No study on pronouns in instructions was found, so W6 is an inference with a small cost.

### Words of obligation and degree

Models shown sentences with "must", "should", "ought to", or "have to" judged over 90% of them to be obligations, including ones that people did not (E10). Their order of strength also differed from the human order in the same paper: "ought to" came above "must". So a model may hear a recommendation as a duty. This measures judgement, not obedience.

The drafting standards do not agree on the words, only on the method: choose one word per level and define it.

- PCAOB Rule 3101: "must", "shall", and "is required" are unconditional. "Should" is presumed mandatory, and a departure has to be justified. "May", "might", and "could" ask only for consideration (E14).
- RFC 2119 defines MUST, SHOULD, and MAY, and asks that they be used with care and sparingly. RFC 8174 adds that only the capitalized words carry the defined meaning (E15).
- The IAASB staff guidelines avoid "should" and "ought to", since the obligation they imply is unclear (E16).
- The US House manual prefers "shall". UK guidance avoids "shall" (E17, E18).

An agent instruction already has a shorter form for the top level: the bare command. Our inference is that two levels are enough for most files, a command and a "should" or "prefer" that says when to depart from it.

For degree, 19 models kept the order of words such as "likely" and "possible", but varied in the number they attached (E19). People vary too: with the number printed beside the word, 66% of readings matched the intended range, against 32% without (E19).

### Emphasis and reasons

Anthropic's Claude Code guide says current models follow a plainly worded line, and that piled-on emphasis mostly makes Claude over-apply the rule. A rule that cannot bend belongs in a hook (E09c). This is vendor advice with no published numbers.

Anthropic also advises giving the reason, so that Claude can generalize from it (E09a). The wording study found no gain from a reason on Opus 5, a loss on Sonnet 5, and a gain on gpt-oss-120b (E01). Both can be true: the tested rule was mechanical, and a reason helps where a case needs judging. W13 states that split, which is an inference.

### STE and controlled language

The rules used here are from ASD-STE100 Issue 9 (E12a). The best-known test, from 1996, gave 130 engineering students two maintenance procedures. STE raised comprehension for the harder procedure and not for the easier one, saved no time, and helped non-native readers most (E12b). The authors point out that it was not compared with good technical writing that is not STE.

So its evidence is for hard text read by people, many of them reading in a second language. An agent has neither a small vocabulary nor trouble with English grammar. What it shares with those readers is the cost of a sentence with two readings, and those are the STE rules to keep.

The example in the issue shows the gap. "Make sure it is handled before you go on" breaks no limit on sentence length, and its words are simple. It fails W6 ("it"), W12 ("handled" has no test), and W1 (no action named). Limits on words and length do not catch that.

### Legal and accounting drafting

The issue asks to separate what removes ambiguity from what makes the text hard to read. The sources allow that.

Devices that remove ambiguity, with who states them:

- Use the same word for the same thing, and never one word in two senses: House manual, UK guidance (E17, E18), STE (E12a), Anthropic (E09b).
- Define a term, and say "means" when the definition is complete and "includes" when it is not: House manual (E18).
- Say whether a list needs all its items or any of them: IAASB, UK guidance (E16, E17).
- Use a fixed word for each level of duty: PCAOB, RFC 2119 (E14, E15).
- State one idea per sentence, subject first, then verb, then object: IAASB, UK guidance (E16, E17).

Habits that make the text hard:

- Center-embedding, a definition or condition set between the subject and its verb. It lowered recall most in a study with 184 people. Uncommon words came next. Passive voice and odd capitals made no measurable difference (E20).
- Lawyers have the same trouble with it, and rated simplified contracts as equally enforceable (E21). So the hard form is not the price of precision.
- Exceptions by "provided that", and long chains of cross-references, which the drafting guides warn against (E17, E18).

The plain-language guides and the legal guides agree with each other. The hard style is what drafters are told to avoid, not what they recommend.

No study was found that tests center-embedding on agents. W11 costs nothing to follow, so it is kept at low confidence.

One limit applies to all of this. A legal text can count on a reader who looks up the definition. An agent that loads one section may never see a definition kept elsewhere. W5 therefore says to define a term where it is first used.

## What the rules could mean for tooling

These are notes for the instruction language work, not decisions.

- A script could flag candidates for W1 (a rule that opens with "if"), W2 ("never ... without"), W9 (capitals, "IMPORTANT"), and W12 (a list of degree words). Each needs a reader to confirm it, since each has honest uses. The linter in E02 already does the first two.
- W4, W5, W6, W10, and W11 need a reader.
- W7 and W14 need evals: remove the line, or reword it, and compare.

## What would change the answer

A wording study with several rules would either confirm W1 and W2 or show that they belong to one sentence. That is the cheapest gap to close here with `instruction compare`: the same rule in the direct and the conditional form, on two models, with five runs each.
