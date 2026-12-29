import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { type ExpectedFile, readEvalSet } from './expected-result.js'
import { type InputOptions, inputHashes } from './input-hashes.js'
import { makeSkill, recordExpected } from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import { readExpectedFile } from './skill-test.js'
import { selectStale } from './stale-cases.js'
import type { InputHashes } from './test-result.js'

const criteria = ['C1']

/**
 * Which parts of a statement make an eval case stale, for a case recorded as passing. The statement under test is
 * written once in a section of `SKILL.md` and once in a named reference, each in a file that opts in and in one that
 * does not.
 */

type Where = 'section' | 'reference'

/** A skill with one case, whose statement is `rule`, in `SKILL.md` or in the reference the skill loads. */
function files(where: Where, optIn: boolean, rule: string): Record<string, string> {
	const metadata = optIn ? `metadata:\n  ail: "0.1"\n${where === 'section' ? '  ail.depends: "#style"\n' : ''}` : ''
	return {
		'SKILL.md': `---
name: release-notes
description: Write release notes for a release. Not for summarizing one pull request.
${metadata}---

# Release notes

Write the notes.${where === 'reference' ? ' Load `voice` with the `reference` skill.' : ''}

## Style

${where === 'section' ? rule : 'Keep lines short.'}

## Done when

- **C1.** The notes start with a heading.
`,
		'evals/evals.yaml': 'outcome:\n  - { id: notes, prompt: write the notes }\n',
	}
}

/** The reference's text, as a run resolves it. It opts in by its comment. */
const reference = (optIn: boolean, rule: string) =>
	`${optIn ? '<!-- ail 0.1 -->\n' : ''}# Voice\n\nSpeak to the reader.\n\n${rule}\n`

const rule = (state = '', comment = '') =>
	`- **R1**${state && ` (${state})`} Use plain words.${comment && `\n  <!-- ail ${comment} -->`}`

/** Records `before` as passing, or as failing, then changes only the statement to `after`. */
function staleAfter(where: Where, optIn: boolean, before: string, after: string, status: 'pass' | 'fail' = 'pass') {
	let current = before
	const skill = makeSkill(files(where, optIn, before))
	const options: InputOptions =
		where === 'reference' ? { resolve: (name) => (name === 'voice' ? reference(optIn, current) : undefined) } : {}
	recordExpected(
		skill,
		(file) => ({
			...file,
			entries: Object.fromEntries(Object.entries(file.entries).map(([id, entry]) => [id, { ...entry, status }])),
		}),
		options,
	)
	current = after
	if (where === 'section') {
		const path = join(skill.folder, 'SKILL.md')
		writeFileSync(
			path,
			readFileSync(path, 'utf8').replace(before, () => after),
		)
	}
	const evalSet = readEvalSet(skill.folder, criteria) as NonNullable<ReturnType<typeof readEvalSet>>
	const file = readExpectedFile(skill.folder, evalSet) as ExpectedFile
	const inputs = inputHashes(readSkill(skill.folder) as SkillFiles, criteria, options) as InputHashes
	// The text under test is an input of the case, so an unchanged hash is not a text the case never read.
	expect(Object.keys(inputs.inputs?.['root'] ?? {})).toContainEqual(
		expect.stringMatching(where === 'reference' ? /^reference voice/ : /^SKILL\.md/),
	)
	return selectStale(evalSet, inputs, file).stale.length > 0
}

const fenced = (state: string) => `${rule()}\n\n\`\`\`md\n- **R9** (${state}) An example.\n\`\`\``

const quoted = (claim: string) => `${rule()} Tag it \`<!-- ail plugin: ${claim} -->\`.`

const taught = (state: string) => `${rule()} Write it as \`**R9** (${state})\`.`

const places = [
	['section', true],
	['section', false],
	['reference', true],
	['reference', false],
] as const

const current: [string, string, string][] = [
	['a state is added', rule(), rule('tentative')],
	['a state changes', rule('tentative'), rule('decided')],
	['a from is added', rule('decided'), rule('decided', 'from: owner 2026-12-29')],
	['a seal is added', rule('decided'), rule('decided', 'seal: 0a1b2c3d')],
	[
		'a seal and a from change',
		rule('decided', 'seal: 0a1b2c3d; from: a.md'),
		rule('decided', 'seal: 4e5f6a7b; from: b.md'),
	],
	['a seal is added beside a tool key', rule('', 'sdd.grade: beta'), rule('', 'sdd.grade: beta; seal: 0a1b2c3d')],
	['a tool key is added', rule(), rule('', 'sdd.grade: beta')],
	['a tool key changes', rule('', 'sdd.grade: beta'), rule('', 'sdd.grade: rc')],
	["a tool's from, such as sdd.from, is added", rule(), rule('', 'sdd.from: a.md')],
	['a tool key is added beside a seal', rule('', 'seal: 0a1b2c3d'), rule('', 'seal: 0a1b2c3d; sdd.grade: beta')],
]

const stale: [string, string, string][] = [
	['the words change', rule('decided'), rule('decided').replace('plain', 'short')],
	// An example the text teaches is what the reader acts on, so nothing in code is left out.
	['a state changes in a code block', fenced('assumed'), fenced('decided')],
	['a quoted comment changes its plugin claim', quoted('a:one'), quoted('b:two')],
	['a quoted state changes', taught('assumed'), taught('decided')],
	// These two are left out of a seal, and are not left out here.
	['the bold ID is renumbered', rule(), rule().replace('R1', 'R2')],
	['a comment with no ail tag is added', rule(), `${rule()}\n  <!-- why -->`],
]

describe.each(places)('what stales a passing case: a %s, opted in %s', (where, optIn) => {
	it.each(current)('stays current when %s', (_, before, after) => {
		expect(staleAfter(where, optIn, before, after)).toBe(false)
	})

	it.each(stale)('goes stale when %s', (_, before, after) => {
		expect(staleAfter(where, optIn, before, after)).toBe(true)
	})

	it('goes stale when a state changes under a failing case, and not for a seal', () => {
		expect(staleAfter(where, optIn, rule('tentative'), rule('decided'), 'fail')).toBe(true)
		expect(staleAfter(where, optIn, rule('decided'), rule('decided', 'seal: 0a1b2c3d'), 'fail')).toBe(false)
	})
})

describe("what stales a passing case: a file of the case's own", () => {
	it('goes stale when a state changes in a file of its files folder, which is hashed as written', () => {
		const skill = makeSkill({
			...files('section', false, rule()),
			'evals/evals.yaml': 'outcome:\n  - { id: notes, prompt: write the notes, files: files }\n',
			'evals/files/AGENTS.md': rule('tentative'),
		})
		const before = inputHashes(skill, criteria) as InputHashes
		writeFileSync(join(skill.folder, 'evals', 'files', 'AGENTS.md'), rule('decided'))
		const after = inputHashes(readSkill(skill.folder) as SkillFiles, criteria) as InputHashes
		expect(after.cases['notes']).not.toBe(before.cases['notes'])
		expect(after.scopes).toEqual(before.scopes)
	})
})
