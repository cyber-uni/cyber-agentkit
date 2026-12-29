---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.skill-enhance: ../../../../skills/skill/references/enhance.md
---

# skill-design/enhance — an author gets suggestions to improve a skill that passes, and applies only the ones they accept

Part of [skill-design](../README.md). Its What, non-goals, key terms, actors, every-command criteria, and aspect
contract apply here; IDs are shared across the parent and its children.

## Use cases

### **UC5** — Suggest enhancements to a skill (A5, A12)

<!-- ail sdd.from: skill-enhance -->

(derived)

- **Trigger:** the skill passes `check`, and the author wants to know what could make it better. They may have evidence
  from using it, such as a run that went wrong or a correction they made, or a request of their own.
- **Entry points:** skill (primary): `/skill enhance [skill] [prompt]`.
- **Inputs:** the skill; an optional prompt, which is a focus ("make it safer"), a request ("also draft the changelog
  entry"), or a pointer to evidence; evidence of use, the current session by default; the selected implementation for
  each aspect.
- **Success:** `/skill` reviews the skill against every aspect, and against the evidence and the prompt when there are
  any. It offers each suggestion on its own, with the change, the aspect it touches, and the reason; a suggestion that
  came from evidence cites it. A suggestion the skill already covers is not offered. The author's answer to one
  suggestion decides nothing about the others. Only accepted suggestions are written, and a change to a core aspect
  reopens the core aspects after it, as in UC1.2. `check` passes afterwards. With no author present, `/skill` applies
  only what the autonomy setting allows (UC10) and reports the rest.
- **Extensions:**
  - **UC5.1** (assumed) The skill cannot be found. `/skill` stops and names what it looked for.
    <!-- ail -->
  - **UC5.3** (assumed) The skill fails `check`. `/skill` points to `fix`, and continues only if the author says so.
    <!-- ail -->
  - **UC5.4** (assumed) An accepted suggestion makes a criterion fail. Handled as in UC4.4.
    <!-- ail -->
  - **UC5.5** (assumed) There is nothing to suggest. That is reported, and the skill is unchanged.
    <!-- ail -->
  - **UC5.6** (assumed) The selected implementation for an aspect cannot be found. The default is used, as in UC1.3.
    <!-- ail -->
  - **UC5.7** (assumed) The request describes a different job from the skill's Intent. `/skill` says so and points to `create`.
    <!-- ail -->
  - **UC5.9** (assumed) The prompt names evidence that cannot be read. `/skill` stops and names it.
    <!-- ail -->
- **Example:** after a run in which the author told the skill to leave out merge commits, `/skill enhance
  release-notes` suggests a criterion excluding them, citing that correction, and Security suggests asking before the
  skill posts to GitHub. The author accepts both.

### **UC7** — Improve a skill from its own use (A12)

<!-- ail sdd.from: skill-enhance -->

(derived)

- **Trigger:** while or after using a skill, the agent sees evidence that the skill could be better: the user corrected
  the result, a step failed or was worked around, or the skill fired when it should not have, or did not when it
  should.
- **Entry points:** skill (primary): `/skill enhance [skill] [prompt]`, run by the agent with that evidence (UC5). When
  the loop runs is out of scope (N3).
- **Inputs:** the evidence, from what the harness already records (the session where the skill ran, past transcripts,
  its memory store), with no hooks required; the skill; the autonomy setting (UC10).
- **Success:** the evidence becomes suggestions, as in UC5. A lesson is offered only once it has occurred at least
  twice. A trigger miss also becomes a new trigger eval case, and a wrong result a new outcome case, so the same
  failure is tested from then on. A suggestion is applied only when the autonomy setting allows it and `test` shows no
  criterion worse than the last result; every other suggestion is left for the author, citing its evidence.
- **Extensions:**
  - **UC7.1** (assumed) The evidence points at another skill, or at no skill (for example a fault in the harness). Nothing
    changes, and the report says where the evidence points.
    <!-- ail -->
  - **UC7.2** (assumed) `test` cannot run, for example because there are no cases or the budget ran out. The change is not
    applied, and is left as a suggestion.
    <!-- ail -->
  - **UC7.3** (assumed) The change makes a criterion worse than the last result. The change is not applied, as in UC4.4 with no
    author present.
    <!-- ail -->
  - **UC7.4** (assumed) The skill came from an installed plugin. The skill is not edited, because a plugin update would overwrite
    the change; the suggestion is left for the author to contribute upstream.
    <!-- ail -->
- **Example:** in one session the user tells the agent twice to leave out merge commits. At the end the agent runs
  `enhance` with that session; it adds a "no merge commits" criterion and a case for it, `test` shows the criterion
  passing and nothing worse, and the change is applied within the autonomy setting and reported.

## Criteria

**Enhance and self-improvement (UC5, UC7)**

- **R44** (derived) `enhance` reviews the skill against every aspect installed, core and open.
  <!-- ail sdd.from: UC5 -->
- **R45** (derived) Each suggestion is offered on its own, with the change, the aspect it touches, and the reason. A
  suggestion drawn from evidence cites it.
  <!-- ail sdd.from: UC5 -->
- **R46** (derived) No suggestion repeats a change the skill's text already has, or one the author declined earlier for this
  skill.
  <!-- ail sdd.from: UC5 -->
- **R47** (derived) Only accepted suggestions are written, and the answer to one decides nothing about the others.
  <!-- ail sdd.from: UC5 -->
- **R48** (derived) A written change to a core aspect reopens every core aspect after it, as in R8.
  <!-- ail sdd.from: UC5 -->
- **R49** (derived) After `enhance` writes, `check` passes, or R42 applies.
  <!-- ail sdd.from: UC5 -->
- **R82** (derived) When a written change touches the skill's steps, its Criteria, or its evals, `enhance` offers to run
  `test`, saying it makes model calls, and to keep the result as the skill's expected result (R80) once it shows no
  criterion worse than before.
  <!-- ail sdd.from: UC5 -->
- **R192** (derived) `enhance` reviews how the skill is split by what it does. It suggests giving a part its own
  instructions file and scope when the part has none, or when a shared section reaches that part only; the shape is
  the author's choice, a router being one of several, and nothing is split without acceptance.
  <!-- ail sdd.from: UC5 -->
- **R50** (derived) When the skill fails `check`, `enhance` points to `fix` and goes on only if the author says so. With no
  author present, it stops.
  <!-- ail sdd.from: UC5.3 -->
- **R51** (derived) With nothing to suggest, `enhance` says so and leaves the skill unchanged.
  <!-- ail sdd.from: UC5.5 -->
- **R52** (derived) When the request describes a different job from the skill's Intent, `enhance` says so, points to
  `create`, and leaves the skill unchanged.
  <!-- ail sdd.from: UC5.7 -->
- **R53** (derived) When the prompt names evidence that cannot be read, `enhance` stops and names it.
  <!-- ail sdd.from: UC5.9 -->
- **R54** (derived) A lesson from evidence of use is offered only once it occurs at least twice across all the evidence
  read, whether in one session or several.
  <!-- ail sdd.from: UC7 -->
- **R81** (derived) A saved `test` result counts as one occurrence of each pattern it shows, such as a criterion that
  passes in the baseline too. A rubric that failed a result meeting its criterion, or passed one that does not, is a
  fault in the evals, not a lesson: it is offered from a single occurrence, as a change to that rubric.
  <!-- ail sdd.from: UC5, UC7 -->
- **R55** (derived) A trigger miss adds a trigger eval case, and a wrong result adds an outcome case.
  <!-- ail sdd.from: UC7 -->
- **R56** (derived) A suggestion is applied without the author only when the autonomy level allows it and `test` shows no
  criterion worse than the skill's expected result, or, with none, the last saved result. Every other suggestion is left for the author, citing its evidence.
  <!-- ail sdd.from: UC7 -->
- **R57** (derived) Evidence is read from what the harness already records, with no hook installed.
  <!-- ail sdd.from: UC7 -->
- **R58** (derived) Evidence that points at another skill, or at no skill, changes nothing, and the report says where it
  points.
  <!-- ail sdd.from: UC7.1 -->
- **R59** (derived) When `test` cannot run, the change is not applied and is left as a suggestion.
  <!-- ail sdd.from: UC7.2 -->
- **R60** (derived) A skill that came from an installed plugin is not edited from evidence of use; the suggestion is left
  for the author to contribute upstream.
  <!-- ail sdd.from: UC7.4 -->

## Open questions

None.
