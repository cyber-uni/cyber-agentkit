import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkInstructionFile } from '../instruction-language/check-instruction-file.js'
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
			'INL-8': 'pass',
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

	it('INL-8: warns when a section links to a file its depends does not list, and passes when the link is declared', () => {
		const files = { 'references/api.md': '# API\n' }
		const undeclared = `${optedMd}\n## Route\n<!-- ail id: route -->\n\nSee [api](references/api.md).\n`
		expect(byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': undeclared, ...files })))['INL-8']).toMatchObject({
			status: 'fail',
			file: 'SKILL.md',
			message: expect.stringContaining('references/api.md'),
		})
		const declared = `${optedMd}\n## Route\n<!-- ail id: route; depends: references/api.md -->\n\nSee [api](references/api.md).\n`
		expect(statuses({ 'SKILL.md': declared, ...files })['INL-8']).toBe('pass')
	})

	it('INL-8: a depends on a file declares a link to a section of it, and a depends on a section does not declare a link to the file', () => {
		const files = { 'references/api.md': '<!-- ail 1.0 -->\n# API\n\n## Auth\n<!-- ail id: auth -->\n' }
		const sectionLink = `${optedMd}\n## Route\n<!-- ail id: route; depends: references/api.md -->\n\nSee [auth](references/api.md#auth).\n`
		expect(statuses({ 'SKILL.md': sectionLink, ...files })['INL-8']).toBe('pass')
		const fileLink = `${optedMd}\n## Route\n<!-- ail id: route; depends: references/api.md#auth -->\n\nSee [api](references/api.md).\n`
		expect(byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': fileLink, ...files })))['INL-8']).toMatchObject({
			status: 'fail',
			message: expect.stringContaining('references/api.md'),
		})
	})

	it('INL-8: the depends of a section with no id declares the links of the text it is part of (#763)', () => {
		const files = { 'references/api.md': '# API\n' }
		const links = '<!-- ail depends: references/api.md -->\n\nSee [api](references/api.md).\n'
		expect(statuses({ 'SKILL.md': `${optedMd}\n## Links\n${links}`, ...files })['INL-8']).toBe('pass')
		const nested = `${optedMd}\n## Route\n<!-- ail id: route -->\n\n### Inner\n${links}`
		expect(statuses({ 'SKILL.md': nested, ...files })['INL-8']).toBe('pass')
		// What a section with an id declares is its own, not the root's.
		const elsewhere = `${optedMd}\n## Links\n\nSee [api](references/api.md).\n\n## Route\n<!-- ail id: route; depends: references/api.md -->\n`
		expect(statuses({ 'SKILL.md': elsewhere, ...files })['INL-8']).toBe('fail')
	})

	it('INL-8: a URL, a mailto link, a fence, and inline code raise no warning', () => {
		const md = `${optedMd}\n## Route\n<!-- ail id: route -->\n\nSee [site](https://example.com), [mail](mailto:a@b.c), and \`[api](references/api.md)\`.\n\n\`\`\`\n[api](references/api.md)\n\`\`\`\n`
		expect(statuses({ 'SKILL.md': md })['INL-8']).toBe('pass')
	})

	it('INL-8: a link in a nested section with no id is owned by the nearest section with an id', () => {
		const files = { 'references/api.md': '# API\n' }
		const md = `${optedMd}\n## Route\n<!-- ail id: route -->\n\n### Inner\n\nSee [api](references/api.md).\n`
		expect(byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': md, ...files })))['INL-8']).toMatchObject({
			status: 'fail',
			message: expect.stringContaining('references/api.md'),
		})
		const declared = `${optedMd}\n## Route\n<!-- ail id: route; depends: references/api.md -->\n\n### Inner\n\nSee [api](references/api.md).\n`
		expect(statuses({ 'SKILL.md': declared, ...files })['INL-8']).toBe('pass')
	})

	it('INL-8: an entry link is checked against that entry depends, not the section', () => {
		const files = { 'references/api.md': '# API\n' }
		const md = `${optedMd}\n## Route\n<!-- ail id: route; depends: references/api.md -->\n\nSee [api](references/api.md).\n<!-- ail id: note -->\n`
		expect(byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': md, ...files })))['INL-8']).toMatchObject({
			status: 'fail',
			message: expect.stringContaining('references/api.md'),
		})
		const declared = `${optedMd}\n## Route\n<!-- ail id: route -->\n\nSee [api](references/api.md).\n<!-- ail id: note; depends: references/api.md -->\n`
		expect(statuses({ 'SKILL.md': declared, ...files })['INL-8']).toBe('pass')
	})

	it('INL-8: warns for a reference that opts in and links outside its depends', () => {
		const files = {
			'SKILL.md': goodSkillMd,
			'references/a.md': '<!-- ail 1.0 -->\n# A\n\n## Route\n<!-- ail id: route -->\n\nSee [b](b.md).\n',
			'references/b.md': '# B\n',
		}
		expect(byId(checkInstructionLanguage(makeSkill(files)))['INL-8']).toMatchObject({
			status: 'fail',
			file: 'references/a.md',
			message: expect.stringContaining('b.md'),
		})
	})
})

describe('short keys in a skill (instruction-model/imports R3 to R7, R13, R17, R21)', () => {
	const declares = (lines: string) => optedMd.replace('  ail: "1.0"\n', `  ail: "1.0"\n${lines}`)
	const outcomes = (md: string, files: Record<string, string> = {}) =>
		byId(checkInstructionLanguage(makeSkill({ 'SKILL.md': md, 'references/a.md': '# A\n', ...files })))

	it('E10: INL-1 fails a declaration that cannot be used, and says why (R3, R4, R6, R13)', () => {
		for (const [lines, why] of [
			['  ail.imports.a: references/a.md\n  ail.implements.a: ref:other\n', 'already declared'],
			['  ail.imports.a.b: references/a.md\n', 'declares no short key'],
			['  ail.imports.a: references/a.md, references/b.md\n', 'names a list'],
			['  ail.imports.a: ref:recipe@1\n', 'version'],
		] as const) {
			const found = outcomes(declares(lines))
			expect(found['INL-1']).toMatchObject({ status: 'fail', message: expect.stringContaining(why) })
			expect(found['INL-4']).toMatchObject({ status: 'pass' })
		}
	})

	it('E10: INL-1 fails front matter that writes a declaration twice, in SKILL.md and in a reference (R5)', () => {
		const lines = '  ail.imports.a: references/a.md\n  ail.imports.a: references/b.md\n'
		const reference = `---\nmetadata:\n  ail: "1.0"\n${lines}---\n\n# B\n`
		for (const [file, found] of [
			['SKILL.md', outcomes(declares(lines))],
			['references/b.md', outcomes(goodSkillMd, { 'references/b.md': reference })],
		] as const)
			expect(found['INL-1']).toMatchObject({
				status: 'fail',
				file,
				message: expect.stringContaining('`ail.imports.a` twice'),
			})
	})

	it('E11: INL-4 fails a declared file that is not there and an address a key for a URL does not take (R7, R8)', () => {
		expect(outcomes(declares('  ail.imports.a: references/gone.md\n'))['INL-4']).toMatchObject({
			status: 'fail',
			message: expect.stringContaining('references/gone.md'),
		})
		const url = '  ail.imports.a: https://example.com/x#y\n  ail.depends: a#'
		expect(outcomes(declares(`${url}/z\n`))['INL-4']).toMatchObject({ status: 'fail' })
		expect(outcomes(declares(`${url}z\n`))['INL-4']).toMatchObject({ status: 'pass' })
	})

	it('E11: INL-4 says nothing of a declared file that is there, outside the skill folder (R17)', () => {
		const spec = '<!-- ail 1.0; imports.up: ../../other.md; imports.gone: ../../gone.md -->\n\n# Spec\n'
		const skill = makeSkill({ 'SKILL.md': optedMd, 'references/a.md': spec })
		writeFileSync(join(skill.folder, '..', 'other.md'), '# Other\n')
		const found = byId(checkInstructionLanguage(skill))['INL-4']
		expect(found?.message).toContain('gone.md')
		expect(found?.message).not.toContain('other.md')
		const absolute = (path: string) => {
			const files = { 'SKILL.md': optedMd, 'references/a.md': `<!-- ail 1.0; imports.up: ${path} -->\n\n# Spec\n` }
			return byId(checkInstructionLanguage(makeSkill(files)))['INL-4']
		}
		expect(absolute(join(skill.folder, '..', 'other.md'))).toMatchObject({ status: 'pass' })
		expect(absolute(join(skill.folder, '..', 'gone.md'))).toMatchObject({ status: 'fail' })
	})

	it('E13: INL-3 fails an address on a short key that names more than one section, and INL-4 does not (R19)', () => {
		const two =
			'<!-- ail 1.0 -->\n\n# D\n\n## A\n\n<!-- ail id: a -->\n\n### X\n\n<!-- ail id: x -->\n\n## B\n\n<!-- ail id: b -->\n\n### X\n\n<!-- ail id: x -->\n'
		const found = outcomes(declares('  ail.imports.k: references/d.md\n  ail.depends: k#x\n'), {
			'references/d.md': two,
		})
		expect(found['INL-3']).toMatchObject({ status: 'fail', message: expect.stringContaining('`k#x`') })
		expect(found['INL-4']).toMatchObject({ status: 'pass' })
	})

	it('E14: says of a file that writes a declaration twice that it cannot be read, not that it did not opt in (R5)', () => {
		const lines = '  ail.imports.a: references/a.md\n  ail.imports.a: references/a.md\n'
		const reference = `---\nmetadata:\n  ail: "1.0"\n${lines}---\n\n# B\n`
		const edge = outcomes(declares('  ail.depends: references/b.md#x\n'), { 'references/b.md': reference })['INL-4']
		expect(edge?.message).toContain('twice')
		expect(edge?.message).not.toContain('opt in')
		const own = outcomes(declares(lines))
		for (const id of ['INL-5', 'INL-6'])
			expect(own[id]).toMatchObject({ status: 'skipped', message: expect.stringContaining('twice') })
	})

	it('E15: says nothing of a tool key in the opt-in comment (R27)', () => {
		const files = { 'references/b.md': '<!-- ail 1.0; imports.pic: asset:logo.png; sdd.state: draft -->\n\n# B\n' }
		const text = files['references/b.md']
		const warned = checkInstructionFile(text, 'references/b.md')
		expect(warned.optedIn && warned.warnings.map(({ code }) => code)).toEqual(['misplaced-tool-key'])
		const found = Object.values(outcomes(optedMd, files))
		expect(found.filter(({ status }) => status === 'fail')).toEqual([])
		expect(JSON.stringify(found)).not.toMatch(/asset|sdd\.state/)
	})

	it('E12: INL-8 says nothing of a link a dependency covers through a short key (R21)', () => {
		const section = (depends: string) =>
			`${declares('  ail.imports.a: references/a.md\n')}\n## Extra\n\n<!-- ail id: extra${depends} -->\n\nRead [a](references/a.md).\n`
		expect(outcomes(section('; depends: a'))['INL-8']).toMatchObject({ status: 'pass' })
		expect(outcomes(section(''))['INL-8']).toMatchObject({ status: 'fail' })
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

describe('asset targets in a skill (instruction-check R29)', () => {
	const md = optedMd.replace('  ail: "1.0"\n', '  ail: "1.0"\n  ail.imports.t: asset:t.md\n  ail.depends: t\n')

	it('E16: INL-4 fails a dependency on an asset that is not there, when assets are looked for', () => {
		const skill = makeSkill({ 'SKILL.md': md })
		expect(byId(checkInstructionLanguage(skill, () => undefined))['INL-4']).toMatchObject({
			status: 'fail',
			message: expect.stringContaining('asset'),
		})
		expect(byId(checkInstructionLanguage(skill, () => '/x/t.md'))['INL-4']).toMatchObject({ status: 'pass' })
		expect(byId(checkInstructionLanguage(skill))['INL-4']).toMatchObject({ status: 'pass' })
	})

	it('E17: INL-7 leaves a file with an asset that is not there to INL-4, as format refuses it', () => {
		const loose = `${md}\n## Extra\n<!-- ail id: extra -->\nText.\n`
		const skill = makeSkill({ 'SKILL.md': loose })
		expect(byId(checkInstructionLanguage(skill, () => '/x/t.md'))['INL-7']).toMatchObject({ status: 'fail' })
		expect(byId(checkInstructionLanguage(skill, () => undefined))['INL-7']).toMatchObject({ status: 'pass' })
	})

	it('E16: INL-4 fails a declared asset that is not there, used or not', () => {
		const unused = optedMd.replace('  ail: "1.0"\n', '  ail: "1.0"\n  ail.imports.t: asset:t.md\n')
		const skill = makeSkill({ 'SKILL.md': unused })
		expect(byId(checkInstructionLanguage(skill, () => undefined))['INL-4']).toMatchObject({
			status: 'fail',
			message: expect.stringContaining('an asset that is not there'),
		})
		expect(byId(checkInstructionLanguage(skill, () => '/x/t.md'))['INL-4']).toMatchObject({ status: 'pass' })
	})
})
