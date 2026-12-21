import { describe, expect, it } from 'vitest'
import { checkInstructionLanguage, usesInstructionLanguage } from './instruction-checks.js'
import { byId, goodSkillMd, makeSkill } from './skill-design.fixtures.js'

const optIn = (md: string) => md.replace('description:', 'metadata:\n  ail: "1.0"\ndescription:')
const optedMd = optIn(goodSkillMd)
const statuses = (files: Record<string, string>) =>
	Object.fromEntries(
		Object.entries(byId(checkInstructionLanguage(makeSkill(files)))).map(([id, outcome]) => [id, outcome.status]),
	)

describe('usesInstructionLanguage', () => {
	it('is false for a skill that does not opt in, and true for one that does in SKILL.md or in a reference', () => {
		expect(usesInstructionLanguage(makeSkill({ 'SKILL.md': goodSkillMd }))).toBe(false)
		expect(usesInstructionLanguage(makeSkill({ 'SKILL.md': optedMd }))).toBe(true)
		expect(
			usesInstructionLanguage(makeSkill({ 'SKILL.md': goodSkillMd, 'references/a.md': '<!-- ail 1.0 -->\n# A\n' })),
		).toBe(true)
	})
})

describe('checkInstructionLanguage', () => {
	it('passes a clean opted-in skill and skips the required sections it does not need', () => {
		expect(statuses({ 'SKILL.md': optedMd })).toEqual({
			'INL-1': 'pass',
			'INL-2': 'pass',
			'INL-3': 'pass',
			'INL-4': 'pass',
			'INL-5': 'skipped',
			'INL-6': 'skipped',
			'INL-7': 'pass',
		})
	})

	it('INL-1: fails a SKILL.md that declares the opt-in and does not parse into a model', () => {
		const md = goodSkillMd.replace('description:', 'metadata:\n  ail: []\ndescription:')
		const outcomes = byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': md })))
		expect(outcomes['INL-1']).toMatchObject({ status: 'fail', file: 'SKILL.md' })
	})

	it('INL-1: fails an id that is not a name', () => {
		const md = `${optedMd}\n## Extra\n<!-- ail id: Not A Name -->\n`
		expect(byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': md })))['INL-1']).toMatchObject({ status: 'fail' })
	})

	it('INL-2: fails a section id used twice under one parent, and names it', () => {
		const md = `${optedMd}\n## One\n<!-- ail id: dup -->\n\n## Two\n<!-- ail id: dup -->\n`
		expect(byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': md })))['INL-2']).toMatchObject({
			status: 'fail',
			message: expect.stringContaining('`dup`'),
		})
	})

	it('INL-2: fails an entry id that equals the id of a nested section of its address', () => {
		const md = `${optedMd}\n## One\n<!-- ail id: one -->\n\nText.\n<!-- ail id: dup -->\n\n### Inner\n<!-- ail id: dup -->\n`
		expect(byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': md })))['INL-2']).toMatchObject({
			status: 'fail',
			message: expect.stringContaining('`dup`'),
		})
	})

	it("INL-2: passes a criterion id used twice, since a criterion marker is not the language's (#731)", () => {
		const md = optedMd.replace('- **C2.**', '- **C1.**')
		expect(md).not.toBe(optedMd)
		expect(byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': md })))['INL-2']).toMatchObject({ status: 'pass' })
	})

	it('INL-2 and INL-3 apply to a reference that opts in, and pass the same id under different parents', () => {
		const ref =
			'<!-- ail 1.0 -->\n# A\n\n## X\n<!-- ail id: x -->\n### S\n<!-- ail id: s -->\n## Y\n<!-- ail id: y -->\n### S\n<!-- ail id: s -->\n'
		expect(statuses({ 'SKILL.md': goodSkillMd, 'references/a.md': ref })).toMatchObject({ 'INL-2': 'pass' })
		const dup = `${ref}## Z\n<!-- ail id: x -->\n`
		expect(
			byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': goodSkillMd, 'references/a.md': dup })))['INL-2'],
		).toMatchObject({
			status: 'fail',
			file: 'references/a.md',
		})
		const ambiguous = `${ref}## Link\n<!-- ail id: link; depends: #s -->\n`
		expect(
			byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': goodSkillMd, 'references/a.md': ambiguous })))['INL-3'],
		).toMatchObject({
			status: 'fail',
			file: 'references/a.md',
		})
	})

	it('INL-3 fails an address that matches more than one section, INL-4 one that matches none', () => {
		const md = `${optedMd}\n## X\n<!-- ail id: x -->\n### S\n<!-- ail id: s -->\n## Y\n<!-- ail id: y -->\n### S\n<!-- ail id: s -->\n## Link\n<!-- ail id: link; depends: #s, #nothing, references/gone.md -->\n`
		const outcomes = byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': md })))
		expect(outcomes['INL-3']).toMatchObject({ status: 'fail', message: expect.stringContaining('#s') })
		expect(outcomes['INL-3']?.message).not.toContain('#nothing')
		expect(outcomes['INL-4']).toMatchObject({ status: 'fail', message: expect.stringContaining('#nothing') })
		expect(outcomes['INL-4']?.message).toContain('references/gone.md')
	})

	it('INL-4 passes an edge to a section of another file of the skill', () => {
		const ref = '<!-- ail 1.0 -->\n# A\n\n## X\n<!-- ail id: x -->\n'
		const md = `${optedMd}\n## Link\n<!-- ail id: link; depends: references/a.md#x -->\n`
		expect(statuses({ 'SKILL.md': md, 'references/a.md': ref })['INL-4']).toBe('pass')
	})

	it('INL-5: fails a skill that routes to command files and has no commands section, and passes once it has one', () => {
		const router = `${optedMd}\n| Command | File |\n| --- | --- |\n| \`write\` | [write.md](references/write.md) |\n`
		const files = { 'references/write.md': '# Write\n' }
		expect(byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': router, ...files })))['INL-5']).toMatchObject({
			status: 'fail',
			file: 'SKILL.md',
		})
		const withSection = `${router}\n## Commands\n<!-- ail id: commands -->\n`
		expect(statuses({ 'SKILL.md': withSection, ...files })['INL-5']).toBe('pass')
	})

	it('INL-6: fails a skill with an eval suite and no done-when section, and passes once it has one', () => {
		const evals = { 'evals/evals.yaml': 'cases: []\n' }
		expect(byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': optedMd, ...evals })))['INL-6']).toMatchObject({
			status: 'fail',
		})
		const withSection = optedMd.replace('## Done when', '## Done when\n<!-- ail id: done-when -->')
		expect(statuses({ 'SKILL.md': withSection, ...evals })['INL-6']).toBe('pass')
	})

	it('skips the required sections when only a reference opts in', () => {
		const files = {
			'SKILL.md': goodSkillMd,
			'references/a.md': '<!-- ail 1.0 -->\n# A\n',
			'evals/evals.yaml': 'cases: []\n',
		}
		expect(statuses(files)).toMatchObject({ 'INL-5': 'skipped', 'INL-6': 'skipped' })
	})

	it('INL-7: warns when an opted-in file is not in canonical form, and names instruction format', () => {
		const md = `${optedMd}\n## Extra\n<!-- ail id: extra -->\nText.\n`
		expect(byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': md })))['INL-7']).toMatchObject({
			status: 'fail',
			file: 'SKILL.md',
			message: expect.stringContaining('instruction format SKILL.md'),
		})
	})

	it('INL-7: passes a canonical opted-in skill, and does not warn for a file format refuses', () => {
		expect(statuses({ 'SKILL.md': optedMd })['INL-7']).toBe('pass')
		const refused = `${optedMd}\n## One\n<!-- ail id: dup -->\n\n## Two\n<!-- ail id: dup -->\n`
		expect(byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': refused })))['INL-7']).toMatchObject({
			status: 'pass',
		})
	})

	it('INL-7: warns for a reference that opts in and is not canonical', () => {
		const files = {
			'SKILL.md': goodSkillMd,
			'references/a.md': '<!-- ail 1.0 -->\n# A\n## Extra\n<!-- ail id: extra -->\nText.\n',
		}
		expect(byId(checkInstructionLanguage(makeSkill(files)))['INL-7']).toMatchObject({
			status: 'fail',
			file: 'references/a.md',
		})
	})
})

describe('the opt-in of a skill (skill-design K19)', () => {
	it('E7: `metadata.ail` opts a skill in, and the untagged `metadata.instruction-lang` does not', () => {
		const old = goodSkillMd.replace('description:', 'metadata:\n  instruction-lang: "1.0"\ndescription:')
		expect(usesInstructionLanguage(makeSkill({ 'SKILL.md': old }))).toBe(false)
		expect(
			usesInstructionLanguage(
				makeSkill({ 'SKILL.md': goodSkillMd, 'references/a.md': '<!-- instruction-lang: 1.0 -->\n# A\n' }),
			),
		).toBe(false)
		expect(usesInstructionLanguage(makeSkill({ 'SKILL.md': optedMd }))).toBe(true)
	})
})
