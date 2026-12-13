import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { inputHashes } from './input-hashes.js'
import { goodEvals, goodSkill } from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import type { InputHashes } from './test-result.js'

const hashes = (skill: { folder: string }): InputHashes =>
	inputHashes(readSkill(skill.folder) as SkillFiles, ['C1', 'C2']) as InputHashes

describe('inputHashes (R178 to R180)', () => {
	it('hashes each case and each scope', () => {
		const out = hashes(goodSkill())
		expect(Object.keys(out.cases)).toEqual([
			'trigger-1',
			'trigger-2',
			'trigger-3',
			'trigger-4',
			'trigger-5',
			'trigger-6',
			'two-prs',
		])
		expect(Object.keys(out.scopes)).toEqual(['trigger', 'root'])
		for (const value of [...Object.values(out.cases), ...Object.values(out.scopes)]) expect(value).toMatch(/^sha256:/)
	})

	it('changes only the case whose definition changed', () => {
		const skill = goodSkill()
		const before = hashes(skill)
		writeFileSync(join(skill.folder, 'evals', 'evals.yaml'), goodEvals.replace('review my diff', 'review my patch'))
		const after = hashes(skill)
		expect(after.cases['trigger-5']).not.toBe(before.cases['trigger-5'])
		expect({ ...after.cases, 'trigger-5': '' }).toEqual({ ...before.cases, 'trigger-5': '' })
		expect(after.scopes).toEqual(before.scopes)
	})

	it("leaves a case's hash alone for a change to its cost cap (#394)", () => {
		const skill = goodSkill()
		const before = hashes(skill)
		writeFileSync(
			join(skill.folder, 'evals', 'evals.yaml'),
			goodEvals.replace(
				'{ id: two-prs, prompt: write the notes,',
				'{ id: two-prs, costCap: 2, prompt: write the notes,',
			),
		)
		expect(hashes(skill)).toEqual(before)
	})

	it("leaves a case's hash alone for a change to its turn cap (#600)", () => {
		const skill = goodSkill()
		const before = hashes(skill)
		writeFileSync(
			join(skill.folder, 'evals', 'evals.yaml'),
			goodEvals.replace(
				'{ id: two-prs, prompt: write the notes,',
				'{ id: two-prs, turnCap: 40, prompt: write the notes,',
			),
		)
		expect(hashes(skill)).toEqual(before)
	})

	const twoPrs = '{ id: two-prs, prompt: write the notes, files: files/two-prs }'
	const withTwoPrs = (entry: string) => goodEvals.replace(twoPrs, entry)

	it("leaves a case's hash alone for an edit to an annotation (#628)", () => {
		const skill = goodSkill()
		const before = hashes(skill)
		for (const annotation of [
			'fails: { C1: "the judge misreads it" }',
			'notes: "tracked in #12"',
			'notes: { C1: weak check }',
			'comment: a note',
			'priority: high',
			'edges: [trigger-1]',
			'category: corpus',
		]) {
			writeFileSync(
				join(skill.folder, 'evals', 'evals.yaml'),
				withTwoPrs(`{ id: two-prs, prompt: write the notes, files: files/two-prs, ${annotation} }`),
			)
			expect(hashes(skill)).toEqual(before)
		}
	})

	it("leaves every case's hash alone when the skill overrides a category weight (#637)", () => {
		const skill = goodSkill()
		const before = hashes(skill)
		writeFileSync(join(skill.folder, 'evals', 'evals.yaml'), `weights:\n  edge: 4\n${goodEvals}`)
		expect(hashes(skill)).toEqual(before)
	})

	it("changes a case's hash for an edit to a behavioral field (#628)", () => {
		const skill = goodSkill()
		const before = hashes(skill)
		for (const behavioral of ['network: [registry.npmjs.org]', 'guard: true', 'criteria: [C1]']) {
			writeFileSync(
				join(skill.folder, 'evals', 'evals.yaml'),
				withTwoPrs(`{ id: two-prs, prompt: write the notes, files: files/two-prs, ${behavioral} }`),
			)
			expect(hashes(skill).cases['two-prs']).not.toBe(before.cases['two-prs'])
		}
	})

	it("leaves a case's hash alone for an edit to a field no list classifies (#628)", () => {
		const skill = goodSkill()
		const before = hashes(skill)
		writeFileSync(
			join(skill.folder, 'evals', 'evals.yaml'),
			withTwoPrs('{ id: two-prs, prompt: write the notes, files: files/two-prs, flavor: new }'),
		)
		expect(hashes(skill)).toEqual(before)
	})

	it('changes a case for a change to its files folder or a shared rubric it tests', () => {
		const skill = goodSkill()
		const before = hashes(skill)
		writeFileSync(join(skill.folder, 'evals', 'files', 'two-prs', 'extra.md'), 'more')
		const files = hashes(skill)
		expect(files.cases['two-prs']).not.toBe(before.cases['two-prs'])
		writeFileSync(join(skill.folder, 'evals', 'evals.yaml'), goodEvals.replace('## Release notes', '## Notes'))
		expect(hashes(skill).cases['two-prs']).not.toBe(files.cases['two-prs'])
		expect(hashes(skill).cases['trigger-1']).toBe(before.cases['trigger-1'])
	})

	it('changes the root scope for a change to the body, and the trigger scope for one to the description', () => {
		const skill = goodSkill()
		const before = hashes(skill)
		const path = join(skill.folder, 'SKILL.md')
		const text = readFileSync(path, 'utf8')
		writeFileSync(path, `${text}\nOne more step.\n`)
		const body = hashes(skill)
		expect(body.scopes['root']).not.toBe(before.scopes['root'])
		expect(body.scopes['trigger']).toBe(before.scopes['trigger'])
		writeFileSync(path, text.replace(/description: (.*)/, 'description: $1 Also for changelogs.'))
		expect(hashes(skill).scopes['trigger']).not.toBe(before.scopes['trigger'])
	})

	it('reads a change only to whitespace or line wrapping as no change (R179)', () => {
		const skill = goodSkill()
		const before = hashes(skill)
		const path = join(skill.folder, 'SKILL.md')
		writeFileSync(path, readFileSync(path, 'utf8').replace(/ /g, '  ').replace(/\n\n/g, '\n\n\n'))
		expect(hashes(skill).scopes).toEqual(before.scopes)
	})
})

describe('inputHashes stubs (#484)', () => {
	const withStub = (reply: string) => {
		const evals = goodEvals.replace('files: files/two-prs }', 'files: files/two-prs, stubs: { spec: stubs/spec.md } }')
		return goodSkill({ 'evals/evals.yaml': evals, 'evals/stubs/spec.md': reply })
	}

	it('changes a case for a change to its stub file, as for its setup script, and no other case or scope', () => {
		const skill = withStub('first')
		const before = hashes(skill)
		writeFileSync(join(skill.folder, 'evals', 'stubs', 'spec.md'), 'second')
		const after = hashes(skill)
		expect(after.cases['two-prs']).not.toBe(before.cases['two-prs'])
		expect(after.cases['trigger-1']).toBe(before.cases['trigger-1'])
		expect(after.scopes).toEqual(before.scopes)
	})

	it('counts a stub file as the case own, so it does not change the folder inputs too', () => {
		const skill = withStub('first')
		const before = hashes(skill)
		writeFileSync(join(skill.folder, 'evals', 'stubs', 'spec.md'), 'second')
		expect(hashes(skill).inputs).toEqual(before.inputs)
	})
})

describe('inputHashes stubs with replies (#588)', () => {
	const withReplies = (pattern: string, reply: string) => {
		const evals = goodEvals.replace(
			'files: files/two-prs }',
			`files: files/two-prs, stubs: { spec: { replies: [{ matches: '${pattern}', reply-file: stubs/ask.md }], reply: rest } } }`,
		)
		return goodSkill({ 'evals/evals.yaml': evals, 'evals/stubs/ask.md': reply })
	}

	it('changes a case for a change to an entry or to a reply file it names, and not the folder inputs', () => {
		const skill = withReplies('^Ask', 'first')
		const before = hashes(skill)
		writeFileSync(join(skill.folder, 'evals', 'stubs', 'ask.md'), 'second')
		const after = hashes(skill)
		expect(after.cases['two-prs']).not.toBe(before.cases['two-prs'])
		expect(after.cases['trigger-1']).toBe(before.cases['trigger-1'])
		expect(after.inputs).toEqual(before.inputs)
		expect(hashes(withReplies('^Write', 'first')).cases['two-prs']).not.toBe(before.cases['two-prs'])
	})
})

describe('inputHashes caseRuns (#565)', () => {
	const evals = goodEvals.replace(
		'files: files/two-prs }',
		'files: files/two-prs, setup: setup/two-prs.sh, stubs: { spec: stubs/spec.md }, checks: { C2: [{ judge: names each PR }] } }',
	)
	const skill = () =>
		goodSkill({ 'evals/evals.yaml': evals, 'evals/setup/two-prs.sh': 'git init\n', 'evals/stubs/spec.md': 'stub' })
	const edit = (folder: string, path: string, change: (text: string) => string) => {
		const file = join(folder, path)
		writeFileSync(file, change(readFileSync(file, 'utf8')))
	}

	it('leaves the run hash alone when only how the case is graded changes: a rubric, its checks, its criteria, a mark', () => {
		const made = skill()
		const before = hashes(made)
		edit(made.folder, 'evals/evals.yaml', (text) =>
			text
				.replace('contains: "## Release notes"', 'contains: "## Notes"')
				.replace('judge: names each PR', 'judge: names each PR by number')
				.replace('files: files/two-prs,', 'files: files/two-prs, criteria: [C1, C2], fails: { C1: flaky },'),
		)
		const after = hashes(made)
		expect(before.caseRuns?.['two-prs']).toMatch(/^sha256:/)
		expect(after.cases['two-prs']).not.toBe(before.cases['two-prs'])
		expect(after.caseRuns?.['two-prs']).toBe(before.caseRuns?.['two-prs'])
	})

	it('changes the run hash for a change to the prompt, files, setup, or stubs', () => {
		const changes: [string, (text: string) => string][] = [
			['evals/evals.yaml', (text) => text.replace('prompt: write the notes', 'prompt: write the notes for 2.0')],
			['evals/files/two-prs/prs.json', () => '[{"title":"x"}]'],
			['evals/setup/two-prs.sh', () => 'git init -b main\n'],
			['evals/stubs/spec.md', () => 'another stub'],
		]
		for (const [path, change] of changes) {
			const made = skill()
			const before = hashes(made).caseRuns?.['two-prs']
			expect(before).toMatch(/^sha256:/)
			edit(made.folder, path, change)
			expect(hashes(made).caseRuns?.['two-prs'], path).not.toBe(before)
		}
	})
})
