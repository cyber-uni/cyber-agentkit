import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { instructionModelSchema } from '../instruction-language/instruction-model-schema.js'
import { escapeRegExp } from '../references/reference-advise-patterns.js'
import { referenceLayers } from '../references/reference-layers.js'
import { inputHashes, runInputOptions } from '../skill-design/input-hashes.js'
import { makeSkill, scopedSkill } from '../skill-design/skill-design.fixtures.js'
import { readSkill, type SkillFiles } from '../skill-design/skill-files.js'
import { createInstructionCommand } from './instruction.command.js'
import {
	definitionSkillFiles,
	explainSkill,
	explainSkillFiles,
	innerSkillPath,
	nestedSkillFiles,
	nestedSkills,
	referenceSkillFiles,
	titledSkillFiles,
} from './instruction-explain.fixtures.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-explain-'))
	// The walk up for a skill stops at a repository root, so a file here belongs to no skill.
	mkdirSync(join(root, '.git'))
})
afterEach(() => {
	rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')
const clear = () => {
	stdout.mockClear()
	stderr.mockClear()
}

const head = '<!-- ail 1.0 -->\n'
const write = (name: string, text: string) => {
	mkdirSync(dirname(join(root, name)), { recursive: true })
	writeFileSync(join(root, name), text)
	return join(root, name)
}

async function run(...args: string[]): Promise<number> {
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
		createInstructionCommand({ installedPlugins: async () => [] }),
	)
	try {
		const code = await app.parse<number | undefined>(['node', 'cyber-agentkit', 'instruction', 'explain', ...args])
		return typeof code === 'number' ? code : 0
	} catch (error) {
		return (error as { code?: number }).code ?? 1
	}
}

const agents = `${head}# Agents

## Commits
<!-- ail depends: #style, docs/guide.md#tone -->

Commit often.

## Style
<!-- section -->

Write plainly.

## Alone
<!-- section -->

Nothing here.

Names the units.
<!-- ail depends: #commits, #style, #alone -->
`
const guide = `${head}# Guide\n\n## Tone\n<!-- section -->\n\nPlain.\n\nNames the units.\n<!-- ail depends: #tone -->\n`

/** Every file under a folder with its content, to tell that nothing changed. */
function snapshot(folder: string): Record<string, string> {
	const out: Record<string, string> = {}
	const walk = (under: string) => {
		for (const entry of readdirSync(join(folder, under))) {
			const path = under ? `${under}/${entry}` : entry
			if (statSync(join(folder, path)).isDirectory()) walk(path)
			else out[path] = `${statSync(join(folder, path)).mtimeMs} ${readFileSync(join(folder, path), 'utf8')}`
		}
	}
	walk('')
	return out
}

/** The inputs `skill test` hashes for each scope of a skill, resolved as the command resolves them. */
async function hashed(folder: string) {
	const layers = await referenceLayers({
		cwd: process.cwd(),
		home: homedir(),
		platform: process.platform,
		env: process.env,
	})
	// The options a default run of `skill test` hashes with, from the one function both commands take them from.
	const options = await runInputOptions(layers, folder, { harness: 'claude-code', installed: async () => [] })
	return inputHashes(readSkill(folder) as SkillFiles, [], options)
}

const pinnedSections = `SKILL.md: in the skill explain-demo
note: what a change would make stale is for an edit that adds, removes, or changes no id, edge, link, router row, or heading
SKILL.md (file root)
  reads directly:
    line 8: #commands -> SKILL.md#commands
  reaches: SKILL.md#commands, SKILL.md#style, reference demo.guide#tone, references/notes.md
  depended on by: none
  criteria: C1 (line 41)
  a change would make stale:
    scopes: root, route, trigger
    cases: fire-route, overview, route-one, route-two, skip-other
      route-two: the rubrics it tests follow the skill's criteria list, which this text holds
    not listed: the trigger scopes of the other skills that run beside this one, which read its description
    may list more: a change stales only the scopes that read the part of the text it is in; a change that keeps every criterion id stales none of the cases that follow the criteria list
    by part of the file root:
      SKILL.md front matter: root, route
      SKILL.md root text: root
      SKILL.md shared text: route
      argument-hint: trigger
      description: trigger
SKILL.md#commands (Commands)
  reads directly: none
  reaches: none
  depended on by: SKILL.md
  a change would make stale:
    sections: SKILL.md
    scopes: root, route
    cases: overview, route-one, route-two
    by part of the section:
      SKILL.md router row for references/route.md: route
      SKILL.md#commands: root, route
SKILL.md#commands/route (Route)
  reads directly:
    line 25: #style -> SKILL.md#style
    line 25: ref:demo.guide#tone -> reference demo.guide#tone
  reaches: SKILL.md#style, reference demo.guide#tone, references/notes.md
  depended on by: SKILL.md
  a change would make stale:
    sections: SKILL.md
    scopes: root, route
    cases: overview, route-one, route-two
SKILL.md#style (Style)
  reads directly:
    line 30: references/notes.md -> references/notes.md
    line 30: references/gone.md: unresolved, the edge \`references/gone.md\` does not resolve: it names a file that is not there
  reaches: references/notes.md
  depended on by: SKILL.md#commands/route, references/route.md#steps
  a change would make stale:
    sections: SKILL.md, SKILL.md#commands/route, references/route.md#steps
    scopes: root, route
    cases: overview, route-one, route-two
SKILL.md#unused (Unused)
  no edge, and nothing depends on it
  a change would make stale: nothing
`

const pinnedSection = `SKILL.md: in the skill explain-demo
note: what a change would make stale is for an edit that adds, removes, or changes no id, edge, link, router row, or heading
SKILL.md#commands/route (Route)
  reads directly:
    line 25: #style -> SKILL.md#style
    line 25: ref:demo.guide#tone -> reference demo.guide#tone
  reaches: SKILL.md#style, reference demo.guide#tone, references/notes.md
  depended on by: SKILL.md
  a change would make stale:
    sections: SKILL.md
    scopes: root, route
    cases: overview, route-one, route-two
`

const pinnedCase = `case route-one of the skill explain-demo, scope route: 10 inputs (marked [whole] when read whole, [root only] when read at its root only: the text before its first ## heading and the text no ## or deeper section with an id owns; --section tells whether a section is read)
  SKILL.md front matter
  SKILL.md router row for references/route.md
  SKILL.md shared text
  SKILL.md#commands
  SKILL.md#style
  evals/evals.yaml settings
  reference demo.guide#tone
  references/gone.md (unresolved edge)
  references/notes.md [whole]
  references/route.md [whole]
edges that did not resolve:
  SKILL.md line 30: the edge \`references/gone.md\` names a file that is not there
the case's own definition, which skill test hashes with the case:
  its entry in evals/route/evals.yaml
  the rubrics it tests, in evals/evals.yaml: C1
  the criteria it names: C1 in SKILL.md (line 41)
`

const pinnedOverview = `case overview of the skill explain-demo, scope root: 9 inputs (marked [whole] when read whole, [root only] when read at its root only: the text before its first ## heading and the text no ## or deeper section with an id owns; --section tells whether a section is read)
  SKILL.md front matter
  SKILL.md root text
  SKILL.md#commands
  SKILL.md#style
  evals/evals.yaml settings
  reference demo.guide#tone
  references/gone.md (unresolved edge)
  references/notes.md [whole]
  references/route.md [root only]
edges that did not resolve:
  SKILL.md line 30: the edge \`references/gone.md\` names a file that is not there
the case's own definition, which skill test hashes with the case:
  its entry in evals/evals.yaml
  the rubrics it tests, in evals/evals.yaml: C1
  the criteria it names: C1 in SKILL.md (line 41)
  its files folder evals/files/overview
  its setup script evals/setup.sh
  its stubs, named in its entry: helper
`

describe('instruction explain: sections', () => {
	it('E1: shows for each section what it reads directly, what it reaches, what depends on it, and what a change would make stale', async () => {
		const skill = explainSkill()
		expect(await run(join(skill.folder, 'SKILL.md'))).toBe(0)
		const out = printed()
		expect(out).toContain('SKILL.md#commands/route (Route)\n  reads directly:\n    line 25: #style -> SKILL.md#style')
		expect(out).toContain('  reaches: SKILL.md#style, reference demo.guide#tone, references/notes.md')
		expect(out).toContain('  depended on by: SKILL.md#commands/route, references/route.md#steps')
		expect(out).toContain('    sections: SKILL.md, SKILL.md#commands/route, references/route.md#steps')
		expect(out).toContain('    scopes: root, route\n    cases: overview, route-one, route-two')
	})

	it('E2: derives what a change would make stale from the dependencies alone, whatever results are recorded', async () => {
		const skill = explainSkill()
		await run(join(skill.folder, 'SKILL.md'))
		const before = printed()
		writeFileSync(join(skill.folder, 'evals', 'expected.json'), '{"entries":{"overview":{"status":"failed"}}}\n')
		clear()
		await run(join(skill.folder, 'SKILL.md'))
		expect(printed()).toBe(before)
	})

	it('E3: shows an edge that does not resolve, or whose address is ambiguous, with the reason, and keeps it in what the section reads', async () => {
		write(
			'AGENTS.md',
			`${head}# A\n\n## P\n<!-- section -->\n\n### Inner\n<!-- section -->\n\n## Q\n<!-- section -->\n\n### Inner\n<!-- section -->\n\n## Uses\n<!-- ail depends: #inner, gone.md -->\n\nNames the units.\n<!-- ail depends: #p, #p/inner, #q, #q/inner, #uses -->\n`,
		)
		expect(await run(join(root, 'AGENTS.md'), '--section', 'uses')).toBe(0)
		expect(printed()).toContain(
			'    line 17: #inner: unresolved, the edge `#inner` does not resolve: it names more than one section or entry: `a/p/inner`, `a/q/inner`',
		)
		expect(printed()).toContain(
			'    line 17: gone.md: unresolved, the edge `gone.md` does not resolve: it names a file',
		)
	})

	it('E4: for a file of no skill, shows each section and what depends on it, and no scope or case', async () => {
		write('docs/guide.md', guide)
		expect(await run(write('AGENTS.md', agents))).toBe(0)
		const out = printed()
		expect(out.split('\n')[0]).toBe('AGENTS.md: in no skill, so no scope or case')
		expect(out).toContain(
			'AGENTS.md#style (Style)\n  reads directly: none\n  reaches: none\n  depended on by: AGENTS.md#commits',
		)
		expect(out).toContain('  reaches: AGENTS.md#style, docs/guide.md#tone')
		expect(out).not.toMatch(/scopes:|cases:/)
	})

	it('E5: takes an address as find does, and tells apart a file that does not opt in, no match, and an ambiguous address', async () => {
		write('docs/guide.md', guide)
		const file = write('AGENTS.md', agents)
		expect(await run(file, '--section', 'commits')).toBe(0)
		expect(printed()).toContain('AGENTS.md#commits (Commits)')
		expect(printed()).not.toContain('AGENTS.md#style (Style)')
		clear()
		expect(await run(file, '--section', 'nope')).toBe(1)
		expect(errors()).toMatch(/error: section-not-found: no section or entry of .*AGENTS\.md matches the address nope/)
		clear()
		const twice = write(
			'TWICE.md',
			`${head}# T\n\n## P\n<!-- section -->\n\n### Inner\n<!-- section -->\n\n## Q\n<!-- section -->\n\n### Inner\n<!-- section -->\n\nNames the units.\n<!-- ail depends: #p, #p/inner, #q, #q/inner -->\n`,
		)
		expect(await run(twice, '--section', 'inner')).toBe(1)
		expect(errors()).toMatch(/error: section-ambiguous: .*t\/p\/inner, t\/q\/inner; use a longer id path/)
		expect(printed()).toBe('')
		clear()
		expect(await run(write('PLAIN.md', '# Plain\n'), '--section', 'commits')).toBe(1)
		expect(errors()).toMatch(/error: not-opted-in:/)
	})

	it('E6: says a file that does not opt in has no model to explain, apart from a file that cannot be read', async () => {
		expect(await run(write('PLAIN.md', '# Plain\n'))).toBe(1)
		expect(errors()).toMatch(
			/error: not-opted-in: .*PLAIN\.md does not opt in to the instruction language, so it has no model to explain/,
		)
		clear()
		expect(await run(join(root, 'missing.md'))).toBe(1)
		expect(errors()).toMatch(/error: file-unreadable:/)
		expect(printed()).toBe('')
	})

	it('E17: says a section has no edge and nothing depends on it only when nothing would go stale either', async () => {
		const skill = explainSkill()
		expect(await run(join(skill.folder, 'references', 'route.md'))).toBe(0)
		expect(printed()).toContain(
			'references/route.md (file root)\n  reads directly: none\n  reaches: none\n  depended on by: none\n  a change would make stale:\n    scopes: root, route\n',
		)
		expect(printed()).not.toContain('references/route.md (file root)\n  no edge')
		clear()
	})

	it('E17: says so for a section with no edge that nothing depends on', async () => {
		const skill = makeSkill(titledSkillFiles, 'titled-demo')
		expect(await run(join(skill.folder, 'SKILL.md'), '--section', 'nested')).toBe(0)
		expect(printed()).toContain(
			'SKILL.md#titled-demo/nested (Nested)\n  no edge, and nothing depends on it\n  a change would make stale: nothing\n',
		)
	})
})

describe('instruction explain: cases', () => {
	it('E7: prints every input the scope of the case reads, the names skill test hashes for it, and each edge that did not resolve', async () => {
		const skill = explainSkill()
		const hashes = await hashed(skill.folder)
		for (const [name, scope] of [
			['overview', 'root'],
			['route-one', 'route'],
			['fire-route', 'trigger'],
		] as const) {
			clear()
			expect(await run(join(skill.folder, 'references', 'route.md'), '--case', name, '--format', 'json')).toBe(0)
			const out = JSON.parse(printed())
			expect(out.scope).toBe(scope)
			expect(out.inputs).toEqual(Object.keys(hashes?.inputs?.[scope] ?? {}).sort())
		}
		clear()
		await run(join(skill.folder, 'SKILL.md'), '--case', 'overview')
		expect(printed()).toContain(
			'edges that did not resolve:\n  SKILL.md line 30: the edge `references/gone.md` names a file that is not there\n',
		)
		expect(hashes?.unresolvedEdges).toEqual([
			'SKILL.md line 30: the edge `references/gone.md` names a file that is not there',
		])
	})

	it('E8: pins the text for a case, for every section, and for one section of a fixture skill', async () => {
		const skill = explainSkill()
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'route-one')).toBe(0)
		expect(printed()).toBe(pinnedCase)
		clear()
		expect(await run(join(skill.folder, 'SKILL.md'))).toBe(0)
		expect(printed()).toBe(pinnedSections)
		clear()
		expect(await run(join(skill.folder, 'SKILL.md'), '--section', 'route')).toBe(0)
		expect(printed()).toBe(pinnedSection)
		clear()
		expect(await run(join(explainSkill().folder, 'SKILL.md'), '--case', 'route-one')).toBe(0)
		expect(printed()).toBe(pinnedCase)
	})

	it('E9: fails --case on a file of no skill, saying it belongs to no skill', async () => {
		expect(await run(write('AGENTS.md', agents), '--case', 'overview')).toBe(1)
		expect(errors()).toMatch(/error: no-skill: .*AGENTS\.md belongs to no skill/)
		expect(printed()).toBe('')
	})

	it('E10: fails a case the skill does not have, naming the cases it has', async () => {
		const skill = explainSkill()
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'nope')).toBe(1)
		expect(errors()).toContain(
			'error: unknown-case: no case nope in the skill explain-demo; the cases are fire-route, overview, route-one, route-two, skip-other\n',
		)
		expect(printed()).toBe('')
	})

	it('E11: with --section, prints the closure of the case and whether the section is in it', async () => {
		const skill = explainSkill()
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'route-one', '--section', 'route')).toBe(0)
		expect(printed()).toBe(
			`${pinnedCase}section SKILL.md#commands/route: in the closure, read through SKILL.md#commands\n`,
		)
		clear()
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'route-one', '--section', 'unused')).toBe(0)
		expect(printed()).toBe(`${pinnedCase}section SKILL.md#unused: not in the closure\n`)
		clear()
		expect(await run(join(skill.folder, 'references', 'route.md'), '--case', 'overview', '--section', 'steps')).toBe(0)
		expect(printed()).toMatch(/\nsection references\/route\.md#steps: not in the closure\n$/)
		clear()
		expect(
			await run(
				join(skill.folder, 'references', 'route.md'),
				'--case',
				'overview',
				'--section',
				'steps',
				'--format',
				'json',
			),
		).toBe(0)
		expect(JSON.parse(printed()).section).toEqual({
			name: 'references/route.md#steps',
			inClosure: false,
			through: [],
			ownDefinition: false,
		})
	})

	it('E12: for a skill that does not opt in, prints the inputs skill test hashes for such a skill; --section needs the file to opt in', async () => {
		const skill = scopedSkill()
		const hashes = await hashed(skill.folder)
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'write-two', '--format', 'json')).toBe(0)
		const out = JSON.parse(printed())
		expect(out.scope).toBe('write')
		expect(out.inputs).toEqual(Object.keys(hashes?.inputs?.['write'] ?? {}).sort())
		expect(out.inputs).toContain('SKILL.md shared text')
		expect(out.model).toBeUndefined()
		clear()
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'write-two', '--section', 'x')).toBe(1)
		expect(errors()).toMatch(/error: not-opted-in:/)
		// A file that does not opt in, in a skill that does, fails the same way.
		const optedIn = explainSkill()
		clear()
		expect(await run(join(optedIn.folder, 'references', 'notes.md'), '--case', 'route-one', '--section', 'x')).toBe(1)
		expect(errors()).toMatch(/error: not-opted-in: .*notes\.md does not opt in/)
		// The file, not the skill, decides: an opted-in file of a skill that does not opt in answers --section.
		const mixed = scopedSkill({
			'references/write.md': `${head}# Write\n\n## Steps\n<!-- section -->\n\nWrite it.\n\n## Unreached\n<!-- section -->\n\nText.\n\nNames the units.\n<!-- ail depends: #steps, #unreached -->\n`,
		})
		clear()
		expect(
			await run(join(mixed.folder, 'references', 'write.md'), '--case', 'write-two', '--section', 'unreached'),
		).toBe(0)
		expect(printed()).toMatch(
			/\nsection references\/write\.md#unreached: in the closure, read through references\/write\.md\n$/,
		)
		expect(printed()).toContain('  references/write.md [whole]\n')
	})
})

describe('instruction explain: the criteria of a case', () => {
	it('E38: names the criteria a case grades and where each sits, beside its own definition', async () => {
		const skill = makeSkill(
			{
				...titledSkillFiles,
				'evals/evals.yaml': `${titledSkillFiles['evals/evals.yaml']}`.replace('criteria: [C1]', 'criteria: [C2]'),
			},
			'titled-demo',
		)
		await run(join(skill.folder, 'SKILL.md'), '--case', 'overview')
		expect(printed()).toContain(
			'  the rubrics it tests, in evals/evals.yaml: C2\n  the criteria it names: C2 in SKILL.md#titled-demo/done-when (line 40)\n',
		)
		clear()
		await run(join(skill.folder, 'SKILL.md'), '--case', 'overview', '--format', 'json')
		expect(JSON.parse(printed()).criteria).toEqual([{ id: 'C2', at: 'SKILL.md#titled-demo/done-when', line: 40 }])
		clear()
		// A case that names none follows the skill's list, and lists none of its own.
		await run(join(skill.folder, 'SKILL.md'), '--case', 'route-two')
		expect(printed()).not.toContain('the criteria it names')
	})

	it("E38: says so for a criterion the skill's list does not hold", async () => {
		const skill = makeSkill(
			{
				...titledSkillFiles,
				'evals/evals.yaml': `${titledSkillFiles['evals/evals.yaml']}`.replace('criteria: [C1]', 'criteria: [C9]'),
			},
			'titled-demo',
		)
		await run(join(skill.folder, 'SKILL.md'), '--case', 'overview')
		expect(printed()).toContain("  the criteria it names: C9, not in the skill's criteria list\n")
	})
})

describe('instruction explain: data and side effects', () => {
	it('E13: gives the model, as the published schema defines it, beside the same facts the text shows', async () => {
		const skill = explainSkill()
		expect(await run(join(skill.folder, 'SKILL.md'), '--format', 'json')).toBe(0)
		const out = JSON.parse(printed())
		const validate = new Ajv2020({ strict: true }).compile(instructionModelSchema)
		expect(validate(out.model), JSON.stringify(validate.errors)).toBe(true)
		expect(out.model.path).toBe('SKILL.md')
		const route = out.sections.find((item: { name: string }) => item.name === 'SKILL.md#commands/route')
		expect(route).toEqual({
			name: 'SKILL.md#commands/route',
			section: 2,
			heading: 'Route',
			reads: [
				{ target: '#style', line: 25, status: 'resolved', leadsTo: 'SKILL.md#style' },
				{ target: 'ref:demo.guide#tone', line: 25, status: 'resolved', leadsTo: 'reference demo.guide#tone' },
			],
			reaches: ['SKILL.md#style', 'reference demo.guide#tone', 'references/notes.md'],
			dependedOnBy: ['SKILL.md'],
			stale: { sections: ['SKILL.md'], scopes: ['root', 'route'], cases: ['overview', 'route-one', 'route-two'] },
		})
		clear()
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'route-one', '--format', 'json')).toBe(0)
		const closure = JSON.parse(printed())
		expect(validate(closure.model)).toBe(true)
		expect(closure.inputs).toEqual(
			pinnedCase
				.split('\n')
				.slice(1, 11)
				.map((line) => line.trim().replace(/ \[whole\]$/, '')),
		)
		expect(closure.whole).toEqual(['references/notes.md', 'references/route.md'])
		expect(closure.rootOnly).toEqual([])
		expect(closure.definition).toEqual({ entry: 'evals/route/evals.yaml', rubrics: ['C1'], stubs: [] })
	})

	it('E14: changes no file', async () => {
		const skill = explainSkill()
		const before = snapshot(skill.folder)
		await run(join(skill.folder, 'SKILL.md'))
		await run(join(skill.folder, 'SKILL.md'), '--section', 'route', '--format', 'json')
		await run(join(skill.folder, 'SKILL.md'), '--case', 'route-one', '--section', 'style')
		expect(snapshot(skill.folder)).toEqual(before)
	})

	it('E15: lists the criteria the skill tools read under the section that holds each, and none in the model', async () => {
		const skill = makeSkill(titledSkillFiles, 'titled-demo')
		await run(join(skill.folder, 'SKILL.md'), '--section', 'done-when')
		expect(printed()).toContain(
			'\n  criteria: C1 (line 39), C2 (line 40)\n  a change would make stale:\n    cases: route-two\n',
		)
		expect(titledSkillFiles['SKILL.md']?.split('\n')[38]).toMatch(/^- \*\*C1\./)
		clear()
		await run(join(skill.folder, 'SKILL.md'), '--format', 'json')
		const out = JSON.parse(printed())
		const holding = out.sections.filter((item: { criteria?: unknown }) => item.criteria)
		expect(holding).toHaveLength(1)
		expect(holding[0]).toMatchObject({
			name: 'SKILL.md#titled-demo/done-when',
			criteria: [
				{ id: 'C1', line: 39 },
				{ id: 'C2', line: 40 },
			],
		})
		expect(JSON.stringify(out.model)).not.toContain('criteria')
	})

	it("E15: lists a router skill's criteria in the command file that holds them, and one with no id as such", async () => {
		const skill = explainSkill({
			'references/route.md': `${explainSkillFiles['references/route.md']}\n## Done when\n\n- **C2.** It routes.\n- It has no id.\n`,
		})
		await run(join(skill.folder, 'references', 'route.md'))
		expect(printed()).toContain('  depended on by: none\n  criteria: C2 (line 14), no id (line 15)\n')
	})

	it('E16: tells each outcome apart, and gives the same answer each time', async () => {
		const skill = explainSkill()
		write('docs/guide.md', guide)
		const file = write('AGENTS.md', agents)
		const twice = write(
			'TWICE.md',
			`${head}# T\n\n## P\n<!-- section -->\n### I\n<!-- section -->\n## Q\n<!-- section -->\n### I\n<!-- section -->\n\nNames the units.\n<!-- ail depends: #p, #p/i, #q, #q/i -->\n`,
		)
		const outcome = async (...args: string[]) => {
			clear()
			const code = await run(...args)
			return code === 0 ? 'explained' : (/error: ([a-z-]+):/.exec(errors())?.[1] ?? 'none')
		}
		const outcomes = [
			await outcome(file),
			await outcome(write('PLAIN.md', '# Plain\n')),
			await outcome(join(root, 'missing.md')),
			await outcome(file, '--section', 'nope'),
			await outcome(twice, '--section', 'i'),
			await outcome(join(skill.folder, 'SKILL.md'), '--case', 'nope'),
			await outcome(file, '--case', 'overview'),
		]
		expect(outcomes).toEqual([
			'explained',
			'not-opted-in',
			'file-unreadable',
			'section-not-found',
			'section-ambiguous',
			'unknown-case',
			'no-skill',
		])
		clear()
		await run(file)
		const first = printed()
		clear()
		await run(file)
		expect(printed()).toBe(first)
	})
})

describe('instruction explain: file root, membership, and evals that cannot be read', () => {
	it('E18: prints the edges of no section under the file root, and what a change to it stales by part, the trigger scope included', async () => {
		const skill = explainSkill()
		expect(await run(join(skill.folder, 'SKILL.md'))).toBe(0)
		const rootEntry = printed().split('\nSKILL.md#')[0] as string
		expect(rootEntry).toContain('SKILL.md (file root)\n  reads directly:\n    line 8: #commands -> SKILL.md#commands')
		expect(rootEntry).toContain(
			'    scopes: root, route, trigger\n    cases: fire-route, overview, route-one, route-two, skip-other\n',
		)
		expect(rootEntry.endsWith('\n      description: trigger')).toBe(true)
		expect(rootEntry).toContain('      SKILL.md root text: root\n')
		expect(rootEntry).toContain('      argument-hint: trigger\n')
		// The router row sits under `#commands`, so the section that holds it lists it, and the root does not.
		expect(rootEntry).not.toContain('SKILL.md router row')
		clear()
		expect(await run(join(skill.folder, 'SKILL.md'), '--format', 'json')).toBe(0)
		const hashes = await hashed(skill.folder)
		const root = JSON.parse(printed()).sections[0]
		expect(root.name).toBe('SKILL.md')
		// Each part is an input name the hashing gives, and each scope listed for it hashes that input.
		for (const part of root.stale.parts)
			for (const scope of part.scopes) expect(Object.keys(hashes?.inputs?.[scope] ?? {})).toContain(part.input)
		expect(root.stale.parts).toContainEqual({ input: 'description', scopes: ['trigger'] })
		expect(root.stale.parts).toContainEqual({ input: 'argument-hint', scopes: ['trigger'] })
		expect(root.stale.scopes).toEqual(['root', 'route', 'trigger'])
	})

	it('E19: counts the opted-in files of a skill outside its evals, and for a file of no skill that file alone', async () => {
		const skill = explainSkill()
		expect(await run(join(skill.folder, 'SKILL.md'), '--section', 'style')).toBe(0)
		expect(printed()).toContain('  depended on by: SKILL.md#commands/route, references/route.md#steps')
		clear()
		write('docs/guide.md', guide)
		write(
			'docs/other.md',
			`${head}# Other\n\n## Uses\n<!-- ail depends: ../AGENTS.md#style -->\n\nNames the units.\n<!-- ail depends: #uses -->\n`,
		)
		expect(await run(write('AGENTS.md', agents), '--section', 'style')).toBe(0)
		expect(printed()).toContain('  depended on by: AGENTS.md#commits\n')
		expect(printed()).not.toContain('other.md')
	})

	it('E20: treats a file no skill lists as part of no skill, and fails --case on it before its opt-in status', async () => {
		expect(await run(write('PLAIN.md', '# Plain\n'), '--case', 'overview')).toBe(1)
		expect(errors()).toMatch(/error: no-skill: .*PLAIN\.md belongs to no skill/)
		clear()
		expect(await run(write('AGENTS.md', agents))).toBe(0)
		expect(printed().split('\n')[0]).toBe('AGENTS.md: in no skill, so no scope or case')
		// A file under a skill folder that the skill does not list, such as one under node_modules, is part of no skill.
		const skill = explainSkill({
			'node_modules/pkg/README.md': `${head}# Pkg\n\n## A\n<!-- section -->\n\nNames the units.\n<!-- ail depends: #a -->\n`,
		})
		clear()
		const unlisted = join(skill.folder, 'node_modules', 'pkg', 'README.md')
		expect(await run(unlisted)).toBe(0)
		expect(printed().split('\n')[0]).toBe('README.md: in no skill, so no scope or case')
		clear()
		expect(await run(unlisted, '--case', 'overview')).toBe(1)
		expect(errors()).toMatch(/error: no-skill:/)
	})

	it('E21: tells apart a skill whose evals cannot be read, and shows no scope or case for it', async () => {
		const skill = explainSkill()
		rmSync(join(skill.folder, 'evals'), { recursive: true, force: true })
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'overview')).toBe(1)
		expect(errors()).toMatch(/error: (no-cases|evals-invalid): /)
		expect(errors()).not.toContain('unknown-case')
		clear()
		expect(await run(join(skill.folder, 'SKILL.md'))).toBe(0)
		expect(printed().split('\n')[0]).toContain('whose evals cannot be read')
		expect(printed()).not.toMatch(/scopes:|cases:/)
	})
})

describe('instruction explain: what the hashing reads beside the edges', () => {
	it('E22: matches a section of the file a named reference resolves from against the inputs named for that reference', async () => {
		const skill = explainSkill()
		const guide = join(skill.folder, 'references', 'demo.guide.default.md')
		expect(await run(guide, '--section', 'tone')).toBe(0)
		expect(printed()).toContain(
			'references/demo.guide.default.md#tone (Tone)\n  reads directly: none\n  reaches: none\n  depended on by: SKILL.md#commands/route\n  a change would make stale:\n    sections: SKILL.md, SKILL.md#commands/route\n    scopes: root, route\n    cases: overview, route-one, route-two\n',
		)
		clear()
		expect(await run(guide, '--case', 'route-one', '--section', 'tone')).toBe(0)
		expect(printed()).toMatch(
			/\nsection references\/demo\.guide\.default\.md#tone: in the closure, read through reference demo\.guide#tone\n$/,
		)
		clear()
		expect(await run(guide, '--case', 'route-one', '--section', 'other')).toBe(0)
		expect(printed()).toMatch(/: not in the closure\n$/)
	})

	it('E22: for a reference read by its ## headings, counts the scopes that read the heading part a section sits in', async () => {
		const skill = makeSkill(
			{
				'SKILL.md':
					'---\nname: legacy-ref\ndescription: Load a reference. Not for anything else.\nmetadata:\n  references: demo.guide\n---\n\n# Legacy\n\nFollow the `demo.guide` reference for its Tone.\n',
				'references/demo.guide.default.md': `${head}# Demo guide\n\n## Tone\n<!-- section -->\n\nPlain tone.\n\n## Other\n<!-- section -->\n\nOther text.\n\nNames the units.\n<!-- ail depends: #tone, #other -->\n`,
				'evals/evals.yaml': 'outcome:\n  - { id: overview, prompt: what can you do }\n',
			},
			'legacy-ref',
		)
		const guide = join(skill.folder, 'references', 'demo.guide.default.md')
		expect(await run(guide)).toBe(0)
		// The scope names Tone, so it reads that part and not Other: what a heading part holds is told by its text.
		expect(printed()).toContain(
			'references/demo.guide.default.md#tone (Tone)\n  reads directly: none\n  reaches: none\n  depended on by: none\n  a change would make stale:\n    scopes: root\n    cases: overview\nreferences/demo.guide.default.md#other (Other)\n  no edge, and nothing depends on it\n  a change would make stale: nothing\n',
		)
		clear()
		expect(await run(guide, '--case', 'overview', '--section', 'tone')).toBe(0)
		expect(printed()).toMatch(
			/\nsection references\/demo\.guide\.default\.md#tone: in the closure, read through reference demo\.guide ## Tone\n$/,
		)
		clear()
		expect(await run(guide, '--section', 'tone', '--format', 'json')).toBe(0)
		expect(JSON.parse(printed()).sections[0].stale).toEqual({ sections: [], scopes: ['root'], cases: ['overview'] })
	})

	it('E23: lists a case whose own definition holds the file as stale, for the root and each section, and says why', async () => {
		const skill = explainSkill()
		const fixture = join(skill.folder, 'evals', 'files', 'overview', 'AGENTS.md')
		expect(await run(fixture)).toBe(0)
		const why =
			"    cases: overview\n      overview: the file is part of the case's own definition, which skill test hashes with the case, not something its scope reads\n"
		expect(printed()).toContain(
			`evals/files/overview/AGENTS.md (file root)\n  reads directly: none\n  reaches: none\n  depended on by: none\n  a change would make stale:\n${why}`,
		)
		expect(printed()).toContain(
			`evals/files/overview/AGENTS.md#rules (Rules)\n  reads directly: none\n  reaches: none\n  depended on by: none\n  a change would make stale:\n${why}`,
		)
		clear()
		expect(await run(fixture, '--case', 'overview', '--section', 'rules')).toBe(0)
		expect(printed()).toMatch(
			/\nsection evals\/files\/overview\/AGENTS\.md#rules: not in the closure; the file is part of the case's own definition, which skill test hashes with the case\n$/,
		)
		clear()
		expect(await run(fixture, '--format', 'json')).toBe(0)
		expect(JSON.parse(printed()).sections[1].stale).toEqual({
			sections: [],
			scopes: [],
			cases: ['overview'],
			ownDefinition: ['overview'],
		})
	})

	it('E24: marks which inputs of a case are read whole, and which are read at their root only, keeping the names', async () => {
		const linked = explainSkill({
			'references/route.md': `${head}# Route\n\nSee [the guide](guide.md).\n\n## Steps\n<!-- ail depends: ../SKILL.md#style -->\n\nPick the command.\n\nNames the units.\n<!-- ail depends: #steps -->\n`,
			'references/guide.md': `${head}# Guide\n\nRoot text.\n\n## Deep\n<!-- section -->\n\nDeep text.\n\nNames the units.\n<!-- ail depends: #deep -->\n`,
		})
		expect(await run(join(linked.folder, 'SKILL.md'), '--case', 'route-one')).toBe(0)
		expect(printed()).toContain('  references/guide.md [root only]\n')
		expect(printed()).toContain('  references/route.md [whole]\n')
		expect(printed()).toContain('  SKILL.md#style\n')
		clear()
		expect(await run(join(linked.folder, 'SKILL.md'), '--case', 'route-one', '--format', 'json')).toBe(0)
		const out = JSON.parse(printed())
		expect(out.inputs).toContain('references/guide.md')
		expect(out.rootOnly).toEqual(['references/guide.md'])
		expect(out.whole).toContain('references/route.md')
		clear()
		expect(await run(join(linked.folder, 'references', 'guide.md'), '--case', 'route-one', '--section', 'deep')).toBe(0)
		expect(printed()).toMatch(/: not in the closure\n$/)
	})

	it("E25: after a case's closure, names the case's own definition as skill test hashes it: its entry, rubrics, and files folder", async () => {
		const skill = explainSkill()
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'overview')).toBe(0)
		expect(printed()).toBe(pinnedOverview)
		clear()
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'overview', '--format', 'json')).toBe(0)
		expect(JSON.parse(printed()).definition).toEqual({
			entry: 'evals/evals.yaml',
			rubrics: ['C1'],
			files: 'evals/files/overview',
			setup: 'evals/setup.sh',
			stubs: ['helper'],
		})
		clear()
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'fire-route')).toBe(0)
		expect(printed()).toMatch(
			/the case's own definition, which skill test hashes with the case:\n {2}its entry in evals\/evals\.yaml\n {2}the rubrics it tests, in evals\/evals\.yaml: none\n$/,
		)
	})
})

describe('instruction explain: what reads a piece of text, by the text each hashed input covers', () => {
	const why =
		"the file is part of the case's own definition, which skill test hashes with the case, not something its scope reads"
	const parts = 'may list more: a change stales only the scopes that read the part of the text it is in'

	it('E27: lists the scope of a router row under the section with an id that holds it, and the scopes that read a titled section', async () => {
		const skill = makeSkill(titledSkillFiles, 'titled-demo')
		const file = join(skill.folder, 'SKILL.md')
		expect(await run(file)).toBe(0)
		const out = printed()
		expect(out.split('\nSKILL.md#')[0]).not.toContain('SKILL.md router row')
		expect(out).toContain(
			`SKILL.md#titled-demo/commands (Commands)\n  reads directly: none\n  reaches: none\n  depended on by: none\n  a change would make stale:\n    scopes: route\n    cases: route-one, route-two\n    ${parts}\n    by part of the section:\n      SKILL.md router row for references/route.md: route\n`,
		)
		// The title carries an id, yet the root scope and the command scope read the text before the first `##`.
		expect(out).toContain(
			`SKILL.md#titled-demo (Titled demo)\n  reads directly: none\n  reaches: none\n  depended on by: none\n  a change would make stale:\n    scopes: root, route\n    cases: overview, route-one, route-two\n    ${parts}\n    by part of the section:\n      SKILL.md root text: root\n      SKILL.md shared text: route\n`,
		)
		clear()
		expect(await run(file, '--case', 'route-one', '--section', 'commands')).toBe(0)
		expect(printed()).toMatch(
			/\nsection SKILL\.md#titled-demo\/commands: in the closure, read through SKILL\.md router row for references\/route\.md; may list more: a change stales only the scopes that read the part of the text it is in\n$/,
		)
		clear()
		expect(await run(file, '--case', 'overview', '--section', 'titled-demo')).toBe(0)
		expect(printed()).toMatch(/\nsection SKILL\.md#titled-demo: in the closure, read through SKILL\.md root text\n$/)
	})

	it('E27: lists the scope that reads a linked file whose sections are all `#` sections, which its root covers whole', async () => {
		const skill = makeSkill(titledSkillFiles, 'titled-demo')
		const rules = join(skill.folder, 'references', 'rules.md')
		expect(await run(rules, '--section', 'manner')).toBe(0)
		expect(printed()).toContain('  a change would make stale:\n    scopes: root\n    cases: overview\n')
		clear()
		expect(await run(rules, '--case', 'overview', '--section', 'manner')).toBe(0)
		expect(printed()).toContain('  references/rules.md [root only]\n')
		expect(printed()).toMatch(
			/\nsection references\/rules\.md#manner: in the closure, read through references\/rules\.md\n$/,
		)
	})

	it('E27: names a front matter key no scope reads, and says the root may list more for it', async () => {
		const skill = makeSkill(titledSkillFiles, 'titled-demo')
		expect(await run(join(skill.folder, 'references', 'guide.md'), '--format', 'json')).toBe(0)
		const root = JSON.parse(printed()).sections[0]
		expect(root.stale.unread).toEqual(['description'])
		expect(root.stale.mayListMore).toEqual(['parts'])
		clear()
		expect(await run(join(skill.folder, 'references', 'guide.md'))).toBe(0)
		expect(printed()).toContain('    read by no scope: description in the front matter\n')
	})

	it('E28: in a skill that does not opt in, lists and marks whole a reference with no `##` section and a file a reference links', async () => {
		const skill = makeSkill(referenceSkillFiles(false), 'reference-demo')
		expect(await run(join(skill.folder, 'references', 'demo.flat.default.md'), '--section', 'detail')).toBe(0)
		expect(printed()).toContain('    scopes: root\n    cases: overview\n')
		clear()
		expect(await run(join(skill.folder, 'references', 'extra.md'))).toBe(0)
		expect(printed()).toContain(
			'references/extra.md (file root)\n  reads directly: none\n  reaches: none\n  depended on by: none\n  a change would make stale:\n    scopes: root\n    cases: overview\n    by part of the file root:\n      reference demo.links -> extra.md: root\n',
		)
		expect(printed()).toContain(
			'references/extra.md#part (Part)\n  reads directly: none\n  reaches: none\n  depended on by: none\n  a change would make stale:\n    scopes: root\n',
		)
		clear()
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'overview')).toBe(0)
		expect(printed()).toContain('  reference demo.flat [whole]\n')
		expect(printed()).toContain('  reference demo.links -> extra.md [whole]\n')
		expect(printed()).toContain('  reference demo.guide ## Tone\n')
	})

	it('E28: in a skill that opts in, marks a reference read at its root only, and lists what reads the root of the file it resolves from', async () => {
		const skill = makeSkill(referenceSkillFiles(true), 'reference-demo')
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'overview')).toBe(0)
		expect(printed()).toContain('  reference demo.guide [root only]\n')
		expect(printed()).toContain('  reference demo.links -> extra.md [whole]\n')
		clear()
		const guide = join(skill.folder, 'references', 'demo.guide.default.md')
		expect(await run(guide)).toBe(0)
		expect(printed()).toContain(
			'references/demo.guide.default.md (file root)\n  reads directly: none\n  reaches: none\n  depended on by: none\n  a change would make stale:\n    scopes: root\n    cases: overview\n    by part of the file root:\n      reference demo.guide: root\n',
		)
		expect(printed()).toContain('references/demo.guide.default.md#tone (Tone)\n  no edge, and nothing depends on it\n')
	})

	it("E33: reads a named reference's opt-in from its composed front matter, as skill test does (R39, instruction-model R33)", async () => {
		const skill = makeSkill(referenceSkillFiles(true), 'reference-demo')
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'overview')).toBe(0)
		// `demo.front` opts in through `metadata.ail` of its front matter, which its resolved text does not hold.
		expect(printed()).toContain('  reference demo.front [root only]\n')
		expect(printed()).toContain('  reference demo.front front matter [whole]\n')
		// A reference with front matter and only the comment form does not opt in, so it is read whole.
		const comment = makeSkill(
			{
				...referenceSkillFiles(true),
				'references/demo.front.default.md': referenceSkillFiles(true)
					['references/demo.front.default.md']?.replace('metadata:\n  ail: "1.0"\n', '')
					.replace('# Front guide', '<!-- ail 1.0 -->\n# Front guide') as string,
			},
			'reference-comment',
		)
		clear()
		expect(await run(join(comment.folder, 'SKILL.md'), '--case', 'overview')).toBe(0)
		expect(printed()).toContain('  reference demo.front [whole]\n')
		expect(printed()).not.toContain('demo.front front matter')
	})

	it('E33: reads the file it is given by its own front matter: a reference file with front matter and only the comment form does not opt in (R38, instruction-explain#UC1.15)', async () => {
		const skill = makeSkill(
			{
				...referenceSkillFiles(true),
				'references/layer.md':
					'---\nname: layer\n---\n<!-- ail 1.0 -->\n# Layer\n\n## One\n<!-- section -->\n\nText.\n\nNames the units.\n<!-- ail depends: #one -->\n',
				'references/optin.md':
					'---\nname: optin\nmetadata:\n  ail: "1.0"\n---\n# Opt\n\n## One\n<!-- section -->\n\nText.\n\nNames the units.\n<!-- ail depends: #one -->\n',
			},
			'reference-demo',
		)
		expect(await run(join(skill.folder, 'references', 'layer.md'))).toBe(1)
		expect(errors()).toMatch(/error: not-opted-in: .*layer\.md does not opt in/)
		clear()
		expect(await run(join(skill.folder, 'references', 'optin.md'))).toBe(0)
		expect(printed()).toContain('references/optin.md#one')
	})

	it('E33: a reference file whose front matter holds only record keys opts in with the comment form (R38, instruction-model K11)', async () => {
		const skill = makeSkill(
			{
				...referenceSkillFiles(true),
				'references/noted.md':
					'---\nnotice: "Generated."\n---\n<!-- ail 1.0 -->\n# Guide\n\n## Tone\n<!-- section -->\n\nText.\n\nNames the units.\n<!-- ail depends: #tone -->\n',
				'references/described.md':
					'---\nnotice: "Generated."\ndescription: d\n---\n<!-- ail 1.0 -->\n# Guide\n\n## Tone\n<!-- section -->\n\nText.\n\nNames the units.\n<!-- ail depends: #tone -->\n',
			},
			'reference-demo',
		)
		expect(await run(join(skill.folder, 'references', 'noted.md'))).toBe(0)
		expect(printed()).toContain('references/noted.md#tone')
		clear()
		expect(await run(join(skill.folder, 'references', 'described.md'))).toBe(1)
		expect(errors()).toMatch(/not-opted-in: .*described\.md does not opt in/)
	})

	it('E29: lists the cases of a skill that holds the file in a case of its own, and answers --case for such a case', async () => {
		const { outer, inner } = nestedSkills()
		const file = join(inner.folder, 'SKILL.md')
		expect(await run(file, '--section', 'steps')).toBe(0)
		expect(printed()).toContain(
			`SKILL.md#steps (Steps)\n  reads directly: none\n  reaches: none\n  depended on by: none\n  a change would make stale:\n    cases of the skill outer, which holds this one: explain-case\n      explain-case: ${why}\n`,
		)
		expect(printed().split('\n')[0]).toBe('SKILL.md: in the skill inner')
		clear()
		expect(await run(file, '--case', 'explain-case', '--section', 'steps')).toBe(0)
		expect(printed().split('\n')[0]).toMatch(/^case explain-case of the skill outer, scope root:/)
		expect(printed()).toContain('  its files folder evals/files/explain-skill\n')
		expect(printed()).toMatch(
			new RegExp(
				`\\nsection ${escapeRegExp(innerSkillPath)}\\/SKILL\\.md#steps: not in the closure; the file is part of the case's own definition, which skill test hashes with the case\\n$`,
			),
		)
		clear()
		expect(await run(file, '--format', 'json')).toBe(0)
		expect(JSON.parse(printed()).sections[0].stale.enclosing).toEqual([
			{ skill: 'outer', cases: ['explain-case'], ownDefinition: ['explain-case'] },
		])
		clear()
		expect(await run(file, '--case', 'other-case')).toBe(0)
		clear()
		expect(await run(join(outer.folder, 'SKILL.md'), '--case', 'inner-case')).toBe(1)
		expect(errors()).toMatch(/error: unknown-case:/)
	})

	it("E30: lists the cases whose rubrics follow the skill's criteria list for the text that holds it, and says only an id edit stales them", async () => {
		const skill = makeSkill(definitionSkillFiles, 'definition-demo')
		const file = join(skill.folder, 'SKILL.md')
		expect(await run(file, '--section', 'done-when')).toBe(0)
		expect(printed()).toContain(
			"  a change would make stale:\n    cases: overview, route-two\n      overview, route-two: the rubrics it tests follow the skill's criteria list, which this text holds\n    may list more: a change that keeps every criterion id stales none of the cases that follow the criteria list\n",
		)
		clear()
		expect(await run(file, '--case', 'route-two', '--section', 'done-when')).toBe(0)
		expect(printed()).toContain(
			"  the rubrics it tests, in evals/evals.yaml: C1, C2 (the skill's criteria list, as its entry names no criteria)\n",
		)
		expect(printed()).toMatch(
			/\nsection SKILL\.md#done-when: not in the closure; it holds the skill's criteria list, which the case's rubrics follow; may list more: .*\n$/,
		)
		clear()
		expect(await run(file, '--case', 'route-one', '--format', 'json')).toBe(0)
		expect(JSON.parse(printed()).followsCriteria).toBeUndefined()
		clear()
		expect(await run(file, '--case', 'route-two', '--format', 'json')).toBe(0)
		expect(JSON.parse(printed()).followsCriteria).toBe(true)
	})

	it('E31: says once that the lists are for an edit that keeps ids and edges, and what it does not search or list', async () => {
		const note =
			'note: what a change would make stale is for an edit that adds, removes, or changes no id, edge, link, router row, or heading'
		const skill = explainSkill()
		expect(await run(join(skill.folder, 'SKILL.md'))).toBe(0)
		expect(
			printed()
				.split('\n')
				.filter((line) => line === note),
		).toHaveLength(1)
		expect(printed().split('\n')[1]).toBe(note)
		expect(printed()).toContain(
			'    not listed: the trigger scopes of the other skills that run beside this one, which read its description\n',
		)
		expect(printed()).not.toContain('not searched')
		// A file of no skill, wherever it sits: any skill may load it by a reference name, and none is searched, so
		// "nothing" is never printed as if it were known, and the sections that depend on it are still listed (R32).
		clear()
		write('docs/guide.md', guide)
		expect(await run(write('AGENTS.md', agents))).toBe(0)
		expect(printed()).toBe(
			[
				'AGENTS.md: in no skill, so no scope or case',
				note,
				'note: the file is in no skill: skills that load it by a reference name, and skills whose cases hold it in their own files, are not searched, so a change may stale cases of theirs that are not listed',
				'AGENTS.md (file root)',
				'  reads directly: none',
				'  reaches: none',
				'  depended on by: none',
				"  a change would make stale: no section here; not searched: the skills that load the file by a reference name or hold it in a case's own files",
				'  stored comparisons of this file it would make stale: none',
				'AGENTS.md#commits (Commits)',
				'  reads directly:',
				'    line 5: #style -> AGENTS.md#style',
				'    line 5: docs/guide.md#tone -> docs/guide.md#tone',
				'  reaches: AGENTS.md#style, docs/guide.md#tone',
				'  depended on by: none',
				"  a change would make stale: no section here; not searched: the skills that load the file by a reference name or hold it in a case's own files",
				'  stored comparisons of this file it would make stale: none',
				'AGENTS.md#style (Style)',
				'  reads directly: none',
				'  reaches: none',
				'  depended on by: AGENTS.md#commits',
				'  a change would make stale:',
				'    sections: AGENTS.md#commits',
				"    not searched: the skills that load the file by a reference name or hold it in a case's own files",
				'  stored comparisons of this file it would make stale: none',
				'AGENTS.md#alone (Alone)',
				'  reads directly: none',
				'  reaches: none',
				'  depended on by: none',
				"  a change would make stale: no section here; not searched: the skills that load the file by a reference name or hold it in a case's own files",
				'  stored comparisons of this file it would make stale: none',
				'',
			].join('\n'),
		)
		expect(printed()).not.toContain('no edge, and nothing depends on it')
		expect(printed()).not.toMatch(/a change would make stale: nothing/)
		for (const reference of [write('references/demo.guide.md', guide), write('managed/demo.other.md', guide)]) {
			clear()
			expect(await run(reference)).toBe(0)
			expect(printed()).toContain(
				"(Tone)\n  reads directly: none\n  reaches: none\n  depended on by: none\n  a change would make stale: no section here; not searched: the skills that load the file by a reference name or hold it in a case's own files\n",
			)
			clear()
			expect(await run(reference, '--format', 'json')).toBe(0)
			expect(JSON.parse(printed()).notes).toHaveLength(2)
		}
	})

	it("E31: describes in its help the marks, the case's own definition, and the cases listed for it", async () => {
		await run('--help')
		const help = printed()
		expect(help).toContain('[whole]')
		expect(help).toContain("the case's own definition")
		expect(help).toContain('the cases whose own definition holds the file')
	})
})

describe('instruction explain: what the output claims', () => {
	const legend =
		'[root only] when read at its root only: the text before its first ## heading and the text no ## or deeper section with an id owns; --section tells whether a section is read)'

	it('E24: marks [root only] a file whose title has an id, and --section tells that the section on the title is read', async () => {
		const skill = makeSkill(titledSkillFiles, 'titled-demo')
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'overview')).toBe(0)
		expect(printed().split('\n')[0]).toContain(legend)
		expect(printed()).toContain('  references/guide.md [root only]\n')
		expect(printed()).not.toContain('references/guide.md#guide')
		const guide = join(skill.folder, 'references', 'guide.md')
		clear()
		expect(await run(guide, '--case', 'overview', '--section', 'guide')).toBe(0)
		expect(printed()).toMatch(
			/\nsection references\/guide\.md#guide: in the closure, read through references\/guide\.md\n$/,
		)
		clear()
		expect(await run(guide, '--case', 'overview', '--section', 'deep')).toBe(0)
		expect(printed()).toMatch(/\nsection references\/guide\.md#guide\/deep: not in the closure\n$/)
	})

	it("E32: counts the front matter of a named reference's file as read by the scopes that read the reference, and says it may list more", async () => {
		const skill = makeSkill(referenceSkillFiles(true), 'reference-demo')
		expect(await run(join(skill.folder, 'references', 'demo.front.default.md'), '--section', 'front-part')).toBe(0)
		clear()
		expect(await run(join(skill.folder, 'references', 'demo.front.default.md'))).toBe(0)
		expect(printed()).toContain(
			'references/demo.front.default.md (file root)\n  reads directly: none\n  reaches: none\n  depended on by: none\n  a change would make stale:\n    scopes: root\n    cases: overview\n    may list more: the front matter counts as read by every scope that reads the named reference this file resolves: when the reference opts in, any key of it but `description`, the declarations of short keys, and the record keys (`merge`, `extends`, `notice`, `sources`, `request`, `aliases`, `declined`) is an input of its own, and a record key, or any key of one that did not opt in, stales them only through what the reference resolves to\n',
		)
		// The front matter is an input of its own where a scope reads it (skill-design/test R238), so the list names it.
		expect(printed()).toContain(
			'    by part of the file root:\n      reference demo.front: root\n      reference demo.front front matter: root\n',
		)
		expect(printed()).not.toContain('read by no scope')
		clear()
		expect(await run(join(skill.folder, 'references', 'demo.front.default.md'), '--format', 'json')).toBe(0)
		expect(JSON.parse(printed()).sections[0].stale.mayListMore).toEqual(['reference-front-matter'])
		expect(JSON.parse(printed()).sections[0].stale.parts.map((part: { input: string }) => part.input)).toContain(
			'reference demo.front front matter',
		)
		// A linked file that no reference resolves from still names the keys no scope reads.
		const titled = makeSkill(titledSkillFiles, 'titled-demo')
		clear()
		expect(await run(join(titled.folder, 'references', 'guide.md'))).toBe(0)
		expect(printed()).toContain('    read by no scope: description in the front matter\n')
	})

	it('E29: answers --case for a case of a skill that holds the file when the own skill has no evals, and names every case it could take', async () => {
		const files = { ...nestedSkillFiles }
		delete files[`${innerSkillPath}/evals/evals.yaml`]
		const outer = makeSkill(files, 'outer')
		const file = join(outer.folder, innerSkillPath, 'SKILL.md')
		expect(await run(file, '--case', 'explain-case')).toBe(0)
		expect(printed().split('\n')[0]).toMatch(/^case explain-case of the skill outer, scope root:/)
		clear()
		expect(await run(file, '--case', 'nope')).toBe(1)
		expect(errors()).toMatch(
			/error: unknown-case: no case nope in the skill inner or a skill that holds it; the evals of the skill inner cannot be read \(.+\); the skill outer, which holds it, has the cases explain-case, other-case/,
		)
		const { inner } = nestedSkills()
		clear()
		expect(await run(join(inner.folder, 'SKILL.md'), '--case', 'nope')).toBe(1)
		expect(errors()).toMatch(
			/error: unknown-case: no case nope in the skill inner or a skill that holds it; the cases are inner-case; the skill outer, which holds it, has the cases explain-case, other-case/,
		)
	})

	it('E29: answers for the own skill a case name a holding skill also has, and says so', async () => {
		const shared = makeSkill(
			{
				...nestedSkillFiles,
				[`${innerSkillPath}/evals/evals.yaml`]:
					'outcome:\n  - { id: explain-case, prompt: route it, criteria: [C1] }\nrubrics:\n  C1:\n    - contains: "route"\n',
			},
			'outer',
		)
		expect(await run(join(shared.folder, innerSkillPath, 'SKILL.md'), '--case', 'explain-case')).toBe(0)
		const lines = printed().split('\n')
		expect(lines[0]).toMatch(/^case explain-case of the skill inner, scope root:/)
		expect(lines[1]).toBe(
			'the skill outer, which holds this one, also has a case explain-case; this answers for the skill inner',
		)
		clear()
		expect(
			await run(join(shared.folder, innerSkillPath, 'SKILL.md'), '--case', 'explain-case', '--format', 'json'),
		).toBe(0)
		expect(JSON.parse(printed()).alsoIn).toEqual(['outer'])
	})
})

describe('instruction explain: entries stay out of the output (instruction-explain N10)', () => {
	it('E34: an entry no edge names, its id, and its edges appear in no read, reach, or stale output; the sections are as without them', async () => {
		const sections = `${head}# T\n\n## A\n<!-- section -->\n\nText.\n\n## B\n<!-- ail depends: #a -->\n\nNames the units.\n<!-- ail depends: #a, #b -->\n`
		const withEntries = `${sections}\n**UC1.1** Text.\n<!-- ail depends: other-file.md, #b -->\n\n- **UC1.2** item\n  <!-- ail depends: #a -->\n`
		expect(await run(write('plain/AGENTS.md', sections))).toBe(0)
		const plain = printed()
		clear()
		expect(await run(write('entries/AGENTS.md', withEntries))).toBe(0)
		const shown = printed()
		expect(shown).not.toContain('other-file.md')
		expect(shown).not.toContain('UC1')
		expect(shown.replaceAll('entries/AGENTS.md', 'plain/AGENTS.md')).toBe(plain)
	})

	it('E35: shows an edge to an entry as resolved, and takes an address among sections and entries as find does', async () => {
		const text = `${head}# T\n\n## A\n<!-- section -->\n\n**B1** Text.\n\n## **B1** B\n<!-- ail depends: #a/B1 -->\n\nNames the units.\n<!-- ail depends: #a -->\n`
		const file = write('AGENTS.md', text)
		expect(await run(file)).toBe(0)
		expect(printed()).toContain('#a/B1 -> AGENTS.md#a/B1')
		expect(printed()).toContain('reaches: AGENTS.md#a/B1')
		expect(printed()).toContain('AGENTS.md#B1: only a change to the entry it reads, not to the rest of this text')
		expect(printed()).not.toContain('unresolved')
		clear()
		expect(await run(file, '--section', 'B1')).toBe(1)
		expect(errors()).toMatch(/error: section-ambiguous: .*t\/B1, t\/a\/B1; use a longer id path/)
		clear()
		expect(await run(file, '--section', 'a/B1')).toBe(0)
		expect(printed()).toContain('AGENTS.md#a (A)')
	})

	it('E35: an entry in a subsection with no id shows the section with an id that holds it, and one in no such section is not found', async () => {
		const text = `${head}# T\n\n## A\n<!-- section -->\n\n### Plain\n\n**UC1** Text.\n\nNames the units.\n<!-- ail depends: #a -->\n`
		const file = write('n.md', text)
		expect(await run(file, '--section', 'a/plain/UC1')).toBe(0)
		expect(printed()).toContain('n.md#a (A)')
		clear()
		const root = write(
			'r.md',
			`${head}**UC2** Text.\n\n# T\n\n## B\n<!-- section -->\n\nNames the units.\n<!-- ail depends: #b -->\n`,
		)
		expect(await run(root, '--section', 'UC2')).toBe(1)
		expect(errors()).toMatch(/section-not-found: .*UC2.*no section holds/)
	})
})

describe('asset targets (instruction-explain#R3)', () => {
	const naming = `${head}# T\n\n## A\n<!-- ail depends: asset:ak795-t.md, asset:ak795-gone.md -->\n\nText.\n\nNames the units.\n<!-- ail depends: #a -->\n`

	it('E43: looks for an asset, for a file of a skill and for a file of none', async () => {
		write('skill/SKILL.md', '---\nname: s\ndescription: d\n---\n\nRead [a](references/a.md).\n')
		write('skill/assets/ak795-t.md', 'x\n')
		const inside = write('skill/references/a.md', naming)
		write('plain/.claude-plugin/plugin.json', '{"name":"ak795-plain"}')
		write('plain/assets/ak795-t.md', 'x\n')
		const outside = write('plain/references/r.md', naming)
		for (const file of [inside, outside]) {
			clear()
			expect(await run(file, '--section', 'a')).toBe(0)
			expect(printed()).not.toContain('not checked')
			expect(printed()).toMatch(/reaches:.*asset ak795-t\.md/)
			expect(printed()).toMatch(/asset:ak795-gone\.md.*unresolved/)
		}
	})

	it('E43: looks for the assets of each file a section leads to, from that file', async () => {
		write('plugins/a/skills/s/SKILL.md', '---\nname: s\ndescription: d\n---\n')
		write('plugins/a/skills/s/assets/ak795-t.md', 'x\n')
		write(
			'plugins/a/skills/s/references/r.md',
			`${head}# R\n\n## X\n<!-- ail depends: asset:ak795-t.md -->\n\nNames the units.\n<!-- ail depends: #x -->\n`,
		)
		const file = write(
			'AGENTS.md',
			`${head}# T\n\n## A\n<!-- ail depends: plugins/a/skills/s/references/r.md#x -->\n\nNames the units.\n<!-- ail depends: #a -->\n`,
		)
		expect(await run(file, '--section', 'a')).toBe(0)
		expect(printed()).toMatch(/reaches:.*asset ak795-t\.md/)
	})
})
