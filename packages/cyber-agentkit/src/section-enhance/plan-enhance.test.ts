import { describe, expect, it } from 'vitest'
import type { DeclaredSection, DeclaredSections } from '../section-history/declared-sections.js'
import { entry } from '../section-history/section-fixture.js'
import { decide, planEnhance } from './plan-enhance.js'

const OLD = 'Run the tests first. Keep commits small. Never push red.'
const NEW = 'Run the tests first. Keep commits tiny. Never push red.'
const head = '<!-- ail 1.0 -->\n# Project\n\n'
const block = (id: string, heading: string, body: string) =>
	`## ${heading}\n${id.includes(':') ? `<!-- ail plugin: ${id} -->\n` : ''}\n${body}\n\n`

const plugin = (sections: Record<string, Partial<DeclaredSection> & { text: string }>): DeclaredSections => ({
	plugin: 'plug',
	folder: 'refs',
	sections: new Map(Object.entries(sections).map(([id, one]) => [id, { history: '', meta: {}, ...one }])),
	lostMarkers: [],
	malformed: [],
	invalidIds: [],
	invalidDestinations: [],
})
const shipped = { text: `# Whatever\n${NEW}\n`, history: entry(`## Whatever\n${OLD}`) }
const repo = (text: string) => ({ text, path: 'AGENTS.md' })
const global = (text: string) => ({ text, path: 'CLAUDE.md' })
const item = (plan: ReturnType<typeof planEnhance>, key = 'plug:s') => plan.items.find((one) => one.key === key)

describe('plan enhance', () => {
	it('E1: an outdated section, and an edited one whose edits merge, are offered the newer wording with the owner sentences kept', () => {
		const plugins = [plugin({ s: shipped })]
		const outdated = planEnhance({ repository: repo(head + block('plug:s', 'A', OLD)), plugins })
		expect(item(outdated)).toMatchObject({ action: 'offer', file: 'repository', verdict: 'outdated', merged: NEW })
		const edited = planEnhance({ repository: repo(head + block('plug:s', 'A', `${OLD} Mine too.`)), plugins })
		expect(item(edited)).toMatchObject({ action: 'offer', verdict: 'edited', merged: `${NEW} Mine too.` })
	})

	it('E2: merged text equal to what the file holds offers nothing, and the verdict stays edited', () => {
		// no sentence-level fixture merges to the same text yet stays `edited`, so the decision is given such a verdict
		const same = {
			plugin: 'plug',
			key: 'plug:s',
			id: 's',
			verdict: 'edited',
			found: 'A. B.',
			merged: 'A.  B.',
		} as const
		expect(decide(same, 'repository', false)).toMatchObject({ action: 'nothing', verdict: 'edited' })
		expect(decide({ ...same, merged: 'A. C.' }, 'repository', false)).toMatchObject({
			action: 'offer',
			merged: 'A. C.',
		})
	})

	it("E3: an owner's own section is left, and is not offered a change", () => {
		const plan = planEnhance({
			repository: repo(head + block('plug:s', 'A', 'Wholly mine.')),
			plugins: [plugin({ s: shipped })],
		})
		expect(item(plan)).toMatchObject({ action: 'leave', verdict: "owner's own" })
		expect(item(plan)?.merged).toBeUndefined()
	})

	it("E4: a section whose edits collide, or that can't be told, asks the owner", () => {
		const colliding = plugin({
			s: { text: '# W\nOne. Two changed by plugin. Three.\n', history: entry('## W\nOne. Two. Three.') },
		})
		const plan = planEnhance({
			repository: repo(head + block('plug:s', 'A', 'One. Two changed by owner. Three.')),
			plugins: [colliding],
		})
		expect(item(plan)).toMatchObject({ action: 'ask', verdict: 'edited', file: 'repository' })
		expect(item(plan)?.collisions?.length).toBeGreaterThan(0)
		const tied = planEnhance({ repository: repo(head + block('plug:s', 'A', '')), plugins: [plugin({ s: shipped })] })
		expect(item(tied)).toMatchObject({ action: 'ask', verdict: "can't tell" })
	})

	it('E5: a missing section is an addition for the destination its front matter names, with the plugin coverage test', () => {
		const plugins = [
			plugin({
				s: { text: `# Whatever\n${NEW}\n`, meta: { coveredWhen: 'The file names tests.', staleWhen: 'Never.' } },
				g: { text: '# Global\nBe brief.\n', meta: { destination: 'global' } },
			}),
		]
		const plan = planEnhance({ repository: repo(head), global: global(head), plugins })
		expect(item(plan)).toMatchObject({
			action: 'add',
			file: 'repository',
			destination: 'repository',
			verdict: 'missing',
			text: `# Whatever\n${NEW}\n`,
			coveredWhen: 'The file names tests.',
			staleWhen: 'Never.',
		})
		expect(item(plan, 'plug:g')).toMatchObject({ action: 'add', file: 'global', destination: 'global' })
	})

	it('E6: a section the global file holds at its current wording is reported, not offered again', () => {
		const plugins = [plugin({ g: { text: '# Global\nBe brief.\n', meta: { destination: 'global' } } })]
		const plan = planEnhance({
			repository: repo(head),
			global: global(head + block('plug:g', 'G', 'Be brief.')),
			plugins,
		})
		expect(item(plan, 'plug:g')).toMatchObject({ action: 'already-global', verdict: 'current' })
	})

	it('E7: an outdated section in the global file is offered the newer wording there', () => {
		const plugins = [
			plugin({
				s: { ...shipped, meta: { destination: 'global' } },
			}),
		]
		const plan = planEnhance({
			repository: repo(head),
			global: global(head + block('plug:s', 'A', OLD)),
			plugins,
		})
		expect(item(plan)).toMatchObject({ action: 'offer', file: 'global', verdict: 'outdated', merged: NEW })
	})

	it('E8: a file that does not opt in is not written: the owner is told where the section belongs', () => {
		const plugins = [
			plugin({
				s: { text: '# S\nOne.\n' },
				g: { text: '# G\nTwo.\n', meta: { destination: 'global' } },
			}),
		]
		const notGiven = planEnhance({ repository: repo(head), plugins })
		expect(item(notGiven, 'plug:g')).toMatchObject({ action: 'tell-where', file: 'global' })
		const notOptedIn = planEnhance({ repository: repo(head), global: global('# no opt in\n'), plugins })
		expect(notOptedIn.global.status).toBe('not-opted-in')
		expect(item(notOptedIn, 'plug:g')).toMatchObject({ action: 'tell-where', file: 'global' })
		const repoNot = planEnhance({ repository: repo('# no opt in\n'), global: global(head), plugins })
		expect(repoNot.repository.status).toBe('not-opted-in')
		expect(item(repoNot, 'plug:s')).toMatchObject({ action: 'tell-where', file: 'repository' })
		expect(item(repoNot, 'plug:g')?.action).toBe('add')
	})

	it('E20: a file whose front matter writes a declaration twice is named as one that cannot be read, and is offered nothing', () => {
		const twice = '---\nmetadata:\n  ail: "1.0"\n  ail.imports.k: a.md\n  ail.imports.k: a.md\n---\n\n'
		const plugins = [plugin({ s: shipped, g: { text: '# G\nTwo.\n', meta: { destination: 'global' } } })]
		const plan = planEnhance({
			repository: repo(`${twice}## Whatever\n\n${NEW}\n`),
			global: global(twice),
			plugins,
		})
		for (const state of [plan.repository, plan.global])
			expect(state).toMatchObject({
				status: 'repeated-declaration',
				line: 5,
				message: expect.stringContaining('`ail.imports.k` twice'),
			})
		expect(plan.adopt).toEqual([])
		expect(item(plan)).toMatchObject({ action: 'tell-where', file: 'repository' })
		expect(item(plan, 'plug:g')).toMatchObject({ action: 'tell-where', file: 'global' })
		const held = planEnhance({
			repository: repo(head),
			global: global(`${twice}${block('plug:g', 'G', 'Two.')}`),
			plugins,
		})
		expect(item(held, 'plug:g')?.action).toBe('already-global')
		for (const { reason } of [...plan.items, item(held, 'plug:g') as (typeof plan.items)[number]]) {
			expect(reason).toContain('twice')
			expect(reason).not.toMatch(/opt|adopt/)
		}
	})

	it('E9: the same inputs give the same plan, and planning changes nothing', () => {
		const input = { repository: repo(head + block('plug:s', 'A', OLD)), plugins: [plugin({ s: shipped })] }
		const frozen = JSON.stringify(input)
		expect(planEnhance(input)).toEqual(planEnhance(input))
		expect(JSON.stringify(input)).toBe(frozen)
	})

	it('E10: a section held twice, or where none is accepted, is unresolved and never added', () => {
		const twice = `${head}${block('plug:s', 'A', OLD)}${block('plug:s', 'B', OLD)}`
		const plan = planEnhance({ repository: repo(twice), plugins: [plugin({ s: shipped })] })
		expect(item(plan)?.action).toBe('unresolved')
	})

	it("E11: a section both files hold is handled in the repository's file, once", () => {
		const plugins = [plugin({ s: shipped })]
		const plan = planEnhance({
			repository: repo(head + block('plug:s', 'A', OLD)),
			global: global(head + block('plug:s', 'A', NEW)),
			plugins,
		})
		expect(plan.items.filter((one) => one.key === 'plug:s')).toHaveLength(1)
		expect(item(plan)).toMatchObject({ action: 'offer', file: 'repository', verdict: 'outdated', merged: NEW })
	})

	it('E11: a section the repository holds correctly is decided by its copy even when the global file holds it twice', () => {
		const plan = planEnhance({
			repository: repo(head + block('plug:s', 'A', OLD)),
			global: global(`${head}${block('plug:s', 'A', NEW)}${block('plug:s', 'B', NEW)}`),
			plugins: [plugin({ s: shipped })],
		})
		expect(item(plan)).toMatchObject({ action: 'offer', file: 'repository', merged: NEW })
	})

	it('E12: a section that belongs in a global file that does not opt in is told where, with its reason and the repository as the alternative', () => {
		const plugins = [
			plugin({
				g: { text: '# G\nBe brief.\n', meta: { destination: 'global', destinationReason: 'it is personal' } },
				h: { text: '# H\nTwo.\n', meta: { destination: 'global' } },
			}),
		]
		const plan = planEnhance({ repository: repo(head), global: global('# no opt in\n'), plugins })
		expect(item(plan, 'plug:g')).toMatchObject({
			action: 'tell-where',
			file: 'global',
			alternative: 'repository',
			destinationReason: 'it is personal',
			text: '# G\nBe brief.\n',
		})
		expect(item(plan, 'plug:g')?.reason).toMatch(
			/belongs in the global.*does not opt in.*\(it is personal\).*repository/,
		)
		expect(item(plan, 'plug:h')?.destinationReason).toBeUndefined()
		const notGiven = planEnhance({ repository: repo(head), plugins })
		expect(item(notGiven, 'plug:g')).toMatchObject({ action: 'tell-where', alternative: 'repository' })
		const bothNot = planEnhance({ repository: repo('# no\n'), global: global('# no\n'), plugins })
		expect(item(bothNot, 'plug:g')?.alternative).toBeUndefined()
	})

	it('E15: a section a global file that does not opt in holds by its id is reported as held, and not offered for the repository', () => {
		const plugins = [plugin({ g: { text: '# G\nBe brief.\n', meta: { destination: 'global' } } })]
		const held = '# no opt in\n\n## G\n<!-- ail plugin: plug:g -->\n\nBe brief.\n'
		const plan = planEnhance({ repository: repo(head), global: global(held), plugins })
		expect(item(plan, 'plug:g')).toMatchObject({ action: 'already-global', file: 'global' })
		expect(item(plan, 'plug:g')?.reason).toMatch(/holds this section by its id.*not judged/)
		const other = planEnhance({ repository: repo(head), global: global('# no opt in\n'), plugins })
		expect(item(other, 'plug:g')?.action).toBe('tell-where')
	})

	it('E13: a missing section with a destination that is neither global nor repository is unresolved, not read as the repository', () => {
		const plugins = [
			plugin({
				s: { text: '# S\nOne.\n', meta: { invalidDestination: 'elsewhere' } },
				t: { text: '# T\nTwo.\n' },
			}),
		]
		const plan = planEnhance({ repository: repo(head), global: global(head), plugins })
		expect(item(plan)).toMatchObject({ action: 'unresolved' })
		expect(item(plan)?.reason).toMatch(/"elsewhere".*neither global nor repository/)
		expect(item(plan, 'plug:t')).toMatchObject({ action: 'add', file: 'repository' })
	})

	it('E14: an item for a section the file holds carries the plugin wording and its stale-when test, and names the file for nothing', () => {
		const plugins = [plugin({ s: { ...shipped, meta: { staleWhen: 'Models changed.' } } })]
		const plan = planEnhance({ repository: repo(head + block('plug:s', 'A', NEW)), plugins })
		expect(item(plan)).toMatchObject({
			action: 'nothing',
			file: 'repository',
			verdict: 'current',
			text: `# Whatever\n${NEW}\n`,
			staleWhen: 'Models changed.',
		})
		const inGlobal = planEnhance({
			repository: repo(head),
			global: global(head + block('plug:s', 'A', NEW)),
			plugins,
		})
		expect(item(inGlobal)).toMatchObject({ action: 'already-global', file: 'global', text: `# Whatever\n${NEW}\n` })
	})

	it('E16: a file that does not opt in is offered the opt-in even when it holds no recognised section, with the recognised ones to tag and the heading-only ones to confirm', () => {
		const plugins = [plugin({ s: shipped, t: { text: '# Other\nTell me.\n' } })]
		const none = planEnhance({ repository: repo('# Mine\n\n## Notes\nMy notes.\n'), plugins })
		expect(none.adopt).toMatchObject([{ file: 'repository', optIn: true, tag: [], confirm: [] }])
		const some = planEnhance({
			repository: repo(`# Mine\n\n## Whatever\n${OLD}\n\n## Other\nTell me differently.\n`),
			global: global('# Mine\n'),
			plugins,
		})
		expect(some.adopt).toMatchObject([
			{
				file: 'repository',
				optIn: true,
				tag: [{ key: 'plug:s', match: 'text' }],
				confirm: [{ key: 'plug:t', match: 'heading' }],
			},
			{ file: 'global', optIn: true, tag: [], confirm: [] },
		])
		expect(planEnhance({ repository: repo('# Mine\n'), plugins }).adopt.map((one) => one.file)).toEqual(['repository'])
	})

	it('E17: a file that opts in and holds a recognised section without an id is offered the tagging, and the section is not added again', () => {
		const plugins = [plugin({ s: shipped })]
		const plan = planEnhance({ repository: repo(`${head}## Whatever\n${OLD}\n`), plugins })
		expect(item(plan)).toMatchObject({ action: 'tag', file: 'repository' })
		expect(plan.adopt).toMatchObject([{ file: 'repository', optIn: false, tag: [{ key: 'plug:s' }] }])
		const headingOnly = planEnhance({ repository: repo(`${head}## Whatever\nMine.\n`), plugins })
		expect(item(headingOnly)?.action).toBe('add')
		expect(headingOnly.adopt).toMatchObject([{ optIn: false, tag: [], confirm: [{ key: 'plug:s' }] }])
	})

	it('E18: a file that opts in with every recognised section tagged, or none to recognise, offers nothing to adopt', () => {
		const plugins = [plugin({ s: shipped })]
		expect(planEnhance({ repository: repo(head + block('plug:s', 'A', OLD)), plugins }).adopt).toEqual([])
		expect(planEnhance({ repository: repo(`${head}## Notes\nMine.\n`), plugins }).adopt).toEqual([])
	})

	it('E19: a recognised section held without an id is tagged where it is held, whichever file it belongs in and whether or not that file opts in', () => {
		const plugins = [plugin({ g: { ...shipped, meta: { destination: 'global' } } })]
		const inRepo = planEnhance({
			repository: repo(`${head}## Whatever\n${OLD}\n`),
			global: global(head),
			plugins,
		})
		expect(item(inRepo, 'plug:g')).toMatchObject({ action: 'tag', file: 'repository' })
		expect(inRepo.items).toHaveLength(1)
		const notOpted = planEnhance({ repository: repo(`# Project\n\n## Whatever\n${OLD}\n`), plugins })
		expect(item(notOpted, 'plug:g')).toMatchObject({ action: 'tag', file: 'repository' })
		expect(notOpted.adopt).toMatchObject([{ file: 'repository', optIn: true, tag: [{ key: 'plug:g' }] }])
		const repoDest = [plugin({ s: shipped })]
		const globalHeld = planEnhance({
			repository: repo(head),
			global: global(`# My\n\n## Whatever\n${NEW}\n`),
			plugins: repoDest,
		})
		expect(item(globalHeld)).toMatchObject({ action: 'tag', file: 'global' })
		const heading = planEnhance({ repository: repo(`${head}## Whatever\nMine.\n`), global: global(head), plugins })
		expect(item(heading, 'plug:g')).toMatchObject({ action: 'add', file: 'global' })
	})
})
