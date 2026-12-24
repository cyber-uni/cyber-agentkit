import { join } from 'node:path'
import { makeSkill } from '../skill-design/skill-design.fixtures.js'
import { readSkill, type SkillFiles } from '../skill-design/skill-files.js'

const head = '<!-- ail 1.0 -->\n'

/**
 * A skill that opts in, for `instruction explain`: the front matter depends on `#commands`, so the root scope reads it,
 * and has an argument hint; the router table sits under `#commands`, as in the skills of this repository;
 * `#commands/route` depends on another section and on a section of the opted-in reference `demo.guide`, which the
 * skill's own default answers; `#style` depends on a file that does not opt in and on a file that is not there. The
 * command file `references/route.md` has its own eval folder and depends on `#style` of `SKILL.md`. The root case
 * `overview` has a files folder holding an opted-in `AGENTS.md`, a setup script, and a stub; the case `route-two` names
 * no criteria, so its rubrics follow the skill's criteria list.
 */
export const explainSkillFiles: Record<string, string> = {
	'SKILL.md': `---
name: explain-demo
description: Route a demo request to one command. Not for anything else.
argument-hint: "[command]"
metadata:
  ail: "1.0"
  references: demo.guide
  ail.depends: "#commands"
---

# Explain demo

Route the request to one command.

## Commands
<!-- section -->

The commands this skill runs.

| Command | File |
| --- | --- |
| \`route\` | [route.md](references/route.md) |

### Route
<!-- ail depends: #style, ref:demo.guide#tone -->

Route by the command name.

## Style
<!-- ail depends: references/notes.md, references/gone.md -->

Keep it short.

## Unused
<!-- section -->

Nothing reaches this.

## Done when

- **C1.** The request reaches one command.

Names the units.
<!-- ail depends: #commands, #commands/route, #style, #unused -->
`,
	'references/route.md': `${head}# Route

## Steps
<!-- ail depends: ../SKILL.md#style -->

Pick the command.

Names the units.
<!-- ail depends: #steps -->
`,
	'references/notes.md': '# Notes\n\nA file that does not opt in.\n',
	'references/demo.guide.default.md': `${head}# Demo guide

Root text of the guide.

## Tone
<!-- section -->

Plain tone.

## Other
<!-- section -->

Other text.

Names the units.
<!-- ail depends: #tone, #other -->
`,
	'evals/evals.yaml': `trigger:
  - { id: fire-route, prompt: route a demo request, expect: fire }
  - { id: skip-other, prompt: write a poem, expect: skip }
outcome:
  - id: overview
    prompt: what can you do
    criteria: [C1]
    files: files/overview
    setup: setup.sh
    stubs: { helper: stubs/helper.md }
rubrics:
  C1:
    - contains: "command"
`,
	'evals/files/overview/AGENTS.md': `${head}# Fixture agents

## Rules
<!-- section -->

Follow the rules.
\nNames the units.\n<!-- ail depends: #rules -->\n`,
	'evals/setup.sh': '#!/bin/sh\necho ready\n',
	'evals/stubs/helper.md': `${head}# Helper stub\n\n## Reply\n<!-- section -->\n\nThe reply.\n\nNames the units.\n<!-- ail depends: #reply -->\n`,
	'evals/route/evals.yaml': `outcome:
  - { id: route-one, prompt: route the request, criteria: [C1] }
  - { id: route-two, prompt: route the request again }
`,
}

/** A skill folder `explain-demo` holding `explainSkillFiles`, with `extra` over them. */
export const explainSkill = (extra: Record<string, string> = {}): SkillFiles =>
	makeSkill({ ...explainSkillFiles, ...extra }, 'explain-demo')

/**
 * A skill whose title carries an id, so the text before the first `##` belongs to a section with an id though the root
 * scope reads it; whose router table sits under `#commands`; whose id-less `## Loose` holds a section with an id
 * nothing reaches; whose criteria list sits in `#done`, which `route-two` follows; and which links two opted-in files:
 * `references/guide.md`, whose title also carries an id and whose front matter has a description no scope reads, and `references/rules.md`, which has only `#` sections, each
 * with an id, so its root as the root scope reads it is all of it.
 */
export const titledSkillFiles: Record<string, string> = {
	'SKILL.md': `---
name: titled-demo
description: Route a titled demo request to one command. Not for anything else.
metadata:
  ail: "1.0"
---

# Titled demo
<!-- section -->

Route the request to one command. See [the guide](references/guide.md).

## Commands
<!-- section -->

The commands this skill runs.

| Command | File |
| --- | --- |
| \`route\` | [route.md](references/route.md) |

### Route
<!-- section -->

Route by the command name.

## Loose

Loose text with no id. Keep [the rules](references/rules.md).

### Nested
<!-- section -->

Nested under a section with no id.

## Done when
<!-- section -->

- **C1.** The request reaches one command.
- **C2.** The answer is short.

Names the units.
<!-- ail depends: #titled-demo, #commands, #route, #nested, #done-when -->
`,
	'references/guide.md': `---
description: The guide of the titled demo.
metadata:
  ail: "1.0"
---

# Guide
<!-- section -->

Guide title text.

## Loose part

Loose guide text.

### Deep
<!-- section -->

Deep text under a section with no id.

## Tone
<!-- section -->

Plain tone.

Names the units.
<!-- ail depends: #guide, #deep, #tone -->
`,
	'references/rules.md': `${head}# Rules
<!-- section -->

Rule text.

# Manner
<!-- section -->

Manner text.

Names the units.
<!-- ail depends: #rules, #manner -->
`,
	'references/route.md': `${head}# Route

## Steps
<!-- section -->

Pick the command.

Names the units.
<!-- ail depends: #steps -->
`,
	'evals/evals.yaml': `trigger:
  - { id: fire-route, prompt: route a titled demo request, expect: fire }
outcome:
  - { id: overview, prompt: what can you do, criteria: [C1] }
rubrics:
  C1:
    - contains: "command"
  C2:
    - contains: "short"
`,
	'evals/route/evals.yaml': `outcome:
  - { id: route-one, prompt: route the request, criteria: [C1] }
  - { id: route-two, prompt: route the request again }
`,
}

/**
 * A skill that loads four named references by name: `demo.guide`, opted in with `##` sections; `demo.flat`, opted in
 * with no `##` section; `demo.links`, which does not opt in and links `references/extra.md`; and `demo.front`, opted in
 * by its front matter, which also says how its layers merge. When `optIn` is false
 * the skill does not opt in, so its scopes read the references by their `##` headings, and its text names `Tone`.
 */
export function referenceSkillFiles(optIn: boolean): Record<string, string> {
	return {
		'SKILL.md': `---
name: reference-demo
description: Route a reference demo request. Not for anything else.
metadata:
${optIn ? '  ail: "1.0"\n' : ''}  references: demo.guide demo.flat demo.links demo.front
---

# Reference demo

Load \`demo.guide\` with the \`reference\` skill. Load \`demo.flat\` with the \`reference\` skill. Load \`demo.links\` with the \`reference\` skill. Load \`demo.front\` with the \`reference\` skill. Use the Tone part.

## Done when

- **C1.** The request reaches one command.
`,
		'references/demo.guide.default.md': `${head}# Demo guide

Root text of the guide.

## Tone
<!-- section -->

Plain tone.

## Other
<!-- section -->

Other text.

Names the units.
<!-- ail depends: #tone, #other -->
`,
		'references/demo.flat.default.md': `${head}# Flat guide
<!-- section -->

A reference with one section, on its title.

### Detail
<!-- section -->

Detail text.

Names the units.
<!-- ail depends: #flat-guide, #detail -->
`,
		'references/demo.front.default.md': `---
description: A guide with front matter.
merge: patch
metadata:
  ail: "1.0"
---

# Front guide

Front root text.

## Front part
<!-- section -->

Front part text.

Names the units.
<!-- ail depends: #front-part -->
`,
		'references/demo.links.default.md': '# Links\n\nA reference that does not opt in. See [extra](extra.md).\n',
		'references/extra.md': `${head}# Extra\n\nExtra root text.\n\n## Part\n<!-- section -->\n\nPart text.\n\nNames the units.\n<!-- ail depends: #part -->\n`,
		'evals/evals.yaml': `trigger:
  - { id: fire-route, prompt: route a reference demo request, expect: fire }
outcome:
  - { id: overview, prompt: what can you do, criteria: [C1] }
rubrics:
  C1:
    - contains: "command"
`,
	}
}

/**
 * A skill whose cases own files of every kind: a files folder whose subfolder another case owns, a setup script, a stub
 * file, and a stub with a reply file and a files folder; an eval folder with a file no case owns; and a criteria list in
 * `#done` that `overview` and `route-two` follow.
 */
export const definitionSkillFiles: Record<string, string> = {
	'SKILL.md': `---
name: definition-demo
description: Route a definition demo request to one command. Not for anything else.
metadata:
  ail: "1.0"
---

# Definition demo

Route the request to one command.

| Command | File |
| --- | --- |
| \`route\` | [route.md](references/route.md) |

## Commands
<!-- section -->

The commands this skill runs.

## Done when
<!-- section -->

- **C1.** The request reaches one command.
- **C2.** It is short.

Names the units.
<!-- ail depends: #commands, #done-when -->
`,
	'evals/evals.yaml': `trigger:
  - { id: fire-route, prompt: route a definition demo request, expect: fire }
outcome:
  - id: overview
    prompt: what can you do
    files: files/overview
    setup: setup.sh
    stubs:
      helper: stubs/helper.md
      tree:
        reply-file: stubs/tree-reply.md
        files: stubs/tree
rubrics:
  C1:
    - contains: "command"
  C2:
    - contains: "short"
`,
	'evals/files/overview/AGENTS.md': `${head}# Fixture\n\n## Rules\n<!-- section -->\n\nRules.\n\nNames the units.\n<!-- ail depends: #rules -->\n`,
	'evals/route/evals.yaml': `outcome:
  - { id: route-one, prompt: route the request, criteria: [C1], files: files/shared }
  - { id: route-two, prompt: route the request again, files: files/shared/sub }
`,
	'evals/route/files/shared/sub/deep.md': `${head}# Deep\n\n## B\n<!-- section -->\n\nB.\n\nNames the units.\n<!-- ail depends: #b -->\n`,
	'evals/route/files/shared/top.md': `${head}# Top\n\n## A\n<!-- section -->\n\nA.\n\nNames the units.\n<!-- ail depends: #a -->\n`,
	'evals/route/notes.md': `${head}# Notes of the eval folder\n\n## N\n<!-- section -->\n\nN.\n\nNames the units.\n<!-- ail depends: #n -->\n`,
	'evals/setup.sh': '#!/bin/sh\necho hi\n',
	'evals/stubs/helper.md': `${head}# Helper stub\n\n## Reply\n<!-- section -->\n\nReply text.\n\nNames the units.\n<!-- ail depends: #reply -->\n`,
	'evals/stubs/tree-reply.md': `${head}# Tree reply\n\n## Body\n<!-- section -->\n\nBody.\n\nNames the units.\n<!-- ail depends: #body -->\n`,
	'evals/stubs/tree/AGENTS.md': `${head}# Written by the stub\n\n## Rules\n<!-- section -->\n\nRules.\n\nNames the units.\n<!-- ail depends: #rules -->\n`,
	'references/route.md': `${head}# Route\n\n## Steps\n<!-- section -->\n\nPick the command.\n\nNames the units.\n<!-- ail depends: #steps -->\n`,
}

/** Where the inner skill sits in `nestedSkillFiles`: inside the files folder of the outer skill's case `explain-case`. */
export const innerSkillPath = 'evals/files/explain-skill/skills/inner'

/**
 * A skill `outer` whose case `explain-case` has a files folder holding a whole skill, `inner`, as the `instruction`
 * skill of this repository does for its explain cases: an edit to a file of `inner` stales `explain-case` of `outer`.
 */
export const nestedSkillFiles: Record<string, string> = {
	'SKILL.md': `---
name: outer
description: Explain a skill's files. Not for anything else.
metadata:
  ail: "1.0"
---

# Outer

Explain the files of a skill.

## Done when

- **C1.** It explains.
`,
	'evals/evals.yaml': `outcome:
  - { id: explain-case, prompt: explain the inner skill, criteria: [C1], files: files/explain-skill }
  - { id: other-case, prompt: explain nothing, criteria: [C1] }
rubrics:
  C1:
    - contains: "explain"
`,
	[`${innerSkillPath}/SKILL.md`]: `---
name: inner
description: Route an inner request. Not for anything else.
metadata:
  ail: "1.0"
---

# Inner

Route the request.

## Steps
<!-- section -->

Pick one.

## Done when

- **C1.** It routes.
\nNames the units.\n<!-- ail depends: #steps -->\n`,
	[`${innerSkillPath}/evals/evals.yaml`]: `outcome:
  - { id: inner-case, prompt: route it, criteria: [C1] }
rubrics:
  C1:
    - contains: "route"
`,
}

/** The outer and inner skills of `nestedSkillFiles`. */
export function nestedSkills(): { outer: SkillFiles; inner: SkillFiles } {
	const outer = makeSkill(nestedSkillFiles, 'outer')
	return { outer, inner: readSkill(join(outer.folder, innerSkillPath)) as SkillFiles }
}
