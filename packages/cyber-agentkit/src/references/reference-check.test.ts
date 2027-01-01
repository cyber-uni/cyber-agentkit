import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkReferences } from './reference-check.js'
import { checkWarningClass } from './reference-check-warnings.js'
import { referenceCodes } from './reference-codes.js'
import {
	capabilitiesInterface,
	githubCapabilities,
	recipeInterface,
	routingInterface,
	typescriptRecipe,
	withNotice,
} from './reference-interface.fixtures.js'
import type { ReferenceLayer, ReferenceLayers } from './reference-layers.js'
import { checkPluginSource } from './reference-plugin-check.js'
import { printOf } from './reference-statements.js'
import { resolveReference } from './resolve-reference.js'

function layer(
	tier: ReferenceLayer['tier'],
	documents: Record<string, string>,
	plugin?: string,
	version?: string,
): ReferenceLayer {
	const dir = mkdtempSync(join(tmpdir(), 'reference-check-'))
	for (const [name, content] of Object.entries(documents)) {
		const path = join(dir, `${name}.md`)
		mkdirSync(dirname(path), { recursive: true })
		writeFileSync(path, withNotice(content))
	}
	if (plugin === undefined) return { tier, dir }
	return version === undefined ? { tier, dir, plugin } : { tier, dir, plugin, version }
}

function failures(layers: ReferenceLayer[], name: string) {
	const [entry] = checkReferences(layers, { names: [name] })
	return entry?.failures.map(({ check, message }) => `${check}: ${message}`)
}

const recipe = (body: string, implementsLine = 'implements: scaffold.recipe@1') =>
	`---\ndescription: r\n${implementsLine}\n---\n\n${body}`

describe('checkReferences', () => {
	it('passes an implementation that has the shape its interface lists, with its unsupported sections', () => {
		const layers = [
			layer(
				'plugin',
				{
					'project-tracker.capabilities.interface': capabilitiesInterface,
					'project-tracker.capabilities.github': githubCapabilities,
				},
				'repobuddy',
			),
		]

		expect(checkReferences(layers, { names: ['project-tracker.capabilities.github'] })).toEqual([
			{
				name: 'project-tracker.capabilities.github',
				kind: 'implementation',
				status: 'passed',
				failures: [],
				unsupported: ['Retype'],
				partial: [],
				warnings: [],
			},
		])
	})

	it('checks every name found when no name is given, plain documents included (R36)', () => {
		const layers = [
			layer('repo', { 'scaffold.recipe.typescript-lib': typescriptRecipe, notes: '## Notes\n' }),
			layer('plugin', { 'scaffold.recipe.interface': recipeInterface }, 'repobuddy'),
		]

		expect(checkReferences(layers).map(({ name, kind, status }) => `${name} ${kind} ${status}`)).toEqual([
			'notes none passed',
			'scaffold.recipe.interface interface passed',
			'scaffold.recipe.typescript-lib implementation passed',
		])
	})

	it('fails a required section left out or marked unsupported, naming each, and lists an optional one (R64, R34)', () => {
		const layers = [
			layer('plugin', { 'project-tracker.routing.interface': routingInterface }, 'repobuddy'),
			layer('user', {
				'project-tracker.routing': '---\nimplements: project-tracker.routing@1\n---\n\n## Moves\n',
				'project-tracker.routing.x':
					'---\nimplements: project-tracker.routing@1\n---\n\n## Routes\n\n**Unsupported.** No.\n',
			}),
			layer('plugin', { 'project-tracker.capabilities.interface': capabilitiesInterface }, 'repobuddy'),
		]
		const capabilities = layer('repo', {
			'project-tracker.capabilities.x': '---\nimplements: project-tracker.capabilities@1\n---\n\n## Search\n',
			'project-tracker.capabilities.y':
				'---\nimplements: project-tracker.capabilities@1\n---\n\n## Tracker\n\n## Detect\n',
		})

		expect(failures(layers, 'project-tracker.routing')).toEqual([
			'required: required section Routes is left out or marked **Unsupported.**',
		])
		expect(failures(layers, 'project-tracker.routing.x')).toEqual([
			'name: name project-tracker.routing.x is not project-tracker.routing',
			'required: required section Routes is left out or marked **Unsupported.**',
		])
		expect(failures([capabilities, ...layers], 'project-tracker.capabilities.x')).toEqual([
			'required: required sections Tracker, Detect are left out or marked **Unsupported.**',
		])
		const [passing] = checkReferences([capabilities, ...layers], { names: ['project-tracker.capabilities.y'] })
		expect(passing).toMatchObject({
			status: 'passed',
			unsupported: ['Kinds', 'Search', 'Create', 'Link', 'Retype', 'Close', 'Url'],
		})
	})

	it('lets a section the interface does not list sit anywhere, and orders only the listed ones', () => {
		const iface = layer('plugin', { 'scaffold.recipe.interface': recipeInterface }, 'repobuddy')

		expect(
			failures(
				[layer('repo', { 'scaffold.recipe.a': recipe('## Extra\n\n## Recipe\n\n## Notes\n\n## Files\n') }), iface],
				'scaffold.recipe.a',
			),
		).toEqual([])
		expect(
			failures(
				[layer('repo', { 'scaffold.recipe.a': recipe('## Files\n\n## Recipe\n\n## Files\n') }), iface],
				'scaffold.recipe.a',
			),
		).toEqual([
			'order: section Recipe comes after Files',
			'order: section Files appears more than once',
			expect.stringMatching(/^compose: composing it raised a warning: heading-repeated: /),
		])
	})

	it('R317: fails a version the interface does not accept, and a name that does not fit it', () => {
		const layers = [
			layer('repo', { 'scaffold.recipe': recipe('## Recipe\n', 'implements: scaffold.recipe@2') }),
			layer('plugin', { 'scaffold.recipe.interface': recipeInterface }, 'repobuddy'),
		]

		expect(failures(layers, 'scaffold.recipe')).toEqual([
			'version: unknown version 2',
			'name: name scaffold.recipe is not scaffold.recipe.<key>',
		])
	})

	it('R316: fails implements that is malformed, lists more than one interface, or names no interface document', () => {
		const layers = [
			layer('repo', {
				'scaffold.recipe.a': recipe('## Recipe\n', 'implements: scaffold.recipe'),
				'scaffold.recipe.b': recipe('## Recipe\n', 'implements: [scaffold.recipe@1, other@1]'),
				'scaffold.recipe.c': recipe('## Recipe\n'),
			}),
		]

		expect(failures(layers, 'scaffold.recipe.a')).toEqual([
			'interface-found: implements "scaffold.recipe" is not <id>@<version>',
		])
		expect(failures(layers, 'scaffold.recipe.b')).toEqual([
			'interface-found: implements lists 2 interfaces; an implementation implements one',
		])
		expect(failures(layers, 'scaffold.recipe.c')).toEqual([
			'interface-found: no interface document scaffold.recipe.interface',
		])
	})

	it('fails an interface document whose block is malformed, naming each problem', () => {
		const layers = [
			layer(
				'plugin',
				{
					'x.interface':
						'---\ninterface:\n  cardinality: some\n  version: 0\n  versions: [a]\n  sections: [A, A, {}, {heading: B, required: yes, holds: [x]}]\n---\n',
				},
				'p',
			),
		]

		expect(failures(layers, 'x.interface')).toEqual([
			'interface: cardinality is "some"; it is one or many',
			'interface: version is 0; it is a positive integer',
			'interface: versions is not a list of positive integers',
			'interface: section "A" is listed more than once',
			'interface: section {} has no heading',
			'interface: section "B": required is "yes"; it is true or false',
			'interface: section "B": holds is ["x"]; it is one line of text',
		])
	})

	it('fails an interface block missing a key, and ignores a key it does not know (R63)', () => {
		const layers = [
			layer(
				'plugin',
				{
					'x.interface': '---\ninterface:\n  version: 1\n---\n',
					'y.interface': '---\ninterface:\n  cardinality: one\n  version: 1\n  tiers: [repo]\n  sections: [A]\n---\n',
				},
				'p',
			),
		]

		expect(failures(layers, 'x.interface')).toEqual([
			'interface: cardinality is undefined; it is one or many',
			'interface: sections is not a list of headings',
		])
		expect(failures(layers, 'y.interface')).toEqual([])
	})

	it('fails the old single-key section form, showing the new one (C7)', () => {
		const layers = [
			layer(
				'plugin',
				{
					'x.interface':
						'---\ninterface:\n  cardinality: one\n  version: 1\n  sections:\n    - A: required\n    - B\n---\n',
				},
				'p',
			),
		]

		expect(failures(layers, 'x.interface')).toEqual([
			'interface: section {"A":"required"} is in the old form; write it as {heading: A, required: true}',
		])
	})

	describe('nested sections and frontmatter fields (#452)', () => {
		const delegationInterface = `---
description: How a skill hands work to another.
interface:
  cardinality: many
  version: 1
  frontmatter:
    - description
    - {key: tags, type: list}
  sections:
    - {heading: Delegator, required: true}
    - heading: Delegatee
      required: true
      sections:
        - {heading: The brief, required: true}
        - The report
---
`
		const iface = () => layer('plugin', { 'delegation.interface': delegationInterface }, 'acme')
		const implementation = (body: string, frontmatter = 'description: d\ntags: [a]') =>
			`---\n${frontmatter}\nimplements: delegation@1\n---\n\n${body}`
		const whole = '## Delegator\n\nx\n\n## Delegatee\n\n### The brief\n\nb\n\n### The report\n\nr\n'

		it('passes an implementation that holds every nested section and field', () => {
			expect(failures([layer('repo', { 'delegation.a': implementation(whole) }), iface()], 'delegation.a')).toEqual([])
		})

		it('fails a required nested section left out, and lists an optional one by its path', () => {
			const layers = [
				layer('repo', {
					'delegation.a': implementation('## Delegator\n\nx\n\n## Delegatee\n\n### Other\n\no\n'),
				}),
				iface(),
			]

			expect(failures(layers, 'delegation.a')).toEqual([
				'nested-required: required section Delegatee > The brief is left out or marked **Unsupported.**',
			])
			expect(checkReferences(layers, { names: ['delegation.a'] })[0]?.unsupported).toEqual(['Delegatee > The report'])
		})

		it('fails a required nested section marked unsupported, and lists a partial one by its path', () => {
			const body =
				'## Delegator\n\nx\n\n## Delegatee\n\n### The brief\n\n**Unsupported.** No brief.\n\n### The report\n\n**Partial.** Only a status.\n'
			const layers = [layer('repo', { 'delegation.a': implementation(body) }), iface()]

			expect(failures(layers, 'delegation.a')).toEqual([
				'nested-required: required section Delegatee > The brief is left out or marked **Unsupported.**',
			])
			expect(checkReferences(layers, { names: ['delegation.a'] })[0]?.partial).toEqual(['Delegatee > The report'])
		})

		it('fails nested sections out of order or repeated', () => {
			const body =
				'## Delegator\n\nx\n\n## Delegatee\n\n### The report\n\nr\n\n### The brief\n\nb\n\n### The report\n\nr\n'

			expect(failures([layer('repo', { 'delegation.a': implementation(body) }), iface()], 'delegation.a')).toEqual([
				'nested-order: section The brief comes after The report under Delegatee',
				'nested-order: section The report appears more than once under Delegatee',
				expect.stringMatching(/^compose: composing it raised a warning: heading-repeated: /),
			])
		})

		it('checks no nested section of a section left out, which fails required alone', () => {
			expect(
				failures([layer('repo', { 'delegation.a': implementation('## Delegator\n\nx\n') }), iface()], 'delegation.a'),
			).toEqual(['required: required section Delegatee is left out or marked **Unsupported.**'])
		})

		it('fails a required frontmatter field missing, and one of the wrong type', () => {
			const layers = [
				layer('repo', {
					'delegation.a': implementation(whole, 'tags: [a]'),
					'delegation.b': implementation(whole, 'description: d\ntags: a'),
				}),
				iface(),
			]

			expect(failures(layers, 'delegation.a')).toEqual([
				'frontmatter-required: required frontmatter field description is missing',
			])
			expect(failures(layers, 'delegation.b')).toEqual([
				'frontmatter-type: frontmatter field tags is a string; it is a list',
			])
		})

		it('fails the document a load composes when a customization breaks the shape', () => {
			const plugin = layer(
				'plugin',
				{ 'delegation.interface': delegationInterface, 'delegation.a': implementation(whole) },
				'acme',
			)
			const repo = layer('repo', {
				'delegation.a': '---\nmerge: patch\n---\n\n## Delegatee\n\n### The brief\n\n<!-- merge: remove -->\n',
			})
			const user = layer('user', { 'delegation.a': '---\nmerge: patch\ntags: one\n---\n' })

			expect(failures([plugin], 'delegation.a')).toEqual([])
			expect(failures([repo, user, plugin], 'delegation.a')).toEqual([
				'nested-required: required section Delegatee > The brief is left out or marked **Unsupported.**',
				'frontmatter-type: frontmatter field tags is a string; it is a list',
			])
		})

		it('fails an interface whose nested sections or frontmatter fields are malformed', () => {
			const layers = [
				layer(
					'plugin',
					{
						'x.interface':
							'---\ninterface:\n  cardinality: one\n  version: 1\n  sections:\n    - {heading: A, sections: [B, B, {heading: C, sections: []}]}\n    - {heading: D, sections: x}\n  frontmatter: [tags, tags, {type: list}, {key: k, type: text}]\n---\n',
						'y.interface':
							'---\ninterface:\n  cardinality: one\n  version: 1\n  sections: [A]\n  frontmatter: []\n---\n',
					},
					'p',
				),
			]

			expect(failures(layers, 'x.interface')).toEqual([
				'interface: section "B" is listed more than once',
				'interface: section "C": sections is not a list of headings',
				'interface: section "D": sections is not a list of headings',
				'interface: frontmatter field tags is listed more than once',
				'interface: frontmatter field {"type":"list"} has no key',
				'interface: frontmatter field k: type is "text"; it is one of string, number, boolean, list, mapping',
			])
			expect(failures(layers, 'y.interface')).toEqual(['interface: frontmatter is not a list of keys'])
		})
	})

	it('passes on a warning that depends on what is installed, without failing compose (UC6.8)', () => {
		const layers = [
			layer('repo', { 'scaffold.recipe.a': '---\nextends: [gone]\n---\n' }),
			layer(
				'plugin',
				{ 'scaffold.recipe.interface': recipeInterface, 'scaffold.recipe.a': typescriptRecipe },
				'repobuddy',
			),
		]

		const [entry] = checkReferences(layers, { names: ['scaffold.recipe.a'] })

		expect(entry?.status).toBe('passed')
		expect(entry?.warnings.map(({ code }) => code)).toEqual(['extends-step-missing', 'extends-all-missing'])
	})

	it('classifies every warning code as a defect, an environment warning, or a project-section one', () => {
		const warnings = Object.entries(referenceCodes).flatMap(([code, { kind }]) => (kind === 'warning' ? [code] : []))
		expect(Object.keys(checkWarningClass).sort()).toEqual(warnings.sort())
		expect(
			Object.entries(checkWarningClass)
				.filter(([, kind]) => kind === 'environment')
				.map(([code]) => code)
				.sort(),
		).toEqual(
			[
				'unknown-version',
				'extends-step-missing',
				'extends-rest-not-used',
				'statement-changed',
				'statement-unpinned',
				'statement-lost',
				'section-mixed',
				'citation-unresolved',
				'extends-all-missing',
				'extends-not-used',
				'section-not-held',
				'alias-not-used',
				'default-not-selected',
				'plugin-not-selected',
				'plugin-changed',
				'reference-locked',
				'plugin-name-shared',
				'default-folder-missing',
				'reference-stale',
				'reference-renamed',
				'repo-hides-user',
				'interface-check',
				'feature-unsupported',
				'base-moved',
				'reference-hidden',
				'rename-invalid',
				'notice-missing',
			].sort(),
		)
	})

	it('fails the compose check when composing the document raised a warning', () => {
		const layers = [
			layer('repo', { 'scaffold.recipe.a': '---\nmerge: bogus\n---\n\n## Recipe\n' }),
			layer(
				'plugin',
				{ 'scaffold.recipe.interface': recipeInterface, 'scaffold.recipe.a': typescriptRecipe },
				'repobuddy',
			),
		]

		expect(failures(layers, 'scaffold.recipe.a')).toEqual([
			expect.stringMatching(/^compose: composing it raised a warning: merge-unknown: /),
		])
	})

	it('fails a name that is missing, ambiguous, or invalid; lists a removed one missing and passes a plain one (R117, R116)', () => {
		const layers = [
			layer('managed', { off: '---\nmerge: remove\n---\n' }),
			layer('repo', { notes: '## Notes\n', off: '## Off\n' }),
			layer('plugin', { shared: '## A\n' }, 'a'),
			layer('plugin', { shared: '## A\n' }, 'b'),
		]

		expect(
			checkReferences(layers, { names: ['gone', 'off', 'shared', 'a.md', 'notes'] }).map(
				({ status, failures: [first] }) => `${status} ${first?.check}`,
			),
		).toEqual([
			'missing reference-missing',
			'missing undefined',
			'ambiguous reference-ambiguous',
			'invalid reference-invalid',
			'passed undefined',
		])
	})

	it('checks a name several plugins hold also as each <plugin>/<name> in a sweep', () => {
		const layers = [
			layer('repo', { 'scaffold.recipe.lib': '---\nextends: [a]\n---\n' }),
			layer('plugin', { 'scaffold.recipe.interface': recipeInterface, 'scaffold.recipe.lib': typescriptRecipe }, 'a'),
			layer('plugin', { 'scaffold.recipe.lib': typescriptRecipe }, 'b'),
		]

		expect(checkReferences(layers).map(({ name }) => name)).toEqual([
			'scaffold.recipe.interface',
			'scaffold.recipe.lib',
			'a/scaffold.recipe.lib',
			'b/scaffold.recipe.lib',
		])
	})
})

describe("checking a skill's default", () => {
	it('checks each default as its skill loads it, when it changes what the name composes to', () => {
		const folder = mkdtempSync(join(tmpdir(), 'reference-check-skill-'))
		writeFileSync(join(folder, 'SKILL.md'), '---\nname: scaffold\n---\n')
		mkdirSync(join(folder, 'references'))
		writeFileSync(
			join(folder, 'references', 'scaffold.recipe.lib.default.md'),
			recipe('## Recipe\n\n## Bogus\n<!-- merge: remove -->\n'),
		)
		const source = {
			layers: [layer('plugin', { 'scaffold.recipe.interface': recipeInterface }, 'repobuddy')],
			harnesses: [],
			skills: { skills: [{ name: 'scaffold', folder }] },
		}

		const entries = checkReferences(source)

		expect(entries.map(({ name, loadedBy, status }) => `${name} ${loadedBy} ${status}`)).toEqual([
			'scaffold.recipe.interface undefined passed',
			'scaffold.recipe.lib scaffold failed',
		])
		expect(entries[1]?.failures.map(({ check }) => check)).toEqual(['compose'])
	})
})

describe('interface aliases (UC19.8, R96)', () => {
	it("passes implements naming an interface's older id, with a reference-renamed warning", () => {
		const renamed = recipeInterface.replace('interface:\n', 'aliases: [scaffold.template]\ninterface:\n')
		const layers = [
			layer('repo', { 'scaffold.template.lib': recipe('## Recipe\n', 'implements: scaffold.template@1') }),
			layer('plugin', { 'scaffold.recipe.interface': renamed }, 'repobuddy'),
		]

		const [entry] = checkReferences(layers, { names: ['scaffold.template.lib'] })

		expect(entry).toMatchObject({ status: 'passed', failures: [] })
		expect(entry?.warnings).toEqual([
			{ code: 'reference-renamed', message: expect.stringContaining('implements: scaffold.recipe@1') },
		])
	})
})

describe('an interface under the plain name it replaces (UC19.10, R128)', () => {
	const contract = capabilitiesInterface.replace('interface:\n', 'aliases: [project-tracker.contract]\ninterface:\n')

	it('checks the plain name as the interface document, passing on reference-renamed', () => {
		const layers = [layer('plugin', { 'project-tracker.capabilities.interface': contract }, 'repobuddy')]

		const [entry] = checkReferences(layers, { names: ['project-tracker.contract'] })

		expect(entry).toMatchObject({ name: 'project-tracker.contract', kind: 'interface', status: 'passed', failures: [] })
		expect(entry?.warnings).toEqual([
			{
				code: 'reference-renamed',
				message: expect.stringContaining('rename the interface to project-tracker.blueprints'),
			},
			{ code: 'reference-renamed', message: expect.stringContaining('project-tracker.contract') },
		])
	})
})

describe('hidden files (J2, R112, UC6.11)', () => {
	it('warns of a repo file a managed replace hides, and a user file the repo one hides, never failing', () => {
		const layers = [
			layer('managed', { notes: '---\nmerge: replace\n---\n\n## Managed\n' }),
			layer('repo', { notes: '## Repo\n', mine: '---\nmerge: replace\n---\n\n## Repo\n' }),
			layer('user', { notes: '## User\n', mine: '## User\n' }),
		]

		const entries = checkReferences(layers)

		expect(
			entries.map(({ name, kind, status, failures: failed }) => `${name} ${kind} ${status} ${failed.length}`),
		).toEqual(['mine none passed 0', 'notes none passed 0'])
		expect(entries[0]?.warnings).toEqual([
			{ code: 'repo-hides-user', message: expect.stringMatching(/mine\.md is hidden: repo .*mine\.md \(replace\)/) },
		])
		expect(entries[1]?.warnings.map(({ code }) => code)).toEqual(['reference-hidden', 'reference-hidden'])
	})

	it('warns of a project section a managed replace hides', () => {
		const root = mkdtempSync(join(tmpdir(), 'reference-check-root-'))
		mkdirSync(join(root, 'app', '.agents', 'references'), { recursive: true })
		writeFileSync(join(root, 'app', '.agents', 'references', 'notes.md'), '## App\n')
		const source: ReferenceLayers = {
			layers: [
				layer('managed', { notes: '---\nmerge: replace\n---\n\n## Managed\n' }),
				{ tier: 'repo', dir: join(root, '.agents', 'references') },
			],
			root,
			projects: new Map(),
			harnesses: [],
		}

		expect(checkReferences(source)).toEqual([
			expect.objectContaining({
				name: 'notes',
				status: 'passed',
				warnings: [{ code: 'reference-hidden', message: expect.stringContaining('app/.agents/references/notes.md') }],
			}),
		])
	})
})

describe('a moved base (R86, UC6.9)', () => {
	const delta = '---\nextends: [a]\nsources:\n  - plugin: a\n    version: 1.0.0\n---\n\n## More\n'

	it("warns when a plugin's file records a base version other than the installed one, and passes", () => {
		const layers = [
			layer(
				'plugin',
				{ 'scaffold.recipe.interface': recipeInterface, 'scaffold.recipe.lib': typescriptRecipe },
				'a',
				'2.0.0',
			),
			layer('plugin', { 'scaffold.recipe.lib': delta, notes: delta }, 'b'),
			layer('plugin', { notes: '## Notes\n' }, 'a', '2.0.0'),
		]

		const [entry] = checkReferences(layers, { names: ['scaffold.recipe.lib'] })

		expect(entry).toMatchObject({ status: 'passed', failures: [] })
		expect(entry?.warnings).toEqual([
			expect.objectContaining({ code: 'plugin-changed' }),
			{
				code: 'base-moved',
				message: expect.stringMatching(/^plugin b: it records plugin a at 1\.0\.0, and 2\.0\.0 is installed/),
			},
		])
		expect(
			checkReferences(layers)
				.find(({ name }) => name === 'notes')
				?.warnings.map(({ code }) => code),
		).toEqual(['plugin-changed', 'base-moved'])
	})

	it('says nothing at load', () => {
		const layers = [
			layer(
				'plugin',
				{ 'scaffold.recipe.interface': recipeInterface, 'scaffold.recipe.lib': typescriptRecipe },
				'a',
				'2.0.0',
			),
			layer('plugin', { 'scaffold.recipe.lib': delta }, 'b'),
		]

		expect(resolveReference('scaffold.recipe.lib', layers).warnings.map(({ code }) => code)).toEqual(['plugin-changed'])
	})
})

describe('every warning load raises, for every name (R116, R117, R118)', () => {
	it('fails a plain document whose composing raised a defect, in a sweep and when named (R116)', () => {
		const layers = [
			layer('repo', { 'commit-style': '---\nmerge: bogus\n---\n\n## Style\n', notes: '---\nbad: [\n---\n\n## N\n' }),
			layer('plugin', { 'commit-style': '## Style\n' }, 'a'),
		]

		expect(
			checkReferences(layers).map(({ name, kind, status, failures: failed }) =>
				[name, kind, status, ...failed.map(({ check, message }) => `${check}: ${message.split(':')[1]}`)].join(' '),
			),
		).toEqual(['commit-style none failed compose:  merge-unknown', 'notes none failed compose:  frontmatter-invalid'])
		expect(failures(layers, 'commit-style')).toEqual([
			expect.stringMatching(/^compose: composing it raised a warning: merge-unknown: /),
		])
	})

	it("passes on a plain document's warnings that depend on what is installed, such as a stale one (R116)", () => {
		const stale = '---\nextends: [a]\nsources:\n  - plugin: a\n    version: 1.0.0\n---\n\n## More\n'
		const layers = [
			layer('repo', { 'commit-style': stale, notes: '---\nextends: [gone]\n---\n' }),
			layer('plugin', { 'commit-style': '## Style\n', notes: '## N\n' }, 'a', '2.0.0'),
		]

		const entries = checkReferences(layers)

		expect(entries.map(({ name, status }) => `${name} ${status}`)).toEqual(['commit-style passed', 'notes passed'])
		expect(entries[0]?.warnings.map(({ code }) => code)).toEqual(['reference-stale'])
		expect(entries[1]?.warnings.map(({ code }) => code)).toEqual(['extends-step-missing', 'extends-all-missing'])
	})

	it("fails an ambiguous plain name in a sweep, checks each plugin's copy, and lists a removed one as passing (R117)", () => {
		const layers = [
			layer('managed', { off: '---\nmerge: remove\n---\n' }),
			layer('repo', { off: '## Off\n' }),
			layer('plugin', { shared: '## A\n' }, 'a'),
			layer('plugin', { shared: '## B\n' }, 'b'),
		]

		expect(
			checkReferences(layers).map(
				({ name, status, failures: failed }) => `${name} ${status} ${failed.map(({ check }) => check).join(',')}`,
			),
		).toEqual(['off missing ', 'shared ambiguous reference-ambiguous', 'a/shared passed ', 'b/shared passed '])
	})

	it("passes on a project section's warnings, naming its file, and never fails the name for one (R118)", () => {
		const root = mkdtempSync(join(tmpdir(), 'reference-check-root-'))
		mkdirSync(join(root, 'app', '.agents', 'references'), { recursive: true })
		mkdirSync(join(root, 'web', '.agents', 'references'), { recursive: true })
		writeFileSync(join(root, 'app', '.agents', 'references', 'notes.md'), '---\nmerge: replace\n---\n\n## App\n')
		writeFileSync(join(root, 'web', '.agents', 'references', 'notes.md'), '---\nbad: [\n---\n\n## Web\n')
		writeFileSync(join(root, 'app', '.agents', 'references', 'only.md'), '## Only\n')
		const source: ReferenceLayers = {
			layers: [layer('repo', { notes: '## Notes\n' })],
			root,
			projects: new Map(),
			harnesses: [],
		}

		const entries = checkReferences(source)

		expect(
			entries.map(({ name, kind, status, failures: failed }) => `${name} ${kind} ${status} ${failed.length}`),
		).toEqual(['notes none passed 0', 'only none passed 0'])
		expect(entries[0]?.warnings).toEqual([
			{ code: 'project-section-key-ignored', message: expect.stringContaining('app/.agents/references/notes.md') },
			{ code: 'frontmatter-invalid', message: expect.stringContaining('web/.agents/references/notes.md') },
		])
		expect(checkReferences(source, { names: ['notes'] })[0]?.warnings).toEqual(entries[0]?.warnings)
	})
})

describe("checking a plain name's default (R116)", () => {
	it('fails a default whose composing raised a defect, as its skill loads it', () => {
		const folder = mkdtempSync(join(tmpdir(), 'reference-check-skill-'))
		writeFileSync(join(folder, 'SKILL.md'), '---\nname: commit\n---\n')
		mkdirSync(join(folder, 'references'))
		writeFileSync(
			join(folder, 'references', 'commit-style.default.md'),
			'## Style\n\n## Bogus\n<!-- merge: remove -->\n',
		)
		const source = { layers: [], harnesses: [], skills: { skills: [{ name: 'commit', folder }] } }

		expect(
			checkReferences(source).map(
				({ name, loadedBy, status, failures: failed }) =>
					`${name} ${loadedBy} ${status} ${failed.map(({ check }) => check).join(',')}`,
			),
		).toEqual(['commit-style commit failed compose'])
	})
})

describe('checking a statement override (statement-override R265, R266, R273 to R275, R279 to R281, R286, R298, UC41)', () => {
	const ail = '<!-- ail 0.1 -->\n\n'
	const statements = '- **R1** Test.\n- **R2** Email.\n- **R3** See [#R1].\n'
	const author = `${ail}## Release\n\n${statements}`
	const checked = (tiers: Partial<Record<ReferenceLayer['tier'], string>>, base = author) => {
		const layers = Object.entries(tiers).map(([tier, x]) =>
			layer(tier as ReferenceLayer['tier'], { x }, tier === 'plugin' ? 'house' : undefined),
		)
		return entryFor(checkReferences([...layers, layer('plugin', { x: base }, 'acme')], { names: ['x'] })[0])
	}
	const entryFor = (entry: ReturnType<typeof checkReferences>[number] | undefined) => ({
		status: entry?.status,
		failure: entry?.failures.map(({ message }) => message).join('\n'),
		// How a plugin's stack came to be is told apart from what its file says.
		codes: entry?.warnings.map(({ code }) => code).filter((code) => code !== 'plugin-changed'),
		messages: entry?.warnings.map(({ message }) => message).join('\n') ?? '',
	})
	/** Checks the source folder of a plugin that builds on acme, whose file, or whose skill's default, is `x`. */
	const source = (x: string, asDefault = false) => {
		const folder = mkdtempSync(join(tmpdir(), 'reference-check-source-'))
		const put = (file: string, text: string) => {
			mkdirSync(dirname(join(folder, file)), { recursive: true })
			writeFileSync(join(folder, file), text)
		}
		put('.claude-plugin/plugin.json', '{"name":"house"}')
		const own = `---\nextends: [acme]\n---\n\n${x}`
		put('references/x.md', asDefault ? withNotice('---\nextends: [acme]\n---\n') : withNotice(own))
		if (asDefault) {
			put('skills/ship/SKILL.md', '---\nname: ship\ndescription: d\n---\n')
			put('skills/ship/references/x.default.md', withNotice(`---\nextends: [house]\n---\n\n${x}`))
		}
		const layers: ReferenceLayers = { layers: [layer('plugin', { x: author }, 'acme')], harnesses: [], plugins: [] }
		return entryFor(checkPluginSource(layers, folder).at(-1))
	}
	const replaces = `${ail}## Release\n\n- **R2** Post.\n`
	const writesAndRemoves = `${ail}## Release\n\n<!-- ail remove: #R2; over: ${printOf('- **R2** Email.')} -->\n\n- **R2** Post.\n  <!-- ail over: ${printOf('- **R2** Email.')} -->\n`
	const removesCited = `${ail}## Release\n\n<!-- ail remove: #R1; over: ${printOf('- **R1** Test.')} -->\n`
	const removesAndCites = `${removesCited}\n- **AC1** See [ref:acme/x#R1].\n`

	it('R275: a replacement that does not say what it was written over warns, with the value to add', () => {
		const made = checked({ repo: replaces })
		expect(made).toMatchObject({ status: 'passed', codes: ['statement-unpinned'] })
		const [, value] = /<!-- ail over: ([0-9a-f]{8}) -->/.exec(made.messages) ?? []
		expect(checked({ repo: `${replaces}  <!-- ail over: ${value} -->\n` })).toMatchObject({
			status: 'passed',
			codes: [],
		})
	})

	it('R275: so does one the author uses the ID of later, and one that adds a statement does not', () => {
		const adds = `${ail}## Release\n\n- **R9** Tag.\n`
		expect(checked({ repo: adds }).codes).toEqual([])
		expect(checked({ repo: adds }, `${author}- **R9** Sign.\n`).codes).toEqual(['statement-unpinned'])
	})

	it('R286: a removal warns so too, with one value for each ID in order', () => {
		const text = (over: string) => `${ail}## Release\n\n<!-- ail remove: #{R2, R3}${over} -->\n`
		const made = checked({ local: text('') })
		const [, values] = /`over: ([0-9a-f]{8}, [0-9a-f]{8})`/.exec(made.messages) ?? []
		expect(made.codes).toEqual(['statement-unpinned'])
		expect(checked({ local: text(`; over: ${values}`) })).toMatchObject({ status: 'passed', codes: [] })
	})

	it('R274, R279: a statement the author changed, or no longer has, warns and does not fail', () => {
		const pinned = `${replaces}  <!-- ail over: ${printOf('- **R2** Email.')} -->\n`
		for (const next of [author.replace('Email', 'Call'), author.replace('- **R2** Email.\n', '')])
			expect(checked({ repo: pinned }, next)).toMatchObject({ status: 'passed', codes: ['statement-changed'] })
	})

	it('R286: a removed statement the author changed, or no longer has, warns and does not fail', () => {
		const pinned = `${ail}## Release\n\n<!-- ail remove: #R2; over: ${printOf('- **R2** Email.')} -->\n`
		expect(checked({ repo: pinned })).toMatchObject({ status: 'passed', codes: [] })
		for (const next of [author.replace('Email', 'Call'), author.replace('- **R2** Email.\n', '')])
			expect(checked({ repo: pinned }, next)).toMatchObject({ status: 'passed', codes: ['statement-changed'] })
	})

	it('R280: the warning is not given for a managed or an installed plugin’s file, and is for a plugin’s source folder', () => {
		expect(checked({ managed: replaces }).codes).toEqual([])
		expect(checked({ user: replaces }).codes).toEqual(['statement-unpinned'])
		expect(checked({ plugin: `---\nextends: [acme]\n---\n\n${replaces}` }).codes).toEqual([])
		expect(source(replaces)).toMatchObject({ status: 'passed', codes: ['statement-unpinned'] })
	})

	it('R280: a default a skill of that plugin ships counts as the plugin’s file (rare case)', () => {
		expect(source(replaces, true)).toMatchObject({ status: 'passed', codes: ['statement-unpinned'] })
		expect(source(writesAndRemoves, true)).toMatchObject({ status: 'failed' })
	})

	it('R281: a mistake that stands whatever the files below hold fails in a file of the repository or the user', () => {
		for (const tier of ['repo', 'user', 'local'] as const)
			expect(checked({ [tier]: writesAndRemoves })).toMatchObject({
				status: 'failed',
				failure: expect.stringContaining('statement-unmatched'),
				codes: [],
			})
		expect(checked({ repo: '<!-- ail 0.1; extends: ./x.md, ref:acme/x -->\n' }).failure).toContain(
			'extends-item-skipped',
		)
		expect(checked({ repo: '<!-- ail 0.1; extends: ref:acme/x, ref:acme/x -->\n' }).failure).toContain(
			'extends-item-repeated',
		)
		expect(checked({ repo: '<!-- ail 0.1; extends: [mix, ref:acme/x] -->\n' }).failure).toContain(
			'extends-call-invalid',
		)
	})

	it.each([
		[
			'the list beside the older line',
			'---\nextends: [acme]\n---\n\n<!-- ail 0.1; extends: ref:acme/x -->\n',
			'extends-written-twice',
		],
		['a key that has no effect', `${ail}## Release\n\n- **R9** x\n  <!-- ail remove: #R1 -->\n`, 'statement-unmatched'],
		[
			'a value that cannot be read',
			`${ail}## Release\n\n- **R9** x\n  <!-- ail over: soon -->\n`,
			'statement-unmatched',
		],
	])('R281: %s fails too', (_, repo, code) => {
		expect(checked({ repo })).toMatchObject({ status: 'failed', failure: expect.stringContaining(code) })
	})

	it('R281: it only warns in a managed or an installed plugin’s file, and fails in the plugin’s source folder', () => {
		expect(checked({ managed: writesAndRemoves })).toMatchObject({ status: 'passed', codes: ['statement-unmatched'] })
		const plugin = `---\nextends: [acme]\n---\n\n${writesAndRemoves}`
		expect(checked({ plugin })).toMatchObject({ status: 'passed', codes: ['statement-unmatched'] })
		expect(source(writesAndRemoves).status).toBe('failed')
	})

	it.each([
		['renames', (guide: string) => guide.replace('## Release', '## Releasing')],
		['deletes', (guide: string) => guide.slice(0, guide.indexOf('## Release'))],
	])('R257, R281: it passes once the author %s a section under a title that the file merges with', (_, change) => {
		const over = printOf('- **R2** Email.')
		const titled = `${ail}# Guide\n\nIntro.\n\n## Release\n\n${statements}`
		const checkedWith = (marker: string, base: string) =>
			checked(
				{
					repo: `---\nmerge: patch\n---\n\n${ail}# Guide\n\n## Release\n${marker}\n<!-- ail remove: #R1; over: ${printOf('- **R1** Test.')} -->\n\n- **R2** Ours.\n  <!-- ail over: ${over} -->\n`,
				},
				base,
			)
		expect(checkedWith('', titled.replace('[#R1]', 'R1'))).toMatchObject({ status: 'passed', codes: [] })
		const made = checkedWith('', change(titled))
		expect(made).toMatchObject({ status: 'passed', failure: '' })
		expect(made.codes).toContain('statement-unmatched')
		expect(made.messages).toContain('no section below matches it')
		expect(made.messages).not.toContain('applies with')
		// A marker of its own that matches nothing fails by itself (`marker-unmatched`), and what it says of statements does not.
		const marked = checkedWith('<!-- merge: patch -->\n', change(titled))
		expect(marked.codes).toContain('statement-unmatched')
		expect(marked.failure).not.toContain('statement-unmatched')
	})

	it.each([
		['the file', 'merge: replace', '', 'replace'],
		['a marker above it', 'merge: patch', '<!-- merge: replace -->\n', 'replace'],
		['a marker above it', 'merge: patch', '<!-- merge: combine -->\n', 'combine'],
	])('R281: it fails where %s sets another operation (%s) %s', (_, merge, marker, operation) => {
		const repo = `---\n${merge}\n---\n\n${ail}# Guide\n${marker}\n## Release\n\n<!-- ail remove: #R1 -->\n\n- **R9** Ours.\n`
		for (const base of [`${ail}# Guide\n\n## Release\n\n${statements}`, `${ail}# Guide\n\nIntro.\n`])
			expect(checked({ repo }, base)).toMatchObject({
				status: 'failed',
				failure: expect.stringContaining(`the section applies with ${operation}`),
			})
	})

	it('R281: it passes on what a change to a file below could cause alone', () => {
		const gone = `${ail}## Release\n\n<!-- ail remove: #R8 -->\n`
		expect(checked({ repo: gone })).toMatchObject({ status: 'passed', codes: ['statement-unmatched'] })
		expect(checked({ repo: gone }, '## Release\n\nplain\n')).toMatchObject({
			status: 'passed',
			codes: ['statement-unmatched'],
		})
		const section = '<!-- ail 0.1; extends: ref:acme/x#gone, ref:acme/x#release -->\n'
		expect(checked({ repo: section }).status).toBe('passed')
		const pinned = `${ail}## Release\n\n- **R2** Post.\n  <!-- ail over: ${printOf('- **R2** Email.')} -->\n`
		const nests = author.replace('- **R2** Email.\n', '- **R2** Email.\n  - **R2.1** All.\n')
		const lost = checked({ repo: pinned }, nests)
		expect(lost.status).toBe('passed')
		expect(lost.codes).toContain('statement-lost')
		for (const [repo, code] of [
			[`${ail}## Release\n\nOur way.\n`, 'statement-lost'],
			[`${ail}## Release\n\nOur way.\n\n- **R9** Tag.\n`, 'section-mixed'],
		] as const)
			expect(checked({ repo }, author.replace('[#R1]', 'R1'))).toMatchObject({ status: 'passed', codes: [code] })
	})

	it('R265: a file that both removes a statement and cites it fails', () => {
		for (const tier of ['repo', 'user', 'local'] as const)
			expect(checked({ [tier]: removesAndCites })).toMatchObject({
				status: 'failed',
				failure: expect.stringContaining('citation-removed'),
				codes: ['citation-removed'],
			})
	})

	it('R265: it only warns when the author’s or a managed file holds the citation', () => {
		expect(checked({ repo: removesCited })).toMatchObject({ status: 'passed', codes: ['citation-removed'] })
		const cites = `${ail}## More\n\n- **M1** See [ref:acme/x#R1].\n`
		expect(checked({ repo: removesCited, managed: cites }, author.replace('[#R1]', 'R1'))).toMatchObject({
			status: 'passed',
			codes: ['citation-removed'],
		})
	})

	it('R298: it fails when one of the user’s and the repository’s files cites what another removes, not when a managed one does', () => {
		const cites = `${ail}## More\n\n- **M1** See [ref:acme/x#R1].\n`
		const quiet = author.replace('[#R1]', 'R1')
		for (const [remover, citer] of [
			['user', 'repo'],
			['repo', 'user'],
			['local', 'repo'],
			['repo', 'local'],
		] as const)
			expect(checked({ [remover]: removesCited, [citer]: cites }, quiet).status).toBe('failed')
		expect(checked({ managed: removesCited, repo: cites }, quiet)).toMatchObject({
			status: 'passed',
			codes: ['citation-removed'],
		})
	})

	it('R265, R298: a plugin’s update never fails the check, and its own source folder does', () => {
		const plugin = `---\nextends: [acme]\n---\n\n${removesAndCites}`
		const cites = `${ail}## More\n\n- **M1** See [ref:acme/x#R1].\n`
		for (const tiers of [{ plugin }, { plugin: `---\nextends: [acme]\n---\n\n${removesCited}`, repo: cites }]) {
			const made = checked(tiers)
			expect(made).toMatchObject({ status: 'passed', failure: '' })
			expect(made.codes).toContain('citation-removed')
		}
		expect(source(removesAndCites).status).toBe('failed')
		expect(source(removesCited)).toMatchObject({ status: 'passed', codes: ['citation-removed'] })
	})

	it('R266: a citation that names nothing in the guide warns and does not fail', () => {
		const cites = `${ail}## More\n\n- **M1** See [ref:acme/x#R8].\n`
		expect(checked({ repo: cites })).toMatchObject({ status: 'passed', codes: ['citation-unresolved'] })
	})

	it('R116: a warning about a project section never fails it', () => {
		const root = mkdtempSync(join(tmpdir(), 'reference-check-root-'))
		mkdirSync(join(root, 'app/.agents/references'), { recursive: true })
		writeFileSync(join(root, 'app/.agents/references/x.md'), withNotice(writesAndRemoves))
		const layers: ReferenceLayers = {
			layers: [layer('plugin', { x: author }, 'acme')],
			harnesses: [],
			root,
			projects: new Map(),
		}
		const made = entryFor(checkReferences(layers, { names: ['x'] })[0])
		expect(made.status).toBe('passed')
		expect(made.codes).toContain('project-section-key-ignored')
	})
})
