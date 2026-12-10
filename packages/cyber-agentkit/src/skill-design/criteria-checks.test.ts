import { describe, expect, it } from 'vitest'
import { checkCriteria, proseDoneCondition } from './criteria-checks.js'
import { byId, goodSkill, goodSkillMd, makeSkill, routerSkillFiles } from './skill-design.fixtures.js'
import { criteriaItems } from './skill-files.js'

describe('checkCriteria', () => {
	it('passes a Done when list of unique C<n> items', () => {
		expect(checkCriteria(goodSkill()).map((outcome) => outcome.status)).toEqual(['pass', 'pass'])
	})

	it('fails CRI-1 with no Done when section, or an empty one, and leaves CRI-2 not checked', () => {
		const none = byId(checkCriteria(makeSkill({ 'SKILL.md': goodSkillMd.replace(/## Done when[\s\S]*/, '') })))
		expect(none['CRI-1']).toMatchObject({
			status: 'fail',
			message: expect.stringContaining('no `## Done when` section, and every skill needs one'),
		})
		expect(none['CRI-1']?.message).toContain('`- **C1.** <a statement true or false of the result>`')
		expect(none['CRI-2']).toMatchObject({ status: 'not-checked' })
		const empty = byId(checkCriteria(makeSkill({ 'SKILL.md': goodSkillMd.replace(/- \*\*C[\s\S]*/, '') })))
		expect(empty['CRI-1']).toMatchObject({
			status: 'fail',
			message: expect.stringContaining('that does; add at least one item as `- **C1.**'),
		})
	})

	it('fails CRI-2 for an item without an ID and for a repeated ID', () => {
		const md = goodSkillMd.replace('- **C2.** No merge commit appears.', '- **C1.** Again.\n- No ID here.')
		expect(byId(checkCriteria(makeSkill({ 'SKILL.md': md })))['CRI-2']).toMatchObject({
			status: 'fail',
			message: 'item 3 has no `C<n>` ID; C1 appears more than once',
		})
	})

	describe('a router skill (#337)', () => {
		it('passes when SKILL.md points to per-command lists in the reference files it links', () => {
			expect(byId(checkCriteria(makeSkill(routerSkillFiles)))).toEqual({
				'CRI-1': { id: 'CRI-1', status: 'pass' },
				'CRI-2': { id: 'CRI-2', status: 'pass' },
			})
		})

		it('fails CRI-2 for an ID repeated across two command files, naming both', () => {
			const review = routerSkillFiles['references/review.md'].replace('**C3.**', '**C2.**')
			expect(byId(checkCriteria(makeSkill({ ...routerSkillFiles, 'references/review.md': review })))['CRI-2']).toEqual({
				id: 'CRI-2',
				status: 'fail',
				message: 'C2 appears more than once (in references/write.md, references/review.md)',
				file: 'references/write.md',
			})
		})

		it('names the file of an item with no ID', () => {
			const review = routerSkillFiles['references/review.md'].replace('- **C3.** ', '- ')
			expect(
				byId(checkCriteria(makeSkill({ ...routerSkillFiles, 'references/review.md': review })))['CRI-2']?.message,
			).toBe('item 1 in references/review.md has no `C<n>` ID')
		})

		it('ignores a Done when list in a reference file the body does not link', () => {
			const md = routerSkillFiles['SKILL.md']
				.replace(/\| `review`.*\n/, '')
				.replace(' and [review](references/review.md#done-when)', '')
			const items = criteriaItems(makeSkill({ ...routerSkillFiles, 'SKILL.md': md }))
			expect(items?.ids).toEqual(['C1', 'C2'])
		})

		it('still fails CRI-1 when neither SKILL.md nor a linked file lists an item', () => {
			const files = {
				...routerSkillFiles,
				'references/write.md': routerSkillFiles['references/write.md'].replace(/## Done when[\s\S]*/, ''),
				'references/review.md': routerSkillFiles['references/review.md'].replace(/## Done when[\s\S]*/, ''),
			}
			expect(byId(checkCriteria(makeSkill(files)))['CRI-1']).toMatchObject({
				status: 'fail',
				message: expect.stringContaining('no reference file the body links has a `## Done when` that does'),
			})
			const noSection = { ...files, 'SKILL.md': routerSkillFiles['SKILL.md'].replace(/## Done when[\s\S]*/, '') }
			expect(byId(checkCriteria(makeSkill(noSection)))['CRI-1']).toMatchObject({
				status: 'fail',
				message: expect.stringContaining('there is no `## Done when` section'),
			})
		})

		it('does not count a Done when list in a linked file when SKILL.md has none', () => {
			const md = routerSkillFiles['SKILL.md'].replace(/## Done when[\s\S]*/, '')
			expect(byId(checkCriteria(makeSkill({ ...routerSkillFiles, 'SKILL.md': md })))['CRI-1']?.status).toBe('fail')
		})
	})

	describe('a done condition stated in prose (#559)', () => {
		const sentence =
			'The session is done when the frontier is empty: every branch of the design tree visited, every fact looked up, nothing left silently assumed.'
		const prose = goodSkillMd.replace(/## Done when[\s\S]*/, `## Finish\n\nKeep asking. ${sentence}\n`)

		it('passes CRI-1, and fails CRI-2 as a warning that the criteria have no IDs to grade', () => {
			const outcomes = byId(checkCriteria(makeSkill({ 'SKILL.md': prose })))
			expect(outcomes['CRI-1']).toMatchObject({ status: 'pass' })
			expect(outcomes['CRI-2']).toMatchObject({ status: 'fail', severity: 'warning', file: 'SKILL.md' })
			expect(outcomes['CRI-2']?.message).toContain(
				`("${sentence}") with no \`C<n>\` IDs, so \`skill test\` cannot grade it`,
			)
			expect(outcomes['CRI-2']?.message).toContain('restate it, keeping what it asks, as `## Done when`')
		})

		it("counts it the same in the repository and on someone else's skill, with or without eval cases", () => {
			for (const owner of ['own', 'theirs'] as const)
				for (const extra of [{}, { 'evals/evals.yaml': 'trigger: []\n' }] as Record<string, string>[])
					expect(byId(checkCriteria(makeSkill({ 'SKILL.md': prose, ...extra }), owner))['CRI-2']).toMatchObject({
						status: 'fail',
						severity: 'warning',
					})
		})

		it('counts it beside an empty Done when section', () => {
			const md = goodSkillMd
				.replace(/- \*\*C[\s\S]*/, '')
				.replace('## Steps', '## Steps\n\nYou are done when the notes are posted.')
			const outcomes = byId(checkCriteria(makeSkill({ 'SKILL.md': md })))
			expect(outcomes['CRI-1']?.status).toBe('pass')
			expect(outcomes['CRI-2']?.message).toContain('under `## Done when` as `- **C1.**')
		})

		it('finds the sentence, not the paragraph, and ignores headings, code, and other words', () => {
			const read = (body: string) => proseDoneCondition(makeSkill({ 'SKILL.md': `---\nname: x\n---\n${body}` }))
			expect(read('# Done when\n\nRun it.\n')).toBeUndefined()
			expect(read('Run `done when` as a flag.\n')).toBeUndefined()
			expect(read('```\nThe job is done when the build passes.\n```\n')).toBeUndefined()
			expect(read('Report when finished.\n')).toBeUndefined()
			expect(read('Read the files.\nThe job is done\nwhen the build passes. Then stop.\n')).toBe(
				'The job is done when the build passes.',
			)
		})
	})

	describe('no done condition at all (#559)', () => {
		const none = goodSkillMd.replace(/## Done when[\s\S]*/, '')

		it('stays critical for a skill of the repository', () => {
			const outcome = byId(checkCriteria(makeSkill({ 'SKILL.md': none }), 'own'))['CRI-1']
			expect(outcome).toMatchObject({ status: 'fail' })
			expect(outcome?.severity).toBeUndefined()
		})

		it("is a warning on someone else's skill, naming why", () => {
			expect(byId(checkCriteria(makeSkill({ 'SKILL.md': none }), 'theirs'))['CRI-1']).toMatchObject({
				status: 'fail',
				severity: 'warning',
				message: expect.stringContaining("the skill is someone else's and has no eval cases"),
			})
		})

		it("stays critical on someone else's skill that has eval cases", () => {
			for (const evals of ['evals/evals.yaml', 'evals/write/evals.yaml']) {
				const outcome = byId(checkCriteria(makeSkill({ 'SKILL.md': none, [evals]: 'trigger: []\n' }), 'theirs'))[
					'CRI-1'
				]
				expect(outcome).toMatchObject({ status: 'fail' })
				expect(outcome?.severity).toBeUndefined()
			}
		})
	})
})
