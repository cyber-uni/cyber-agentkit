import { describe, expect, it } from 'vitest'
import { knownBy } from '../references/reference-loads.js'
import { checkReferenceLinks } from './reference-link-checks.js'
import { makeSkill } from './skill-design.fixtures.js'

const known = knownBy((name) => name === 'sdd.controllers')

function skillMd(metadata: string, body: string): string {
	return `---\nname: release-notes\ndescription: Write release notes.\n${metadata}---\n\n# Release notes\n\n${body}\n`
}

const declared = 'metadata:\n  references: sdd.controllers\n'

describe('checkReferenceLinks (SHP-27)', () => {
	it('fails a link to the bundled default of a reference the skill loads', () => {
		const skill = makeSkill({
			'SKILL.md': skillMd(
				declared,
				'Load these with the `reference` skill:\n\n- `sdd.controllers`: each controller ([default](references/sdd.controllers.default.md)).',
			),
			'references/sdd.controllers.default.md': 'Controllers.\n',
		})
		const outcome = checkReferenceLinks(skill, known)
		expect(outcome).toMatchObject({ id: 'SHP-27', status: 'fail', file: 'SKILL.md' })
		expect(outcome.message).toContain('references/sdd.controllers.default.md')
		expect(outcome.message).toContain('`sdd.controllers`')
		expect(outcome.message).toContain('the bundled defaults in `references/`')
	})

	it('fails a link a file under references/ writes, resolved against that file', () => {
		const skill = makeSkill({
			'SKILL.md': skillMd(
				declared,
				'Load `sdd.controllers` with the `reference` skill. See [steps](references/steps.md).',
			),
			'references/steps.md': 'Read [it](sdd.controllers.default.md).\n',
			'references/sdd.controllers.default.md': 'Controllers.\n',
		})
		expect(checkReferenceLinks(skill, known)).toMatchObject({ status: 'fail', file: 'references/steps.md' })
	})

	it('passes a skill that names the reference and describes the fallback without a link', () => {
		const skill = makeSkill({
			'SKILL.md': skillMd(
				declared,
				'Load `sdd.controllers` with the `reference` skill; when that cannot run, read the bundled defaults in `references/` instead.',
			),
			'references/sdd.controllers.default.md': 'Controllers.\n',
		})
		expect(checkReferenceLinks(skill, known)).toEqual({ id: 'SHP-27', status: 'pass' })
	})

	it('passes a link to a default of a name the skill does not load, and a link in a code fence', () => {
		const skill = makeSkill({
			'SKILL.md': skillMd(
				declared,
				'Load `sdd.controllers` with the `reference` skill.\n\nSee [notes](references/other.default.md).\n\n```\n[default](references/sdd.controllers.default.md)\n```',
			),
			'references/other.default.md': 'Other.\n',
			'references/sdd.controllers.default.md': 'Controllers.\n',
		})
		expect(checkReferenceLinks(skill, known).status).toBe('pass')
	})
})

describe('checkReferenceLinks links with a stray percent sign (#821)', () => {
	it('reads the link as written and still checks the others', () => {
		const skill = makeSkill({
			'SKILL.md': skillMd(declared, 'See [x](100%.md) and [default](references/sdd.controllers.default.md#100%).'),
			'references/sdd.controllers.default.md': 'Controllers.\n',
		})
		expect(checkReferenceLinks(skill, known)).toMatchObject({ status: 'fail', file: 'SKILL.md' })
	})
})
