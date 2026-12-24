import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { type ExpectedFile, readEvalSet } from './expected-result.js'
import { inputHashes } from './input-hashes.js'
import { optedInSkill, recordExpected, runReference, voiceGuide, voiceSkill } from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import { readExpectedFile } from './skill-test.js'
import { selectionLines, selectStale, withExplain } from './stale-cases.js'
import type { InputHashes } from './test-result.js'

describe('stale report of a skill that opts in (R181, R227, R229)', () => {
	const evalCriteria = ['C1', 'C2', 'C3']
	const read = (skill: { folder: string }): InputHashes =>
		inputHashes(readSkill(skill.folder) as SkillFiles, evalCriteria) as InputHashes
	const edit = (skill: { folder: string }, path: string, change: (text: string) => string) =>
		writeFileSync(join(skill.folder, path), change(readFileSync(join(skill.folder, path), 'utf8')))

	it('E1: makes entries stale when a skill opts in or out, naming the basis (R181)', () => {
		const skill = recordExpected(optedInSkill())
		const evalSet = readEvalSet(skill.folder, evalCriteria) as NonNullable<ReturnType<typeof readEvalSet>>
		const file = readExpectedFile(skill.folder, evalSet) as ExpectedFile
		expect(selectStale(evalSet, read(skill), file).stale).toEqual([])
		edit(skill, 'SKILL.md', (text) => text.replace('  ail: "1.0"\n', ''))
		const selection = selectStale(evalSet, read(skill), file)
		expect(selection.stale).toEqual(['overview', 'audit-one', 'write-two'])
		expect(selectionLines(selection).join('\n')).toContain(
			"how the scope's inputs are taken changed: edges to headings",
		)
	})

	it('E2: marks a case fresh by section apart from one fresh because nothing it could read changed (R229)', () => {
		const skill = recordExpected(optedInSkill())
		const evalSet = readEvalSet(skill.folder, evalCriteria) as NonNullable<ReturnType<typeof readEvalSet>>
		const file = readExpectedFile(skill.folder, evalSet) as ExpectedFile
		edit(skill, 'SKILL.md', (text) => text.replace('Nothing reaches this.', 'Still nothing.'))
		let selection = selectStale(evalSet, read(skill), file)
		expect(selection.stale).toEqual([])
		expect(selection.freshBySection).toEqual(['overview', 'audit-one', 'write-two'])
		const lines = selectionLines(selection).filter((line) => !line.startsWith('unresolved edge'))
		expect(lines).toEqual(['current: 3 cases not run', expect.stringContaining('fresh by section: 3 cases not run')])
		// An edit to a file no scope of these cases reads changes nothing they could read.
		edit(skill, 'SKILL.md', (text) => text.replace('Still nothing.', 'Nothing reaches this.'))
		edit(skill, 'references/audit.md', (text) => `${text}More.\n`)
		selection = selectStale(evalSet, read(skill), file)
		expect(selection.stale).toEqual(['audit-one'])
		expect(selection.freshBySection).toBeUndefined()
	})

	it('E2: does not read an edit to the description as fresh by section (R229)', () => {
		const skill = recordExpected(optedInSkill())
		const evalSet = readEvalSet(skill.folder, evalCriteria) as NonNullable<ReturnType<typeof readEvalSet>>
		const file = readExpectedFile(skill.folder, evalSet) as ExpectedFile
		edit(skill, 'SKILL.md', (text) => text.replace('Write or audit', 'Write and audit'))
		const selection = selectStale(evalSet, read(skill), file)
		expect(selection.freshBySection).toBeUndefined()
	})

	it('E3: lists each unresolved edge in the report (R227)', () => {
		const skill = recordExpected(optedInSkill())
		const evalSet = readEvalSet(skill.folder, evalCriteria) as NonNullable<ReturnType<typeof readEvalSet>>
		const lines = selectionLines(
			selectStale(evalSet, read(skill), readExpectedFile(skill.folder, evalSet) as ExpectedFile),
		)
		expect(lines.filter((line) => line.startsWith('unresolved edge: '))).toHaveLength(2)
	})

	it('E3: names an edge whose address matches sections under two parents, with each full id path (R227)', () => {
		const skill = recordExpected(
			optedInSkill({
				'references/write.md': '<!-- ail 1.0; depends: dup.md#inner -->\n# Write\n\n1. Read the pull requests.\n',
				'references/dup.md':
					'<!-- ail 1.0 -->\n# Dup\n\n## P\n<!-- ail depends: #p -->\n\n### Inner\n<!-- ail depends: #p/inner -->\n\nOne.\n\n## Q\n<!-- ail depends: #q -->\n\n### Inner\n<!-- ail depends: #q/inner -->\n\nTwo.\n',
			}),
		)
		const evalSet = readEvalSet(skill.folder, evalCriteria) as NonNullable<ReturnType<typeof readEvalSet>>
		const lines = selectionLines(
			selectStale(evalSet, read(skill), readExpectedFile(skill.folder, evalSet) as ExpectedFile),
		).filter((line) => line.startsWith('unresolved edge: '))
		expect(lines).toHaveLength(1)
		expect(lines[0]).toContain('dup.md#inner')
		expect(lines[0]).toContain('more than one section')
		expect(lines[0]).toContain('`dup/p/inner`, `dup/q/inner`')
	})

	it('E2: marks a case fresh by section for an edit to text of a reached reference that no scope reads (R229, R225, R232)', () => {
		const content = { text: voiceGuide }
		const options = runReference('voice.guide', () => content.text)
		const now = (skill: { folder: string }) =>
			inputHashes(readSkill(skill.folder) as SkillFiles, evalCriteria, options) as InputHashes
		const skill = recordExpected(voiceSkill(', ref:voice.guide#tone', true), undefined, options)
		const evalSet = readEvalSet(skill.folder, evalCriteria) as NonNullable<ReturnType<typeof readEvalSet>>
		const file = readExpectedFile(skill.folder, evalSet) as ExpectedFile
		content.text = content.text.replace('Other text.', 'Other words.')
		let selection = selectStale(evalSet, now(skill), file)
		expect(selection.stale).toEqual([])
		expect(selection.freshBySection).toEqual(['overview', 'audit-one', 'write-two'])
		// An edit inside what a scope reads is stale, and not fresh.
		content.text = content.text.replace('Tone text.', 'Tone words.')
		selection = selectStale(evalSet, now(skill), file)
		expect(selection.stale.length).toBeGreaterThan(0)
		// A linked file that opts in: its unreached section is outside the inputs too.
		const linked = recordExpected(optedInSkill())
		const set = readEvalSet(linked.folder, evalCriteria) as NonNullable<ReturnType<typeof readEvalSet>>
		const recorded = readExpectedFile(linked.folder, set) as ExpectedFile
		edit(linked, 'references/guide.md', (text) => text.replace('Second.', 'Second one.'))
		const after = selectStale(set, read(linked), recorded)
		expect(after.stale).toEqual([])
		expect(after.freshBySection).toEqual(['overview', 'audit-one', 'write-two'])
	})

	it('names the command that explains a case that went stale, and none for a case never run (R240)', () => {
		const stale = { stale: ['a', 'b'], current: 0 }
		const noEntry = { ...stale, scopes: [{ scope: 'root', cases: ['a', 'b'], noEntry: ['a', 'b'] }] }
		expect(withExplain(noEntry, 'x/SKILL.md')).toEqual(noEntry)
		const edited = {
			...stale,
			scopes: [{ scope: 'root', cases: ['a', 'b'], noEntry: ['a'], inputsChanged: ['SKILL.md body'] }],
		}
		const explained = withExplain(edited, 'my skills/SKILL.md')
		expect(explained.explain).toBe("cyber-agentkit instruction explain 'my skills/SKILL.md' --case b")
		expect(selectionLines(explained).at(-1)).toBe(
			`why a case is stale: run \`${explained.explain}\` to see everything it reads`,
		)
	})
})
