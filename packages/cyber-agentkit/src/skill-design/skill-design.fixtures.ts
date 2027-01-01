import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll } from 'vitest'
import { parse } from 'yaml'
import type { ExpectedFile } from './expected-result.js'
import { type InputOptions, inputHashes } from './input-hashes.js'
import { criteriaItems, readSkill, type SkillFiles } from './skill-files.js'
import { parseSandbox, type SandboxSettings } from './test-sandbox.js'

export const goodSkillMd = `---
name: release-notes
description: Write release notes for a release. Not for summarizing one pull request.
---

# Release notes

Writes release notes from the merged pull requests. Not for reviewing a pull request.

## Steps

1. Read the merged pull requests.

## Done when

Before reporting done, check each of these against the result. Report any that fails.

- **C1.** The notes start with a \`## Release notes\` heading.
- **C2.** No merge commit appears.
`

/**
 * A router skill (#337): `SKILL.md`'s \`## Done when\` points to the per-command lists at the end of each command file it
 * links, which together hold C1 to C3.
 */
export const routerSkillFiles = {
	'SKILL.md': `---
name: release-notes
description: Write or review release notes for a release. Not for summarizing one pull request.
---

# Release notes

| Command | File |
| --- | --- |
| \`write\` | [write.md](references/write.md) |
| \`review\` | [review.md](references/review.md) |

## Done when

Each command lists its own criteria at the end of its file.

- See [write](references/write.md#done-when) and [review](references/review.md#done-when).
`,
	'references/write.md': `# Write

1. Read the merged pull requests.

## Done when

- **C1.** The notes start with a \`## Release notes\` heading.
- **C2.** No merge commit appears.
`,
	'references/review.md': `# Review

1. Read the notes.

## Done when

- **C3.** Each problem names the line it is on.
`,
	'evals/evals.yaml': `trigger:
  - { prompt: write release notes, expect: fire }
  - { prompt: review the release notes, expect: fire }
  - { prompt: what shipped this release, expect: fire }
  - { prompt: summarize this pull request, expect: skip }
  - { prompt: review my diff, expect: skip }
  - { prompt: write a commit message, expect: skip }
outcome:
  - { id: write, prompt: write the notes, criteria: [C1, C2] }
  - { id: review, prompt: review the notes, criteria: [C3] }
rubrics:
  C1:
    - contains: "## Release notes"
  C2:
    - not-regex: "Merge (pull request|branch)"
  C3:
    - judge: Each problem names its line.
`,
}

export const goodEvals = `trigger:
  - { prompt: write release notes, expect: fire }
  - { prompt: draft the changelog for 2.0, expect: fire }
  - { prompt: what shipped this release, expect: fire }
  - { prompt: summarize this pull request, expect: skip }
  - { prompt: review my diff, expect: skip }
  - { prompt: write a commit message, expect: skip }
outcome:
  - { id: two-prs, prompt: write the notes, files: files/two-prs }
rubrics:
  C1:
    - contains: "## Release notes"
  C2:
    - not-regex: "Merge (pull request|branch)"
`

/**
 * `goodEvals` with an `id` on each trigger case (`fire-1`, ..., `skip-1`, ...), so a skill that holds it passes every
 * script check, VER-17 included. `goodEvals` keeps the positional form, which still works and only warns (R185).
 */
export const namedEvals = (() => {
	const count = { fire: 0, skip: 0 }
	return goodEvals.replace(
		/- \{ prompt: (.*), expect: (fire|skip) \}/g,
		(_, prompt: string, expect: 'fire' | 'skip') =>
			`- { id: ${expect}-${++count[expect]}, prompt: ${prompt}, expect: ${expect} }`,
	)
})()

const made: string[] = []
afterAll(() => {
	for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true })
})

/** A new temp folder, removed when the test file that asked for it ends. */
export function tempFolder(prefix: string): string {
	const folder = mkdtempSync(join(tmpdir(), prefix))
	made.push(folder)
	return folder
}

/** Writes a skill folder named after the `name` it holds, in a `skills` root, with the given files, and reads it. */
export function makeSkill(files: Record<string, string>, folderName = 'release-notes'): SkillFiles {
	const folder = join(tempFolder('skill-design-'), 'skills', folderName)
	for (const [path, text] of Object.entries(files)) {
		mkdirSync(dirname(join(folder, path)), { recursive: true })
		writeFileSync(join(folder, path), text)
	}
	return readSkill(folder) as SkillFiles
}

/** A skill that passes every script check of the built-in and default aspects. */
export function goodSkill(extra: Record<string, string> = {}): SkillFiles {
	return makeSkill({
		'SKILL.md': goodSkillMd,
		'evals/evals.yaml': goodEvals,
		'evals/files/two-prs/prs.json': '[]',
		...extra,
	})
}

/** `goodSkill` holding `namedEvals`: a skill that meets every script check. */
export const namedSkill = (extra: Record<string, string> = {}): SkillFiles =>
	goodSkill({ 'evals/evals.yaml': namedEvals, ...extra })

export const byId = <T extends { id: string }>(outcomes: T[]): Record<string, T> =>
	Object.fromEntries(outcomes.map((outcome) => [outcome.id, outcome]))

/** The settings of a sandbox template the plugin ships (`references/skill-design.test.sandbox.<template>.yaml`). */
export function shippedSandbox(template: 'claude-code' | 'folder-only'): SandboxSettings {
	const read = parseSandbox(
		readFileSync(new URL(`../../references/skill-design.test.sandbox.${template}.yaml`, import.meta.url), 'utf8'),
	)
	if ('problem' in read) throw new Error(read.problem)
	return read.settings as SandboxSettings
}

/**
 * A skill whose evals are in scopes (K11): a router `SKILL.md` linking two instructions files, `write` (which links a
 * style guide) and `audit`, each with an eval folder of its own, and a root outcome case beside the trigger cases.
 */
export const scopedSkillFiles: Record<string, string> = {
	'SKILL.md': `---
name: release-notes
description: Write or audit release notes for a release. Not for summarizing one pull request.
---

# Release notes

Route the request to one command, and follow its file.

| Command | File |
| --- | --- |
| \`write\` | [write.md](references/write.md) |
| \`audit\` | [audit.md](references/audit.md) |

## Done when

- **C1.** The notes start with a \`## Release notes\` heading.
- **C2.** No merge commit appears.
- **C3.** Each problem names the line it is on.
`,
	'references/write.md': '# Write\n\n1. Read the merged pull requests.\n2. Follow [the style guide](style.md).\n',
	'references/style.md': '# Style\n\nKeep each line short.\n',
	'references/audit.md': '# Audit\n\n1. Read the notes.\n',
	'evals/evals.yaml': `trigger:
  - { id: fire-write, prompt: write release notes, expect: fire }
  - { id: fire-audit, prompt: audit the release notes, expect: fire }
  - { id: skip-commit, prompt: write a commit message, expect: skip }
outcome:
  - { id: overview, prompt: what can you do, criteria: [C1] }
rubrics:
  C1:
    - contains: "## Release notes"
  C2:
    - not-regex: "Merge (pull request|branch)"
  C3:
    - contains: "line"
`,
	'evals/write/evals.yaml': `outcome:
  - { id: write-two, prompt: write the notes, criteria: [C1, C2], files: files/write-two }
`,
	'evals/write/files/write-two/prs.json': '[]',
	'evals/audit/evals.yaml': `outcome:
  - { id: audit-one, prompt: audit the notes, criteria: [C3] }
`,
}

/**
 * A skill that opts in to the instruction language (K19). Each section depends on itself, which makes it a unit that
 * keeps its own text and name (D15): an anchor alone narrows nothing. `SKILL.md` has sections (`style` with a subsection
 * `T1`, `voice`, `unused`) and a front-matter edge to `#style`; `write.md` depends on `#voice` of `SKILL.md`, a file
 * that did not opt in, an opted-in file, a file that is not there, and a section of an opted-in file that is not there; the two opted-in
 * files depend on each other. Its text stays outside what the edges reach, so a case is fresh by section for an edit to it.
 */
export const optedInSkillFiles: Record<string, string> = {
	...scopedSkillFiles,
	'SKILL.md': `---
name: release-notes
description: Write or audit release notes for a release. Not for summarizing one pull request.
metadata:
  ail: "0.1"
  ail.depends: "#style"
---

# Release notes

Route the request to one command, and follow its file. See [the guide](references/guide.md).

| Command | File |
| --- | --- |
| \`write\` | [write.md](references/write.md) |
| \`audit\` | [audit.md](references/audit.md) |

## Style
<!-- ail depends: #style -->

Keep lines short.

### **T1** Tone

Use plain words.

## Voice
<!-- ail depends: #voice -->

Speak in the active voice.

## Unused
<!-- ail depends: #unused -->

Nothing reaches this.

## Done when

- **C1.** The notes start with a \`## Release notes\` heading.
- **C2.** No merge commit appears.
- **C3.** Each problem names the line it is on.
`,
	'references/write.md': `<!-- ail 0.1; depends: ../SKILL.md#voice, notes.md, shared.md#a, missing.md, extra.md#nope -->
# Write

1. Read the merged pull requests.
2. Follow [the style guide](style.md).
`,
	'references/notes.md': '# Notes\n\nA file that did not opt in.\n',
	'references/shared.md': `<!-- ail 0.1 -->
# Shared

## A
<!-- ail depends: #b -->

Text of a.

## B
<!-- ail depends: #a -->

Text of b.
`,
	'references/extra.md': '<!-- ail 0.1 -->\n# Extra\n\n## X\n<!-- ail depends: #x -->\n\nText of x.\n',
	'references/guide.md': `<!-- ail 0.1 -->
# Guide

## One
<!-- ail depends: #one -->

First.

## Two
<!-- ail depends: #two -->

Second.
`,
}

/** A skill holding `optedInSkillFiles`, with `extra` over them. */
export const optedInSkill = (extra: Record<string, string> = {}): SkillFiles =>
	makeSkill({ ...optedInSkillFiles, ...extra })

/** A reference `voice.guide` that opts in, with a root text and two sections with ids, for a skill that names it. */
export const voiceGuide = `---
name: voice.guide
description: How the voice reads.
metadata:
  ail: "0.1"
---

# Voice guide

Root text of the guide.

## Tone
<!-- ail depends: #tone -->

Tone text.

## Other
<!-- ail depends: #other -->

Other text.
`

/**
 * A named reference as a run reads it: the text of `get()` split into its content, with no front matter (reference K28),
 * and its composed front matter, as the run composes it (K49). Give it as `resolve` and `metadataOf`.
 */
export function runReference(name: string, get: () => string): Pick<InputOptions, 'resolve' | 'metadataOf'> {
	const split = () => {
		const match = /^---\n([\s\S]*?)\n---\n\n?/.exec(get())
		return {
			content: match ? get().slice(match[0].length) : get(),
			metadata: match ? (parse(match[1] as string) as Record<string, unknown>) : {},
		}
	}
	return {
		resolve: (asked) => (asked === name ? split().content : undefined),
		metadataOf: (asked) => {
			if (asked !== name) return undefined
			return split().metadata
		},
	}
}

/**
 * `optedInSkill` that declares the reference `voice.guide`, with `depends` over the front matter's own, and a load of
 * it by name in the text before the first section when `named`.
 */
export const voiceSkill = (depends: string, named = false): SkillFiles =>
	optedInSkill({
		'SKILL.md': optedInSkillFiles['SKILL.md']
			?.replace('  ail.depends: "#style"', `  references: voice.guide\n  ail.depends: "#style${depends}"`)
			.replace(
				'See [the guide]',
				named ? 'Follow the `voice.guide` reference. See [the guide]' : 'See [the guide]',
			) as string,
	})

/** A skill holding `scopedSkillFiles`, with `extra` over them. */
/** The scoped skill's `evals/evals.yaml` with one more root case, `post-it`, which has an outside effect. */
export const outsideCaseFiles = {
	'evals/evals.yaml': (scopedSkillFiles['evals/evals.yaml'] as string).replace(
		'rubrics:\n',
		'  - { id: post-it, prompt: post the notes, criteria: [C1], effects: outside }\nrubrics:\n',
	),
}

export const scopedSkill = (extra: Record<string, string> = {}): SkillFiles =>
	makeSkill({ ...scopedSkillFiles, ...extra })

/**
 * Writes `evals/expected.json` with a passing entry for every case, recorded against the skill's inputs as they are
 * now, so no case is stale (VER-18). `change` edits the file before it is written. Answers the skill, read again.
 */
export function recordExpected(
	skill: SkillFiles,
	change: (file: ExpectedFile) => ExpectedFile = (file) => file,
	options: InputOptions = {},
): SkillFiles {
	const criteria = (criteriaItems(skill)?.ids ?? []).filter((id): id is string => id !== undefined)
	const inputs = inputHashes(skill, criteria, options)
	if (!inputs) throw new Error(`the evals of ${skill.folder} cannot be read`)
	const at = '2026-11-01T00:00:00.000Z'
	const file: ExpectedFile = {
		version: 2,
		skill: skill.folderName,
		at,
		verification: 'v',
		runs: 3,
		threshold: 2,
		baseline: 'without the skill',
		criteria,
		entries: Object.fromEntries(
			Object.keys(inputs.cases).map((id) => {
				const scope = inputs.scopeOf?.[id] as string
				const basis = inputs.bases?.[scope]
				const outside = inputs.outside?.[scope]
				const states = inputs.states?.[scope]
				const hashes = {
					case: inputs.cases[id] as string,
					scope: inputs.scopes[scope] as string,
					...(basis ? { basis } : {}),
					...(outside ? { outside } : {}),
					...(states ? { states } : {}),
				}
				return [id, { scope, status: 'pass' as const, at, hashes }]
			}),
		),
		inputs: Object.fromEntries(
			Object.entries(inputs.scopes).map(([scope, hash]) => [hash, inputs.inputs?.[scope] ?? {}]),
		),
	}
	mkdirSync(join(skill.folder, 'evals'), { recursive: true })
	writeFileSync(join(skill.folder, 'evals', 'expected.json'), `${JSON.stringify(change(file), null, '\t')}\n`)
	return readSkill(skill.folder) as SkillFiles
}
