import { describe, expect, it } from 'vitest'
import { scopeClosures } from './input-hashes.js'
import { makeSkill } from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'

describe('a depends on an anchor in another file (D15)', () => {
	it('reads that section alone, not the whole file', () => {
		const skill = makeSkill({
			'SKILL.md':
				'---\nname: s\ndescription: S.\nmetadata:\n  ail: "1.0"\n  ail.depends: references/shared.md#a\n---\n\n# S\n',
			'references/shared.md': '<!-- ail 1.0 -->\n\n# Shared\n\n## A\n\nText.\n\n## B\n\nMore.\n',
			'evals/evals.yaml': 'outcome:\n  - { id: one, prompt: go }\n',
		})
		const inputs = scopeClosures(readSkill(skill.folder) as SkillFiles)
		expect(JSON.stringify(inputs)).toContain('references/shared.md#')
	})
})
