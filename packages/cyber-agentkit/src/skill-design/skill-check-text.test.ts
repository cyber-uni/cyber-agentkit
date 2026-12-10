import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const check = readFileSync(join(import.meta.dirname, '../../skills/skill/references/check.md'), 'utf8')

describe('the skill skill text: SHP-5 and SHP-6', () => {
	const step = check.slice(check.indexOf('To decide SHP-5 and SHP-6'), check.indexOf('To decide SHP-3'))

	it('resolves a named skill to its folder, then hands the reference commands that folder', () => {
		expect(step).toContain('`skill where <name>`')
		expect(step).toContain('`advise <skill folder>`')
		expect(step).toContain('`uses <skill folder>`')
		expect(step).not.toContain('audit')
	})

	it('keeps the front matter a skill-specific judgment of its own', () => {
		expect(step).toContain('a lead in the\n`description` is the trigger, which stays in the skill')
	})
})

describe('the skill skill text: what create and update write (#559 P3)', () => {
	const read = (path: string) => readFileSync(join(import.meta.dirname, '../..', path), 'utf8')
	const criteria = read('references/skill-design.aspects.criteria.md')
	const draft = criteria.slice(criteria.indexOf('## Draft'), criteria.indexOf('## Criteria'))

	it('drafts the Criteria as a `## Done when` section of `C<n>` items, never as prose', () => {
		expect(draft).toContain('Give each an ID, `C1`, `C2`')
		expect(draft).toContain('`## Done when`, one per line: `- **C1.** <statement>`')
	})

	it('has create write the Criteria as `## Done when`, and update add a criterion under it', () => {
		expect(read('skills/skill/references/create.md')).toContain('Write the Criteria as `## Done when`')
		expect(read('skills/skill/references/update.md')).toContain('a criterion under `## Done when`')
	})
})
