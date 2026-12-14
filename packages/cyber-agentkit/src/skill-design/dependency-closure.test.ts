import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { outsideText } from './dependency-closure.js'
import { inputHashes } from './input-hashes.js'
import { optedInSkill } from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import type { InputHashes } from './test-result.js'

describe('dependency closure of a skill that opts in (R227)', () => {
	const evalCriteria = ['C1', 'C2', 'C3']
	const read = (skill: { folder: string }): InputHashes =>
		inputHashes(readSkill(skill.folder) as SkillFiles, evalCriteria) as InputHashes
	const edit = (skill: { folder: string }, path: string, change: (text: string) => string) =>
		writeFileSync(join(skill.folder, path), change(readFileSync(join(skill.folder, path), 'utf8')))
	const changed = (before: InputHashes, after: InputHashes) =>
		Object.keys(after.scopes).filter((scope) => before.scopes[scope] !== after.scopes[scope])
	const names = (inputs: InputHashes, scope: string) => Object.keys(inputs.inputs?.[scope] ?? {})

	it('E1: reaches a section with its whole subtree, the subsection with an id included (R227)', () => {
		const skill = optedInSkill()
		const before = read(skill)
		edit(skill, 'SKILL.md', (text) => text.replace('Use plain words.', 'Use short words.'))
		const after = read(skill)
		expect(
			Object.keys(after.inputs?.['root'] ?? {}).filter(
				(name) => after.inputs?.['root']?.[name] !== before.inputs?.['root']?.[name],
			),
		).toEqual(['SKILL.md#style'])
	})

	it('E2: counts a reached file that did not opt in as a whole file (R227)', () => {
		const skill = optedInSkill()
		const before = read(skill)
		expect(names(before, 'write')).toContain('references/notes.md')
		edit(skill, 'references/notes.md', (text) => `${text}More.\n`)
		expect(changed(before, read(skill))).toEqual(['write'])
	})

	it('E2: counts the file of an edge that does not resolve whole, and names the edge (R227)', () => {
		const skill = optedInSkill()
		const out = read(skill)
		expect(out.unresolvedEdges).toEqual([
			expect.stringContaining('`extra.md#nope` names a section its file does not declare'),
			expect.stringContaining('`missing.md` names a file that is not there'),
		])
		expect(names(out, 'write')).toEqual(
			expect.arrayContaining(['references/missing.md (unresolved edge)', 'references/extra.md']),
		)
		// The file whole stands for the section that is not there, so an edit to any of it stales the scope.
		expect(names(out, 'write')).not.toContain('references/extra.md#x')
		edit(skill, 'references/extra.md', (text) => text.replace('Text of x.', 'Text of ex.'))
		expect(changed(out, read(skill))).toEqual(['write'])
		writeFileSync(join(skill.folder, 'references', 'missing.md'), 'now it is there\n')
		expect(changed(out, read(skill))).toContain('write')
	})

	it('E3: ends on a cycle between sections (R227)', () => {
		const skill = optedInSkill({
			'references/write.md': '<!-- instruction-lang: 1.0; depends: shared.md#a -->\n# Write\n',
		})
		const out = read(skill)
		expect(names(out, 'write').filter((name) => name.startsWith('references/shared.md#'))).toEqual([
			'references/shared.md#a',
			'references/shared.md#b',
		])
	})

	it('E4: follows the edges of an opted-in file it reads whole, which a link reached (R225)', () => {
		const out = read(optedInSkill())
		// `write.md` is reached by the router row's link; its edges reach `SKILL.md#voice` and `shared.md#a`.
		expect(names(out, 'write')).toEqual(expect.arrayContaining(['SKILL.md#voice', 'references/shared.md#a']))
		expect(names(out, 'root')).toContain('references/guide.md')
	})

	it('E5: gives the text outside the ranges a scope reads (R229)', () => {
		const range = (start: number, end: number) => ({ start, end, startLine: 1, endLine: 1 })
		expect(outsideText('0123456789', [range(2, 4), range(6, 8)])).toBe('01\n45\n89')
		expect(outsideText('0123456789', [range(2, 4)], 3)).toBe('456789')
	})

	it('E2: reports an edge that leaves the skill folder or is not a valid target, and adds no input for either (R227)', () => {
		const skill = optedInSkill({
			'references/write.md': '<!-- instruction-lang: 1.0; depends: ../../x.md, #Bad_Id, notes.md#b#c -->\n# Write\n',
		})
		const out = read(skill)
		expect(out.unresolvedEdges).toEqual([
			expect.stringContaining('`#Bad_Id` is not a file'),
			expect.stringContaining('`../../x.md` names a file outside the skill folder'),
			expect.stringContaining('`notes.md#b#c` is not a file'),
		])
		expect(names(out, 'write').filter((name) => name.includes('x.md') || name.includes('Bad'))).toEqual([])
	})

	it('E2: leaves a built script out of the inputs without reporting it, and says a folder is a folder (R179, R227)', () => {
		const skill = optedInSkill({
			'scripts/run.mjs': 'console.log(1)\n',
			'references/write.md': '<!-- instruction-lang: 1.0; depends: ../scripts/run.mjs, ../scripts -->\n# Write\n',
		})
		const out = read(skill)
		expect(names(out, 'write')).not.toContain('scripts/run.mjs')
		expect(out.unresolvedEdges).toEqual([expect.stringContaining('`../scripts` names a folder, not a file')])
		expect(names(out, 'write')).not.toContain('scripts (unresolved edge)')
	})
})
