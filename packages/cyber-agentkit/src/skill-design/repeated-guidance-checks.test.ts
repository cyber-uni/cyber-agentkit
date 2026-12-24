import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { bundleDefaults } from '../references/reference-bundle.js'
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

describe('SHP-25: the default copies `reference defaults` writes (#784)', () => {
	const load = 'Load `commit.rules` with the `reference` skill.\n'
	const file = 'references/commit.rules.default.md'

	/** A plugin holding `skills/release-notes` and `skills/other`, both loading the plugin's `commit.rules`. */
	function plugin() {
		const skill = goodSkill({ 'references/use.md': load })
		const other = sibling(skill, 'other', { 'SKILL.md': withRules(load) })
		const root = dirname(dirname(skill.folder))
		writeFileSync(join(root, 'plugin.json'), '{ "name": "demo" }')
		mkdirSync(join(root, 'references'), { recursive: true })
		writeFileSync(join(root, 'references/commit.rules.md'), `# Commit\n\n${rules}\n`)
		for (const { folder } of [skill, other]) bundleDefaults({ folder, pluginRoot: root, write: true })
		const check = () => checkRepeatedGuidance(readSkill(skill.folder) as SkillFiles, siblingSkills(skill))
		return { root, skill, other, check }
	}

	it('passes two skills that each hold the generated copy of one plugin reference', () => {
		expect(plugin().check()).toEqual({ id: 'SHP-25', status: 'pass' })
	})

	it('passes the generated copy of the metadata file of a data reference', () => {
		const { root, skill, other, check } = plugin()
		writeFileSync(join(root, 'references/commit.types.yaml'), 'types: []\n')
		writeFileSync(join(root, 'references/commit.types.meta.md'), `# Types\n\n${rules}\n`)
		for (const { folder } of [skill, other]) {
			writeFileSync(join(folder, 'references/types.md'), 'Load `commit.types` with the `reference` skill.\n')
			bundleDefaults({ folder, pluginRoot: root, write: true })
		}
		expect(check()).toEqual({ id: 'SHP-25', status: 'pass' })
	})

	it('fails a copy that has drifted from the plugin reference', () => {
		const { skill, check } = plugin()
		const path = join(skill.folder, file)
		writeFileSync(path, `${readFileSync(path, 'utf8')}\nOne more line of its own.\n`)
		expect(check()).toMatchObject({ status: 'fail', file })
	})

	it('fails a hand-written `.default.md` file that no plugin reference owns', () => {
		const { skill, other, check } = plugin()
		for (const { folder } of [skill, other])
			writeFileSync(join(folder, 'references/notes.default.md'), `# Notes\n\n${rules}\n`)
		expect(check().message).toContain('references/notes.default.md repeats')
		expect(check().message).not.toContain(`${file} repeats`)
	})

	it('fails a hand-written passage that repeats the copy a sibling holds', () => {
		const { skill, check } = plugin()
		writeFileSync(join(skill.folder, 'references/use.md'), `${load}\n${rules}\n`)
		expect(check()).toMatchObject({ status: 'fail', file: 'references/use.md' })
	})

	it('fails the copies when no plugin manifest is above the skill', () => {
		const { root, check } = plugin()
		rmSync(join(root, 'plugin.json'))
		expect(check()).toMatchObject({ status: 'fail', file })
	})
})
