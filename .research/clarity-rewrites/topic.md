# Clarity rewrites (January 2027)

## Question

Which kinds of clarity rewrite do reviews in this repository keep making, and what short set of rules do they come down to?

Asked in [cyber-agentkit#745](https://github.com/cyber-uni/cyber-agentkit/issues/745), which asks for a running record.

## How it was gathered

The descriptions of the repository's 590 merged pull requests were searched on 2027-01-01 for before-and-after pairs and for words such as "reworded" and "reads two ways". The pairs below come from those descriptions. Two pull requests list clarity rewrites as such: [cyber-agentkit#735](https://github.com/cyber-uni/cyber-agentkit/pull/735) (14) and [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741) (33). Three others hold a few.

A rewrite counts here when it makes the text clearer and leaves what it asks unchanged. K14 is an exception: the instruction and the eval disagreed, so the rewrite also settled which was meant. It is kept because an "or" that should be "and" is a common slip.

Each entry is the clearest example of its kind, not every rewrite. "Before" and "After" are copied from the pull request, except that trailing use case numbers are dropped and "..." marks a cut. In the entries from [cyber-agentkit#735](https://github.com/cyber-uni/cyber-agentkit/pull/735), they are the pull request's own description of the change, not the full text of the rules. Ids such as R12 belong to the spec that was edited.

## The record

### K1: One behavior per rule

- **Rule:** C1
- **From:** [cyber-agentkit#735](https://github.com/cyber-uni/cyber-agentkit/pull/735)
- **Before:** R171 held what an annotation comment is, where it sits, the one-comment form, key order, text after `-->`, and what a comment after body text is.
- **After:** R171 says only "Composition takes a section's annotation comments (R193) and its merge marker from its heading run (R192) and from nowhere else". The form is R190, text after `-->` is R191, the heading run is R192, and the annotation comment is R193.
- **Why:** One rule held about six behaviors, so a test or a review finding could not say which one it meant.
- **Also seen:** R190 in the same pull request.

### K2: Define a term once and cite it

- **Rule:** C2
- **From:** [cyber-agentkit#735](https://github.com/cyber-uni/cyber-agentkit/pull/735)
- **Before:** seven rules each restated which comments sit under the heading, such as "with only blank lines between the heading and the first of them".
- **After:** R192 defines it once ("the comments under its heading as the instruction parser reads them …"), and the others cite "heading run (R192)".
- **Why:** A definition copied into seven rules drifts.
- **Also seen:** R193 and R183 in the same pull request; R59, R12, R20, R21, and UC2.6 in [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741).

### K3: Cite instead of restating

- **Rule:** C2
- **From:** [cyber-agentkit#735](https://github.com/cyber-uni/cyber-agentkit/pull/735)
- **Before:** R173 said the section "writes its annotation comments on the first non-blank line after its heading, one blank line between", and R180 repeated the key order.
- **After:** R173 says "writes its annotation comments as R190 says", and R180 says "as R190 says, or as R191 says when it applies".
- **Why:** The written form is stated once.
- **Also seen:** R172, R182, R184, R187, and R181 in the same pull request.

### K4: Fold a rule that adds nothing into its parent

- **Rule:** C8
- **From:** [cyber-agentkit#735](https://github.com/cyber-uni/cyber-agentkit/pull/735)
- **Before:** R188 restated a consequence of R187 (a section holding only an indented marker is not empty), and R189 was a "known limit" with no goal of its own.
- **After:** both are retired, and their content is one clause of R187 and R190.
- **Why:** Neither rule stated anything its parent did not.

### K5: Describe the outcome, not the literal syntax

- **Rule:** C3
- **From:** [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741)
- **Before:** A comment is an annotation only when its text starts with the lowercase word `ail` and a space; a comment without the tag, whatever keys it holds, leaves the model as if the comment were absent.
- **After:** A comment is an annotation only when it carries the language's tag; a comment without the tag, and the keys it holds, leaves the model as if the comment were absent.
- **Why:** The tag's spelling belongs to the design. The rule keeps what a reader must decide.
- **Also seen:** R33, R52, R34, R19, K2, K16, K13, R44, R53, R36, R38, and R40 in the same pull request.

### K6: State the outcome, not a message's wording

- **Rule:** C3
- **From:** [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741)
- **Before:** The check reports an edge whose address matches more than one section as a failing problem, and its message lists the full id path of each match.
- **After:** The check reports an edge whose address matches more than one section as a failing problem, and the report lists each match's full id path.
- **Why:** "Its message lists" tied the rule to one field of the output.

### K7: State the goal, not the command

- **Rule:** C3
- **From:** [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741)
- **Before:** Print the section of an opted-in file that declares a given id
- **After:** Get the text of the one section or entry of an opted-in file that an address names
- **Why:** The goal repeated the name of the command. It now says what the person wants.

### K8: Say what the reader gets

- **Rule:** C3
- **From:** [cyber-agentkit#735](https://github.com/cyber-uni/cyber-agentkit/pull/735)
- **Before:** it listed syntax: a comment that "spans more than one line, follows body text, is indented four spaces or more, or is a comment without the tag with no annotation after it".
- **After:** it says what the reader gets: "each section of a layered reference keeps its id and its other annotations", and cites R183 for which comments count.
- **Why:** The outcome can be checked, and a syntax list goes stale.

### K9: State one outcome

- **Rule:** C1
- **From:** [cyber-agentkit#735](https://github.com/cyber-uni/cyber-agentkit/pull/735)
- **Before:** "a name is answered with the document its contributions compose, and anyone can see why".
- **After:** "a name is answered with the document its contributions compose, with a trace of why".
- **Why:** The old title joined two outcomes with "and".

### K10: No reading that seems to need both

- **Rule:** C4
- **From:** [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741), as [cyber-agentkit#745](https://github.com/cyber-uni/cyber-agentkit/issues/745) words it
- **Before:** an annotation that gives it an `id` and `depends`
- **After:** carries an annotation, from which it takes its `id` and `depends`
- **Why:** The old text reads as if an entry needs both keys.

### K11: No sentence that reads two ways

- **Rule:** C4
- **From:** [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741)
- **Before:** The check reports each problem with where in the file it is, which section it belongs to (or that it belongs to the whole file), and whether it fails the check or only warns, and gives the report also when the check fails.
- **After:** The check reports each problem, failing, warning, and informational alike, with the line of the file it is on, which section it belongs to (or that it belongs to the whole file), and whether it fails the check or only warns, and it gives this report whether the check passes or fails.
- **Why:** "Gives the report also when the check fails" could mean only on failure.

### K12: Name the thing meant

- **Rule:** C4
- **From:** [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741)
- **Before:** Front matter with no keys at all (an empty block, `---` then `---`) holds no key other than a record key (K11), so it counts as no front matter, and the comment form opts the file in, in both readers.
- **After:** Front matter with no keys at all (an empty block, `---` then `---`) holds no key other than a record key (K11), so it counts as no front matter, and the comment form opts the file in, both for the instruction reader and for the reader of a reference's composed front matter that a skill test run uses.
- **Why:** A reader of the rule alone could not tell which "both readers" were meant.
- **Also seen:** R178 and R190 in [cyber-agentkit#735](https://github.com/cyber-uni/cyber-agentkit/pull/735).

### K13: Replace "another" when it has two antecedents

- **Rule:** C4
- **From:** [cyber-agentkit#782](https://github.com/cyber-uni/cyber-agentkit/pull/782)
- **Before:** annotates another, with an id a lower section already declares
- **After:** annotates a lower section with an id another lower section declares
- **Why:** "Another" could mean a layer or a section.

### K14: Say whether all or any must hold

- **Rule:** C4
- **From:** [cyber-agentkit#494](https://github.com/cyber-uni/cyber-agentkit/pull/494)
- **Before:** the `Test budget:` line **or** the reason
- **After:** the `Test budget:` line as printed, and the reason `test` did not run
- **Why:** The eval asked for both, and the instruction said "or". The case passed 2 of 3 runs before and 3 of 3 after.
- **Also seen:** "Against the test budget" became a rule that both the cost and the run count must fit, in [cyber-agentkit#400](https://github.com/cyber-uni/cyber-agentkit/pull/400).

### K15: Fix grammar that changes the reading

- **Rule:** C4
- **From:** [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741)
- **Before:** In the always-loaded profile, the address leaves out a namespace and more than one section matches, and it equals none's full id path: nothing is found, the tool is told the address is ambiguous, and it gets the full id of each match, namespace included.
- **After:** In the always-loaded profile, the address leaves out a namespace and more than one section matches, and it equals no section's full id path: nothing is found, the tool is told the address is ambiguous, and it gets the full id of each match, namespace included.
- **Why:** "Equals none's full id path" is hard to parse.
- **Also seen:** R43 in the same pull request.

### K16: Define a term by what it is, not by a list

- **Rule:** C5
- **From:** [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741)
- **Before:** **warning**: a problem that is not failing: those R11, R12, R13, R20, and R21 say, a section that declares more than one id, and text after an annotation.
- **After:** **warning**: any other problem: it is reported and does not make the check fail (R3), such as a section that declares more than one id, whose ids after the first are not taken, or text on an annotation's line after the annotation ends, which is not read. R11, R12, R13, R16, R20, R21, and R26 give examples.
- **Why:** The list said which problems warn, not what a warning is.
- **Also seen:** K1 of the same spec in the same pull request.

### K17: Name the one case instead of "such as"

- **Rule:** C6
- **From:** [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741)
- **Before:** **informational**: a warning that notes what the tool did and asks nothing of the author, such as a trailing managed region left out of the last section's range. It is reported among the warnings and fails nothing.
- **After:** **informational**: a warning that notes what the tool did and asks nothing of the author. There is one: a trailing managed region left out of the last section's range (instruction-model R40). It is reported among the warnings and fails nothing.
- **Why:** "Such as" suggested several problems. There is one.
- **Also seen:** R16 of the same spec in the same pull request.

### K18: State an exception as what happens

- **Rule:** C7
- **From:** [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741)
- **Before:** The published JSON Schema describes an entry, its id, its edges and its source range, and validates every model with entries; a model valid before stays valid, except for the rename of R60.
- **After:** The published JSON Schema describes an entry, its id, its edges and its source range, and validates every model with entries; a model valid before stays valid, with two exceptions: a model written before the field rename of R60 no longer validates, and a file that opted in only through an untagged form (R53) no longer gives a model.
- **Why:** The exception cited another rule and left the reader to work out the effect.
- **Also seen:** R40 in the same pull request.

### K19: Cite a rule only for what it covers

- **Rule:** C7
- **From:** [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741)
- **Before:** The check fails an edge from an entry that resolves nothing or is ambiguous, as it does for an edge from a section.
- **After:** The check fails an edge from an entry that R29 or R14 would fail from a section. It also fails an edge, from either, that is ambiguous with an entry among its matches (instruction-model K6, R57). A reference edge (instruction-model R14) from an entry goes unchecked and fails nothing, as N4 says.
- **Why:** The earlier citation stood beside a case the cited rule does not cover.

### K20: No stale names

- **Rule:** C8
- **From:** [cyber-agentkit#741](https://github.com/cyber-uni/cyber-agentkit/pull/741)
- **Before:** A tool that is not part of the language writes its own keys with its name in front, such as `sdd.state` or `sdd.from`.
- **After:** A tool that is not part of the language writes its own keys with its name in front, such as `sdd.from` or `sdd.why`.
- **Why:** The example used a key that the tool no longer writes.
- **Also seen:** K14 in the same pull request.

### K21: Keep history out of the statement

- **Rule:** C8
- **From:** [cyber-agentkit#735](https://github.com/cyber-uni/cyber-agentkit/pull/735)
- **Before:** statements carried long parentheses with revisions, commit hashes and earlier wordings.
- **After:** each carries a short source tag, and the history sits in the spec's record file.
- **Why:** The statement reads as an instruction alone.

## Measured results on wording in this repository

Most entries above were judged by a reader, not measured. These were measured with evals. The first three also changed what the instruction says, so they show the effect of a missing or vague point, not of wording alone.

| Change | Before | After | Source |
| --- | --- | --- | --- |
| "Or" became "and" (K14) | 2 of 3 runs | 3 of 3 | [cyber-agentkit#494](https://github.com/cyber-uni/cyber-agentkit/pull/494) |
| "Name the result in the user's words, not the file it lands in, unless the user would type it" added, with a second change | 0 of 3 runs | 3 of 3 | [cyber-agentkit#836](https://github.com/cyber-uni/cyber-agentkit/pull/836) |
| The line explaining decision marks says what to do when asked to edit | Settled rules left alone in 0 of 24 runs | 24 of 24 | [cyber-agentkit#832](https://github.com/cyber-uni/cyber-agentkit/pull/832) |
| Two other wordings of the line that reports the autonomy level | 6 of 6 | 6 of 6 and 5 of 6, so neither was used | [cyber-agentkit#282](https://github.com/cyber-uni/cyber-agentkit/pull/282) |

The last row matters as much as the others: a rewrite that reads better does not always work better.

## How to add an entry

1. Add an entry when a review makes a clarity rewrite of a kind that is not here. For a known kind, add the pull request to "Also seen".
2. Copy the before and after text, and give the reason in one sentence.
3. If it fits no rule in `conclusion.md`, propose one there. Do not stretch a rule to cover it.
4. Record the addition in `changes.md`.
