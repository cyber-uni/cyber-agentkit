import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkRepeatedGuidance, siblingSkills } from './repeated-guidance-checks.js'
import { goodSkill } from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'

const rules =
	'Write each commit subject in the imperative mood, at most seventy two characters, with no trailing period, then a blank line, then a body that explains why the change was made and what it replaces, wrapping each line at seventy two characters and naming any issue it closes on its own final line.'

/** A second skill in the same `skills` root as `skill`. */
function sibling(skill: SkillFiles, name: string, files: Record<string, string>): SkillFiles {
	const folder = join(dirname(skill.folder), name)
	for (const [path, text] of Object.entries(files)) {
		mkdirSync(dirname(join(folder, path)), { recursive: true })
		writeFileSync(join(folder, path), text)
	}
	return readSkill(folder) as SkillFiles
}

const withRules = (extra: string) =>
	`---\nname: other\ndescription: Use when the user asks for something quite different from release notes.\n---\n\n# Other\n\n${extra}\n`

describe('SHP-25: repeated guidance across sibling skills (#499)', () => {
	it('passes a skill with no siblings', () => {
		expect(checkRepeatedGuidance(goodSkill())).toEqual({ id: 'SHP-25', status: 'pass' })
	})

	it('names the sibling and the passage a skill repeats, whatever the line breaks', () => {
		const skill = goodSkill({ 'references/commit.md': `# Commit\n\n${rules}\n` })
		const other = sibling(skill, 'other', {
			'SKILL.md': withRules(rules.replace(/, /g, ',\n')),
		})
		const outcome = checkRepeatedGuidance(skill, [other])
		expect(outcome).toMatchObject({ id: 'SHP-25', status: 'fail' })
		expect(outcome.message).toContain('`other`')
		expect(outcome.message).toContain('write each commit subject')
		expect(siblingSkills(skill).map((item) => item.folderName)).toEqual(['other'])
	})

	it('passes a skill that points to a shared reference instead of repeating it', () => {
		const skill = goodSkill({ 'references/commit.md': '# Commit\n\nLoad `commit.rules` with the `reference` skill.\n' })
		const other = sibling(skill, 'other', { 'SKILL.md': withRules(rules) })
		expect(checkRepeatedGuidance(skill, [other])).toEqual({ id: 'SHP-25', status: 'pass' })
	})

	it('ignores a shared passage shorter than the threshold', () => {
		const skill = goodSkill({
			'references/commit.md': '# Commit\n\nWrite each commit subject in the imperative mood.\n',
		})
		const other = sibling(skill, 'other', {
			'SKILL.md': withRules('Write each commit subject in the imperative mood.'),
		})
		expect(checkRepeatedGuidance(skill, [other])).toEqual({ id: 'SHP-25', status: 'pass' })
	})
})
