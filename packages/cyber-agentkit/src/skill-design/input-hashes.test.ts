import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { referenceSkillFiles } from '../instruction-design/instruction-explain.fixtures.js'
import { modelText } from './dependency-closure.js'
import {
	inputHashes,
	runInputOptions,
	runMetadata,
	runReferenceOptions,
	type ScopeClosures,
	scopeClosures,
} from './input-hashes.js'
import {
	goodEvals,
	goodSkill,
	makeSkill,
	optedInSkill,
	optedInSkillFiles,
	scopedSkill,
	tempFolder,
} from './skill-design.fixtures.js'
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

describe('inputHashes for a skill that opts in (R178, R181, R224 to R228)', () => {
	const evalCriteria = ['C1', 'C2', 'C3']
	const read = (skill: { folder: string }): InputHashes =>
		inputHashes(readSkill(skill.folder) as SkillFiles, evalCriteria) as InputHashes
	const edit = (skill: { folder: string }, path: string, change: (text: string) => string) =>
		writeFileSync(join(skill.folder, path), change(readFileSync(join(skill.folder, path), 'utf8')))
	const changed = (before: InputHashes, after: InputHashes) =>
		Object.keys(after.scopes).filter((scope) => before.scopes[scope] !== after.scopes[scope])
	const names = (inputs: InputHashes, scope: string) => Object.keys(inputs.inputs?.[scope] ?? {})

	it('E1: leaves the root scope fresh for an edit to a section nothing reaches, and stales it for one inside (#662, R224)', () => {
		const skill = optedInSkill()
		const before = read(skill)
		edit(skill, 'SKILL.md', (text) => text.replace('Nothing reaches this.', 'Still nothing.'))
		expect(changed(before, read(skill))).toEqual([])
		edit(skill, 'SKILL.md', (text) => text.replace('Speak in the active voice.', 'Speak in the passive voice.'))
		expect(changed(before, read(skill))).toEqual(['write'])
		// The front matter's edge to `#style` is in the shared part every instructions file's scope reads (R226).
		edit(skill, 'SKILL.md', (text) => text.replace('Use plain words.', 'Use short words.'))
		expect(changed(before, read(skill))).toEqual(['root', 'audit', 'write'])
	})

	it('E1: takes the root scope from the text before the first section, the unowned text, and what the front matter reaches (R224)', () => {
		const skill = optedInSkill()
		const before = read(skill)
		expect(names(before, 'root')).toEqual(
			expect.arrayContaining(['SKILL.md front matter', 'SKILL.md root text', 'SKILL.md#style']),
		)
		expect(names(before, 'root')).not.toContain('SKILL.md#voice')
		edit(skill, 'SKILL.md', (text) => text.replace('**C2.** No merge', '**C2.** No merged'))
		expect(changed(before, read(skill))).toEqual(['root'])
		// The text before the first section is the shared part of an instructions file's scope too (R226).
		edit(skill, 'SKILL.md', (text) => text.replace('Route the request', 'Send the request'))
		expect(changed(before, read(skill))).toEqual(['root', 'audit', 'write'])
	})

	it('E2: reads a linked file that opts in as the root scope reads SKILL.md: its unowned text, not a section nothing reaches (R225)', () => {
		const skill = optedInSkill()
		const before = read(skill)
		expect(names(before, 'root')).toContain('references/guide.md')
		expect(names(before, 'root')).not.toContain('references/guide.md#two')
		// The link is in the text before the first section, which every instructions file's scope shares.
		edit(skill, 'references/guide.md', (text) => text.replace('Second.', 'Second one.'))
		expect(changed(before, read(skill))).toEqual([])
		edit(skill, 'references/guide.md', (text) => text.replace('# Guide', '# Guide book'))
		expect(changed(before, read(skill))).toEqual(['root', 'audit', 'write'])
	})

	it('E7: leaves the description of SKILL.md to the trigger scope, and reads no other description (R233)', () => {
		const skill = optedInSkill()
		const before = read(skill)
		edit(skill, 'SKILL.md', (text) => text.replace('Write or audit', 'Write and audit'))
		expect(changed(before, read(skill))).toEqual(['trigger'])
	})

	it('E7: leaves the scope fresh for an edit to the description in a linked opted-in file (R233)', () => {
		const skill = optedInSkill()
		const front = (description: string) => `---\ndescription: ${description}\nmetadata:\n  ail: "1.0"\n---\n\n# Guide\n`
		writeFileSync(join(skill.folder, 'references', 'guide.md'), front('One.'))
		const before = read(skill)
		writeFileSync(join(skill.folder, 'references', 'guide.md'), front('Two.'))
		expect(changed(before, read(skill))).toEqual([])
	})

	it('E8: covers the text of a reached file that no scope reads in the outside hash (R229)', () => {
		const skill = optedInSkill()
		const before = read(skill)
		edit(skill, 'references/guide.md', (text) => text.replace('Second.', 'Second one.'))
		const after = read(skill)
		expect(changed(before, after)).toEqual([])
		expect(after.outside?.['root']).not.toBe(before.outside?.['root'])
	})

	it('E3: takes an instructions file whole, and what its edges reach, and no heading decides anything (R226)', () => {
		const skill = optedInSkill()
		const before = read(skill)
		const write = names(before, 'write')
		expect(write).toEqual(
			expect.arrayContaining([
				'references/write.md',
				'references/style.md',
				'SKILL.md shared text',
				'SKILL.md#voice',
				'references/shared.md#a',
				'references/shared.md#b',
			]),
		)
		expect(write.filter((name) => name.startsWith('SKILL.md ## '))).toEqual([])
		expect(names(before, 'audit')).not.toContain('SKILL.md#voice')
		edit(skill, 'references/shared.md', (text) => text.replace('Text of b.', 'Text of bee.'))
		expect(changed(before, read(skill))).toEqual(['write'])
	})

	it('E4: keeps the trigger scope and every case as for a skill that does not opt in (R228)', () => {
		const opted = read(optedInSkill())
		const plain = read(
			optedInSkill({
				'SKILL.md': (optedInSkillFiles['SKILL.md'] as string)
					.replace('  ail: "1.0"\n', '')
					.replace(/<!-- ail id: \w+ -->\n/g, ''),
			}),
		)
		expect(opted.scopes['trigger']).toBe(plain.scopes['trigger'])
		expect(opted.cases).toEqual(plain.cases)
		expect(plain.bases).toBeUndefined()
	})

	it('E5: records the basis of each scope taken by edges, and no basis for one taken by headings (R181)', () => {
		expect(read(optedInSkill()).bases).toEqual({ root: 'edges', write: 'edges', audit: 'edges' })
		expect(read(scopedSkill()).bases).toBeUndefined()
	})

	it('E6: a skill that does not opt in keeps the heading basis, with no basis recorded and each section a scope names an input (R178)', () => {
		const out = read(scopedSkill())
		expect(out.bases).toBeUndefined()
		expect(out.outside).toBeUndefined()
		expect(out.unresolvedEdges).toBeUndefined()
		expect(names(out, 'write')).toContain('SKILL.md ## Done when')
		expect(names(out, 'root')).toContain('SKILL.md body')
	})

	it('E3: follows the edges the shared part of SKILL.md declares, in its front matter and before the first section (R226)', () => {
		const skill = optedInSkill()
		const before = read(skill)
		expect(names(before, 'write')).toContain('SKILL.md#style')
		expect(names(before, 'audit')).toContain('SKILL.md#style')
		edit(skill, 'SKILL.md', (text) => text.replace('Keep lines short.', 'Keep lines brief.'))
		expect(changed(before, read(skill))).toEqual(['root', 'audit', 'write'])
		const annotated = optedInSkill({
			'SKILL.md': (optedInSkillFiles['SKILL.md'] as string)
				.replace('  ail.depends: "#style"\n', '')
				.replace('# Release notes\n', '# Release notes\n<!-- ail depends: #unused -->\n'),
		})
		expect(names(read(annotated), 'audit')).toContain('SKILL.md#unused')
		expect(names(read(annotated), 'audit')).not.toContain('SKILL.md#style')
	})

	it('E3: reads the shared text from the preamble, whatever a comment or a fence holds (R226)', () => {
		const skill = optedInSkill({
			'SKILL.md': (optedInSkillFiles['SKILL.md'] as string).replace(
				'Route the request to one command, and follow its file.',
				'Route the request.\n\n<!--\n## Hidden\n-->\n\nKeep it brief.\n\n~~~\n## Fenced\n~~~\n\nThen stop.',
			),
		})
		const before = read(skill)
		edit(skill, 'SKILL.md', (text) => text.replace('Keep it brief.', 'Keep it short.'))
		edit(skill, 'SKILL.md', (text) => text.replace('Then stop.', 'Then halt.'))
		expect(changed(before, read(skill))).toEqual(['root', 'audit', 'write'])
	})

	it('E1: keeps an id-less section root text when the title carries an id, and still reaches the title subtree by an edge (R224, R227)', () => {
		const files = (depends: string) =>
			(optedInSkillFiles['SKILL.md'] as string)
				.replace('# Release notes\n', '# Release notes\n<!-- ail id: top -->\n')
				.replace('  ail.depends: "#style"\n', depends)
		const skill = optedInSkill({ 'SKILL.md': files('') })
		const before = read(skill)
		edit(skill, 'SKILL.md', (text) => text.replace('**C2.** No merge', '**C2.** No merged'))
		expect(changed(before, read(skill))).toEqual(['root'])
		const reached = optedInSkill({ 'SKILL.md': files('  ail.depends: "#top"\n') })
		expect(names(read(reached), 'root')).toContain('SKILL.md#top')
	})
})

describe('scopeClosures (instruction-explain R8, R13)', () => {
	const evalCriteria = ['C1', 'C2', 'C3']
	const both = (skill: SkillFiles) => {
		const read = readSkill(skill.folder) as SkillFiles
		return {
			hashed: inputHashes(read, evalCriteria) as InputHashes,
			closures: scopeClosures(read) as ScopeClosures,
		}
	}

	it('E9: names for each scope the inputs inputHashes hashes, what it reads whole, and the edges it walked that did not resolve', () => {
		const { hashed, closures } = both(optedInSkill())
		expect(Object.keys(closures.scopes)).toEqual(Object.keys(hashed.inputs ?? {}))
		for (const [scope, read] of Object.entries(closures.scopes)) expect(read.inputs).toEqual(hashed.inputs?.[scope])
		expect(closures.scopeOf).toEqual(hashed.scopeOf)
		expect(closures.scopes['write']?.whole).toEqual(
			expect.arrayContaining(['references/write.md', 'references/notes.md', 'references/extra.md']),
		)
		expect(closures.scopes['write']?.unresolved).toEqual([
			expect.stringContaining('`extra.md#nope` names a section its file does not declare'),
			expect.stringContaining('`missing.md` names a file that is not there'),
		])
		expect(closures.scopes['audit']?.unresolved).toEqual([])
		expect([...new Set(Object.values(closures.scopes).flatMap((read) => read.unresolved))].sort()).toEqual(
			hashed.unresolvedEdges,
		)
	})

	it('E9: for a skill that does not opt in, names the inputs inputHashes hashes, each reached file read whole', () => {
		const { hashed, closures } = both(scopedSkill())
		for (const [scope, read] of Object.entries(closures.scopes)) expect(read.inputs).toEqual(hashed.inputs?.[scope])
		expect(closures.scopes['write']?.whole).toContain('references/write.md')
	})

	it('E9: answers why the evals cannot be read', () => {
		const skill = optedInSkill({ 'evals/evals.yaml': 'trigger: [' })
		expect(scopeClosures(readSkill(skill.folder) as SkillFiles)).toEqual({
			code: 'evals-invalid',
			problem: expect.stringContaining('evals/evals.yaml is not valid YAML'),
		})
	})
})

describe('scopeClosures beside the scope inputs (instruction-explain R8, R12)', () => {
	it('E9: names the opted-in files read at their root only, counts the files of an eval folder as read whole, and gives each case the paths it owns', () => {
		const skill = optedInSkill({ 'evals/notes.md': 'Notes no case owns.\n' })
		const closures = scopeClosures(readSkill(skill.folder) as SkillFiles) as ScopeClosures
		// The root scope links `references/guide.md`, which opts in, so it reads its root only.
		expect(closures.scopes['root']?.root).toEqual(['references/guide.md'])
		expect(closures.scopes['root']?.whole).toContain('evals/notes.md')
		expect(closures.scopes['root']?.inputs).toHaveProperty(['evals/notes.md'])
		expect(closures.owned['write-two']).toEqual([join(skill.folder, 'evals', 'write', 'files', 'write-two')])
		expect(closures.owned['overview']).toBeUndefined()
	})

	it("E10: names each case's own definition from the pass that hashes it: its entry, the rubrics it tests, and its files folder", () => {
		const skill = optedInSkill()
		const closures = scopeClosures(readSkill(skill.folder) as SkillFiles, {}, ['C1', 'C2', 'C3']) as ScopeClosures
		expect(closures.definitions['write-two']).toEqual({
			entry: 'evals/write/evals.yaml',
			rubrics: ['C1', 'C2'],
			files: 'evals/write/files/write-two',
			stubs: [],
		})
		expect(closures.definitions['overview']).toEqual({ entry: 'evals/evals.yaml', rubrics: ['C1'], stubs: [] })
		expect(closures.definitions['fire-audit']).toEqual({ entry: 'evals/evals.yaml', rubrics: [], stubs: [] })
	})
})

describe('runInputOptions (instruction-explain R22)', () => {
	const layers = { layers: [], harnesses: [] } as unknown as Parameters<typeof runInputOptions>[0]

	it('E11: gives the options a run hashes with, the skills of dependency plugins on Claude Code only', async () => {
		const skill = optedInSkill()
		let asked = 0
		const installed = async () => {
			asked++
			return []
		}
		const claude = await runInputOptions(layers, skill.folder, { harness: 'claude-code', installed })
		expect(claude.otherSkills).toEqual([])
		expect(asked).toBe(1)
		const codex = await runInputOptions(layers, skill.folder, { harness: 'codex', installed })
		expect(codex.otherSkills).toEqual([])
		expect(asked).toBe(1)
		expect(typeof claude.resolve).toBe('function')
		expect(typeof claude.folderOf).toBe('function')
		const read = readSkill(skill.folder) as SkillFiles
		expect(inputHashes(read, ['C1'], claude)).toEqual(inputHashes(read, ['C1'], codex))
	})

	it('E11: gives the composed front matter of a named reference, which the content a run resolves does not hold (reference K49)', async () => {
		const skill = makeSkill(referenceSkillFiles(true), 'reference-demo')
		const options = await runInputOptions(layers, skill.folder, { harness: 'codex', installed: async () => [] })
		expect(options.resolve?.('demo.front')).not.toMatch(/^\s*ail:/m)
		expect(options.metadataOf?.('demo.front')).toMatchObject({ metadata: { ail: '1.0' } })
		expect(runMetadata(layers, skill.folder)('no.such')).toBeUndefined()
	})

	it('E13: gives skill check and skill migrate the same options as a run, folder of each reference included (#715)', async () => {
		const skill = makeSkill(referenceSkillFiles(true), 'reference-demo')
		const shared = runReferenceOptions(layers, skill.folder)
		const run = await runInputOptions(layers, skill.folder, { harness: 'codex', installed: async () => [] })
		expect(Object.keys(shared).sort()).toEqual(['assetFile', 'folderOf', 'metadataOf', 'resolve'])
		expect(shared.folderOf('demo.links')).toBe(run.folderOf?.('demo.links'))
		expect(shared.folderOf('demo.links')).toBeTypeOf('string')
		expect(shared.folderOf('no.such')).toBeUndefined()
		const read = readSkill(skill.folder) as SkillFiles
		expect(inputHashes(read, ['C1'], shared)).toEqual(inputHashes(read, ['C1'], run))
	})
})

describe('scopeClosures: the text each input hashes (instruction-explain R28)', () => {
	const textOf = (skill: SkillFiles, file: string) => modelText(readFileSync(join(skill.folder, file), 'utf8'))
	const at = (text: string, part: string) => ({ start: text.indexOf(part), end: text.indexOf(part) + part.length })

	it('E12: gives each input of each scope the text it hashes, from the pass that hashes it', () => {
		for (const skill of [optedInSkill(), scopedSkill()]) {
			const read = readSkill(skill.folder) as SkillFiles
			const closures = scopeClosures(read) as ScopeClosures
			for (const scope of Object.values(closures.scopes))
				expect(Object.keys(scope.covers).sort()).toEqual(Object.keys(scope.inputs).sort())
		}
	})

	it('E12: places the parts of SKILL.md: a router row, the description, the root text without the rows, and a section', () => {
		const skill = optedInSkill()
		const text = textOf(skill, 'SKILL.md')
		const closures = scopeClosures(readSkill(skill.folder) as SkillFiles) as ScopeClosures
		const row = '| `write` | [write.md](references/write.md) |\n'
		expect(closures.scopes['write']?.covers['SKILL.md router row for references/write.md']).toEqual({
			read: 'part',
			texts: [{ file: 'SKILL.md', spans: [at(text, row)] }],
		})
		const description =
			'description: Write or audit release notes for a release. Not for summarizing one pull request.\n'
		expect(closures.scopes['trigger']?.covers['description']?.texts).toEqual([
			{ file: 'SKILL.md', spans: [at(text, description)] },
		])
		const rootText = closures.scopes['root']?.covers['SKILL.md root text']?.texts[0]?.spans ?? []
		const rowAt = at(text, row)
		expect(rootText.some((span) => span.start < rowAt.end && rowAt.start < span.end)).toBe(false)
		expect(
			rootText.some(
				(span) => span.start <= text.indexOf('# Release notes') && text.indexOf('# Release notes') < span.end,
			),
		).toBe(true)
		// The front matter depends on `#style`, so the root scope reads that section and its subtree.
		const style = closures.scopes['root']?.covers['SKILL.md#style']
		expect(style?.read).toBe('part')
		expect(style?.texts[0]?.spans).toEqual([{ start: text.indexOf('## Style'), end: text.indexOf('## Voice') }])
	})

	it('E12: tells a file read whole, at its root only, and a reference split by its headings, each in its own file', () => {
		const opted = scopeClosures(readSkill(optedInSkill().folder) as SkillFiles) as ScopeClosures
		expect(opted.scopes['write']?.covers['references/write.md']).toEqual({
			read: 'whole',
			texts: [{ file: 'references/write.md' }],
		})
		expect(opted.scopes['root']?.covers['references/guide.md']?.read).toBe('root')
		const skill = scopedSkill({
			'SKILL.md':
				'---\nname: release-notes\ndescription: Write release notes. Not for anything else.\nmetadata:\n  references: demo.guide\n---\n\n# Release notes\n\nLoad `demo.guide` for its Tone.\n',
			'references/demo.guide.default.md': '# Guide\n\nRoot.\n\n## Tone\n\nPlain.\n\n## Other\n\nOther.\n',
		})
		const content = readFileSync(join(skill.folder, 'references', 'demo.guide.default.md'), 'utf8')
		const read = scopeClosures(readSkill(skill.folder) as SkillFiles, {
			resolve: (name) => (name === 'demo.guide' ? content : undefined),
		}) as ScopeClosures
		expect(read.scopes['root']?.covers['reference demo.guide ## Tone']).toEqual({
			read: 'part',
			texts: [{ file: 'ref:demo.guide', spans: [at(content, '## Tone\n\nPlain.\n\n')] }],
		})
		expect(read.scopes['root']?.covers['reference demo.guide']?.texts).toEqual([
			{ file: 'ref:demo.guide', spans: [at(content, '# Guide\n\nRoot.\n\n')] },
		])
	})

	it("E12: names the cases whose rubrics follow the skill's criteria list, and where the list lies", () => {
		const skill = optedInSkill({
			'evals/audit/evals.yaml': 'outcome:\n  - { id: audit-one, prompt: audit the notes }\n',
		})
		const text = textOf(skill, 'SKILL.md')
		const closures = scopeClosures(readSkill(skill.folder) as SkillFiles, {}, ['C1', 'C2', 'C3']) as ScopeClosures
		// `audit-one` names no criteria, so the rubrics it tests follow the list; the others name their own.
		expect(closures.criteria.cases).toEqual(['audit-one'])
		expect(closures.criteria.texts).toEqual([
			{ file: 'SKILL.md', spans: [{ start: text.indexOf('## Done when'), end: text.length }] },
		])
	})
})

describe('the assets a run reads (#795)', () => {
	it("E18: reads the folders beside the references ones: managed, the developed plugin's, and the skill's own last", () => {
		const root = tempFolder('ak-plugin-')
		const put = (path: string, text: string) => {
			mkdirSync(join(root, path, '..'), { recursive: true })
			writeFileSync(join(root, path), text)
		}
		put('.claude-plugin/plugin.json', '{"name":"pl"}')
		put('skills/s/SKILL.md', '---\nname: s\ndescription: d\n---\n')
		for (const path of ['assets/shared.md', 'assets/both.md', 'skills/s/assets/both.md', 'skills/s/assets/own.md'])
			put(path, 'x\n')
		put('managed/assets/own.md', 'y\n')
		const layers = { layers: [{ tier: 'managed' as const, dir: join(root, 'managed/references') }], harnesses: [] }
		const { assetFile } = runReferenceOptions(layers as never, join(root, 'skills/s'))
		expect(['shared.md', 'pl/shared.md', 'both.md', 'own.md', 'gone.md'].map((name) => assetFile?.(name))).toEqual([
			join(root, 'assets/shared.md'),
			join(root, 'assets/shared.md'),
			join(root, 'assets/both.md'),
			join(root, 'managed/assets/own.md'),
			undefined,
		])
	})
})
