import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { inputHashes } from './input-hashes.js'
import { makeSkill } from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import type { InputHashes } from './test-result.js'

const shared = (branches = 'Name them.', other = 'More.') =>
	`<!-- ail 1.0 -->\n\n# Shared\n\n## Branches\n\n${branches}\n\n## Other\n\n${other}\n`

/** The root scope's hash of a skill whose only edge is `target`, as it is and after each of the two edits. */
function hashes(target: string) {
	const skill = makeSkill({
		'SKILL.md': `---\nname: s\ndescription: S.\nmetadata:\n  ail: "1.0"\n  ail.depends: ${target}\n---\n\n# S\n`,
		'references/shared.md': shared(),
		'evals/evals.yaml': 'outcome:\n  - { id: one, prompt: go }\n',
	})
	const after = (text: string) => {
		writeFileSync(join(skill.folder, 'references/shared.md'), text)
		return (inputHashes(readSkill(skill.folder) as SkillFiles, []) as InputHashes).scopes['root']
	}
	return { before: after(shared()), branches: after(shared('Changed.')), other: after(shared(undefined, 'Changed.')) }
}

describe('a depends on an anchor in another file (D15)', () => {
	it('counts that section alone', () => {
		const { before, branches, other } = hashes('references/shared.md#branches')
		expect(other).toBe(before)
		expect(branches).not.toBe(before)
	})

	it('counts both plain headings when the depends names the file only', () => {
		const { before, branches, other } = hashes('references/shared.md')
		expect(other).not.toBe(before)
		expect(branches).not.toBe(before)
	})
})

describe("a bare name that the owner's section and a plugin's claim share (D10)", () => {
	const agents = (own = 'Ours.', theirs = 'Theirs.') =>
		`<!-- ail 1.0 -->\n\n# Shared\n\n## Shipping\n\n<!-- ail plugin: plug:releases -->\n\n${theirs}\n\n## Releases\n\n${own}\n`

	it("reads the owner's section for an eval case's inputs", () => {
		const skill = makeSkill({
			'SKILL.md':
				'---\nname: s\ndescription: S.\nmetadata:\n  ail: "1.0"\n  ail.depends: references/AGENTS.md#releases\n---\n\n# S\n',
			'references/AGENTS.md': agents(),
			'evals/evals.yaml': 'outcome:\n  - { id: one, prompt: go }\n',
		})
		const hash = (text: string) => {
			writeFileSync(join(skill.folder, 'references/AGENTS.md'), text)
			return (inputHashes(readSkill(skill.folder) as SkillFiles, []) as InputHashes).scopes['root']
		}
		const before = hash(agents())
		expect(hash(agents(undefined, 'Changed.'))).toBe(before)
		expect(hash(agents('Changed.'))).not.toBe(before)
	})
})
