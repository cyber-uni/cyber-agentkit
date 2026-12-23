import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { type ExpectedFile, readEvalSet } from './expected-result.js'
import {
	type InputOptions,
	inputHashes,
	runReferenceOptions,
	type ScopeClosures,
	scopeClosures,
} from './input-hashes.js'
import {
	optedInSkill,
	recordExpected,
	runReference,
	scopedSkill,
	tempFolder,
	voiceGuide,
	voiceSkill,
} from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import { readExpectedFile } from './skill-test.js'
import { selectStale } from './stale-cases.js'
import type { InputHashes } from './test-result.js'

const criteria = ['C1', 'C2', 'C3']
const read = (skill: { folder: string }, options: InputOptions = {}): InputHashes =>
	inputHashes(readSkill(skill.folder) as SkillFiles, criteria, options) as InputHashes
const edit = (skill: { folder: string }, path: string, from: string, to: string) => {
	const file = join(skill.folder, path)
	const text = readFileSync(file, 'utf8')
	expect(text).toContain(from)
	writeFileSync(file, text.replace(from, to))
}
const version = '  ail: "1.0"\n'
const declared = `${version}  ail.imports.ctl: references/audit.md\n  ail.implements.rec: ref:other@1\n`
const comment = '<!-- ail 1.0 -->'
const declaredComment = '<!-- ail 1.0; imports.ctl: audit.md; implements.rec: ref:other@1 -->'

describe('declarations of short keys are no input (skill-design/test R224, R226, R236, R238, R253 to R257)', () => {
	it('E14: leaves the scopes of a skill that opts in as they were, for a declaration in SKILL.md (R224, R226, R253)', () => {
		const skill = optedInSkill()
		const before = read(skill)
		edit(skill, 'SKILL.md', version, declared)
		const after = read(skill)
		expect(after.scopes).toEqual(before.scopes)
		expect(after.outside).not.toEqual(before.outside)
	})

	it('E14: leaves them for a declaration in the opt-in comment of a file read at its root or whole (R225, R226, R253)', () => {
		const skill = optedInSkill()
		const before = read(skill)
		edit(skill, 'references/guide.md', comment, declaredComment)
		edit(skill, 'references/write.md', '<!-- ail 1.0; depends', '<!-- ail 1.0; imports.ctl: audit.md; depends')
		const after = read(skill)
		expect(after.scopes).toEqual(before.scopes)
		expect(after.outside?.['root']).not.toBe(before.outside?.['root'])
		expect(after.outside?.['write']).not.toBe(before.outside?.['write'])
	})

	it('E14: leaves them for a declaration in the opt-in comment of a SKILL.md with no front matter (R224, R253)', () => {
		const skill = optedInSkill()
		const file = join(skill.folder, 'SKILL.md')
		const body = readFileSync(file, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '')
		// The body alone, as a skill whose front matter does not read is given.
		const hashed = (opened: string) => {
			writeFileSync(file, `${opened}\n${body}`)
			const read = { ...skill, frontmatter: undefined, body: `${opened}\n${body}` }
			// Where the text lies in the file is told as well, which an edit is matched by (instruction-explain R28).
			const closures = scopeClosures(read) as ScopeClosures
			expect(closures.scopes['root']?.covers['SKILL.md root text']?.texts).toMatchObject([{ spans: expect.any(Array) }])
			return inputHashes(read, criteria) as InputHashes
		}
		const before = hashed(comment)
		const after = hashed('<!-- ail 1.0; imports.ctl: references/audit.md -->')
		expect(Object.keys(before.scopes)).toContain('root')
		expect(after.scopes).toEqual(before.scopes)
	})

	it('E14: leaves them when the skill does not opt in and a file it reads does, whole or in an eval folder (R253)', () => {
		const file = (declares: string) => `---\nmetadata:\n${declares}---\n\n# Write\n\nFollow [the guide](style.md).\n`
		const skill = scopedSkill({
			'references/write.md': file(version),
			'evals/write/shared.md': `${comment}\n# Shared\n`,
		})
		const before = read(skill)
		expect(before.outside).toBeUndefined()
		// The path it declares is no plain path either, so the scope does not reach the file through it.
		edit(skill, 'references/write.md', version, declared)
		edit(skill, 'evals/write/shared.md', comment, declaredComment)
		const after = read(skill)
		expect(after.scopes).toEqual(before.scopes)
		expect(Object.keys(after.outside ?? {})).toEqual(['write'])
	})

	it('E14: makes the cases that read a file stale once for a last declaration beside a stray `;` (R253)', () => {
		const hashed = (opened: string) =>
			read(optedInSkill({ 'references/write.md': `${opened}\n# Write\n\nText.\n` })).scopes['write']
		const first = hashed('<!-- ail 1.0; imports.a: a.md; -->')
		expect(first).not.toBe(hashed('<!-- ail 1.0; -->'))
		const before = '<!-- ail 1.0; depends: notes.md; -->'
		expect(hashed(before.replace('depends', 'imports.a: a.md; depends'))).toBe(hashed(before))
		// Only that once: it reads as the comment `instruction format` writes, and another declaration changes nothing.
		expect(first).toBe(hashed('<!-- ail 1.0 -->'))
		expect(first).toBe(hashed('<!-- ail 1.0; imports.a: a.md; imports.b: b.md; -->'))
	})

	it('E14: counts what looks like a declaration where it declares nothing (R253, R256)', () => {
		const skill = scopedSkill({ 'references/write.md': '# Write\n\nText.\n' })
		const before = read(skill)
		edit(skill, 'references/write.md', '# Write', '<!-- ail imports.ctl: audit.md -->\n# Write')
		expect(read(skill).scopes['write']).not.toBe(before.scopes['write'])
	})

	it('E15: leaves the declarations of a reference loaded by name out, in its front matter and its comment (R236, R238, R253)', () => {
		const hashed = (depends: string, guide: string) =>
			read(
				voiceSkill(depends),
				runReference('voice.guide', () => guide),
			)
		const withDeclaration = voiceGuide.replace(version, declared)
		for (const depends of [', ref:voice.guide', ', ref:voice.guide#tone']) {
			const before = hashed(depends, voiceGuide)
			const after = hashed(depends, withDeclaration)
			expect(after.scopes).toEqual(before.scopes)
			expect(after.outside).not.toEqual(before.outside)
		}
		const inComment = (one: string) => voiceGuide.replace(/^---[\s\S]*?---\n\n/, `${one}\n`)
		expect(hashed(', ref:voice.guide', inComment(declaredComment)).scopes).toEqual(
			hashed(', ref:voice.guide', inComment(comment)).scopes,
		)
	})

	it('E15: counts the line that says what a reference implements (R254)', () => {
		const hashed = (guide: string) =>
			read(
				voiceSkill(', ref:voice.guide'),
				runReference('voice.guide', () => guide),
			)
		const line = voiceGuide.replace('name: voice.guide\n', 'name: voice.guide\nimplements: voice.contract@1\n')
		expect(hashed(line).inputs?.['root']?.['reference voice.guide front matter']).not.toBe(
			hashed(voiceGuide).inputs?.['root']?.['reference voice.guide front matter'],
		)
	})

	it('E14: leaves the declarations of a file a reference links out (R253)', () => {
		const folder = join(tempFolder('declared-'), 'references')
		mkdirSync(folder)
		const options: InputOptions = {
			...runReference('voice.guide', () => '# Voice\n\nSee [linked](linked.md).\n'),
			folderOf: () => folder,
		}
		const skill = voiceSkill(', ref:voice.guide')
		writeFileSync(join(folder, 'linked.md'), `${comment}\n# Linked\n`)
		const before = read(skill, options)
		writeFileSync(join(folder, 'linked.md'), `${declaredComment}\n# Linked\n`)
		const after = read(skill, options)
		expect(before.inputs?.['root']).toHaveProperty('reference voice.guide -> linked.md')
		expect(after.scopes).toEqual(before.scopes)
		expect(after.outside).not.toEqual(before.outside)
	})

	it('E16: covers no text of a declaration (R253)', () => {
		const skill = optedInSkill()
		edit(skill, 'SKILL.md', version, declared)
		edit(skill, 'references/guide.md', comment, declaredComment)
		const closures = scopeClosures(readSkill(skill.folder) as SkillFiles, {}, criteria) as ScopeClosures
		for (const path of ['SKILL.md', 'references/guide.md']) {
			const text = readFileSync(join(skill.folder, path), 'utf8')
			const read = Object.values(closures.scopes['root']?.covers ?? {})
				.flatMap(({ texts }) => texts)
				.filter(({ file }) => file === path)
				.flatMap(({ spans = [{ start: 0, end: text.length }] }) =>
					spans.map(({ start, end }) => text.slice(start, end)),
				)
				.join('')
			expect(read).toContain('ail')
			expect(read).not.toContain('imports.ctl')
			expect(read).not.toContain('implements.rec')
		}
	})
})

describe('front matter that writes a declaration twice (instruction-model/imports R5)', () => {
	const twice = (first: string, second = 'b.md') =>
		`  ail: "1.0"\n  ail.imports.ctl: ${first}\n  ail.imports.ctl: ${second}\n`

	it('E17: hashes a file as one that does not opt in, with every declaration in it counted (R5)', () => {
		const guide = (keys: string) =>
			optedInSkill({ 'references/guide.md': `---\nmetadata:\n${keys}---\n\n# Guide\n\nText.\n` })
		const before = read(guide(twice('a.md')))
		for (const other of [twice('c.md'), twice('a.md', 'c.md')])
			expect(read(guide(other)).scopes['root']).not.toBe(before.scopes['root'])
	})

	it('E17: hashes a skill by its SKILL.md as R178 says, each of the two declarations and the other keys counted (R5)', () => {
		const skill = optedInSkill()
		edit(skill, 'SKILL.md', version, twice('a.md'))
		const before = read(skill)
		expect(before.bases).toBeUndefined()
		edit(skill, 'SKILL.md', 'imports.ctl: b.md', 'imports.ctl: c.md')
		const second = read(skill)
		expect(second.scopes['root']).not.toBe(before.scopes['root'])
		edit(skill, 'SKILL.md', 'imports.ctl: a.md', 'imports.ctl: c.md')
		const first = read(skill)
		expect(first.scopes['root']).not.toBe(second.scopes['root'])
		edit(skill, 'SKILL.md', 'name: release-notes', 'name: release-notes\nlicense: MIT')
		expect(read(skill).scopes['root']).not.toBe(first.scopes['root'])
		// Each line of a value counts, those of the declaration the YAML reader drops included.
		const block = (item: string) => {
			const one = optedInSkill()
			edit(one, 'SKILL.md', version, twice(`\n    - ${item}`))
			return read(one).scopes['root']
		}
		expect(block('a.md')).not.toBe(block('c.md'))
		// The description is still the trigger scope's alone.
		const listed = read(skill)
		edit(skill, 'SKILL.md', 'Write or audit', 'Draft or audit')
		expect(read(skill).scopes['root']).toBe(listed.scopes['root'])
		expect(read(skill).scopes['trigger']).not.toBe(listed.scopes['trigger'])
	})

	it('E17: does not opt a reference loaded by name in by its comment, and counts its declarations (R5)', () => {
		const plugin = tempFolder('repeated-')
		mkdirSync(join(plugin, 'references'))
		const file = join(plugin, 'references', 'voice.guide.md')
		const layers = {
			layers: [{ tier: 'plugin' as const, origin: 'host' as const, plugin: 'demo', dir: join(plugin, 'references') }],
			harnesses: [],
		}
		const hashed = (text: string) => {
			writeFileSync(file, text)
			const skill = voiceSkill(', ref:voice.guide')
			return read(skill, runReferenceOptions(layers, skill.folder)).inputs?.['root'] ?? {}
		}
		const text = (keys: string, one: string) => `---\nmetadata:\n${keys}---\n\n${one}\n# Voice\n\nText.\n`
		const opted = hashed(`${declaredComment}\n# Voice\n\nText.\n`)
		const broken = hashed(text(twice('a.md'), declaredComment))
		const skill = voiceSkill(', ref:voice.guide#tone')
		writeFileSync(file, text(twice('a.md'), comment))
		const note = read(skill, runReferenceOptions(layers, skill.folder)).unresolvedEdges?.join()
		expect(note).toContain('a reference that cannot be read')
		expect(opted['reference voice.guide']).toBeDefined()
		expect(broken['reference voice.guide']).not.toBe(opted['reference voice.guide'])
		expect(broken['reference voice.guide']).not.toBe(hashed(text(twice('a.md'), comment))['reference voice.guide'])
		expect(hashed(`${comment}\n# Voice\n\nText.\n`)['reference voice.guide']).toBe(opted['reference voice.guide'])
	})
})

describe('a case after an edit to declarations alone (skill-design/test R181, R253, R257)', () => {
	const selected = (skill: SkillFiles, change: () => void) => {
		const recorded = recordExpected(skill)
		const evalSet = readEvalSet(recorded.folder, criteria) as NonNullable<ReturnType<typeof readEvalSet>>
		const file = readExpectedFile(recorded.folder, evalSet) as ExpectedFile
		change()
		return selectStale(evalSet, read(recorded), file)
	}

	it('E4: stays current and is listed fresh by section, when the skill opts in (R257)', () => {
		const skill = optedInSkill()
		const selection = selected(skill, () => edit(skill, 'SKILL.md', version, declared))
		expect(selection.stale).toEqual([])
		expect(selection.freshBySection).toEqual(['overview', 'audit-one', 'write-two'])
	})

	it('E4: stays current and is listed fresh by section, when only a file it reads opts in (R257)', () => {
		const files = (line: string) => ({ 'references/audit.md': `---\nmetadata:\n${line}---\n\n# Audit\n` })
		const added = scopedSkill(files(version))
		const removed = scopedSkill(files(declared))
		for (const [skill, change] of [
			[added, () => edit(added, 'references/audit.md', version, declared)],
			[removed, () => edit(removed, 'references/audit.md', declared, version)],
		] as const) {
			const selection = selected(skill, change)
			expect(selection.stale).toEqual([])
			expect(selection.freshBySection).toContain('audit-one')
			expect(selection.freshBySection).not.toContain('write-two')
		}
		expect(selected(added, () => {}).freshBySection).toBeUndefined()
	})
})
