import { makeSkill } from '../skill-design/skill-design.fixtures.js'
import type { SkillFiles } from '../skill-design/skill-files.js'

/**
 * A skill that opts in, for `instruction explain`: the front matter depends on `#commands`, so the root scope reads it;
 * `#commands/route` depends on another section and on a section of the opted-in reference `demo.guide`, which the
 * skill's own default answers; `#style` depends on a file that does not opt in and on a file that is not there. The
 * command file `references/route.md` has its own eval folder and depends on `#style` of `SKILL.md`. The root case
 * `overview` has a files folder holding an opted-in `AGENTS.md`.
 */
export const explainSkillFiles: Record<string, string> = {
	'SKILL.md': `---
name: explain-demo
description: Route a demo request to one command. Not for anything else.
metadata:
  instruction-lang: "1.0"
  references: demo.guide
  depends: "#commands"
---

# Explain demo

Route the request to one command.

| Command | File |
| --- | --- |
| \`route\` | [route.md](references/route.md) |

## Commands
<!-- id: commands -->

The commands this skill runs.

### Route
<!-- id: route; depends: #style, ref:demo.guide#tone -->

Route by the command name.

## Style
<!-- id: style; depends: references/notes.md, references/gone.md -->

Keep it short.

## Unused
<!-- id: unused -->

Nothing reaches this.

## Done when

- **C1.** The request reaches one command.
`,
	'references/route.md': `<!-- instruction-lang: 1.0 -->
# Route

## Steps
<!-- id: steps; depends: ../SKILL.md#style -->

Pick the command.
`,
	'references/notes.md': '# Notes\n\nA file that does not opt in.\n',
	'references/demo.guide.default.md': `<!-- instruction-lang: 1.0 -->
# Demo guide

Root text of the guide.

## Tone
<!-- id: tone -->

Plain tone.

## Other
<!-- id: other -->

Other text.
`,
	'evals/evals.yaml': `trigger:
  - { id: fire-route, prompt: route a demo request, expect: fire }
  - { id: skip-other, prompt: write a poem, expect: skip }
outcome:
  - { id: overview, prompt: what can you do, criteria: [C1], files: files/overview }
rubrics:
  C1:
    - contains: "command"
`,
	'evals/files/overview/AGENTS.md': `<!-- instruction-lang: 1.0 -->
# Fixture agents

## Rules
<!-- id: rules -->

Follow the rules.
`,
	'evals/route/evals.yaml': `outcome:
  - { id: route-one, prompt: route the request, criteria: [C1] }
`,
}

/** A skill folder `explain-demo` holding `explainSkillFiles`, with `extra` over them. */
export const explainSkill = (extra: Record<string, string> = {}): SkillFiles =>
	makeSkill({ ...explainSkillFiles, ...extra }, 'explain-demo')
