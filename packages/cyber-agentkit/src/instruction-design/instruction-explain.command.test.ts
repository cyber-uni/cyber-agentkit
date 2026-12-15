import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { instructionModelSchema } from '../instruction-language/instruction-model-schema.js'
import { referenceLayers } from '../references/reference-layers.js'
import { inputHashes, runInputOptions } from '../skill-design/input-hashes.js'
import { makeSkill, scopedSkill } from '../skill-design/skill-design.fixtures.js'
import { readSkill, type SkillFiles } from '../skill-design/skill-files.js'
import { createInstructionCommand } from './instruction.command.js'
import { explainSkill } from './instruction-explain.fixtures.js'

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

const head = '<!-- instruction-lang: 1.0 -->\n'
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
<!-- id: commits; depends: #style, docs/guide.md#tone -->

Commit often.

## Style
<!-- id: style -->

Write plainly.

## Alone
<!-- id: alone -->

Nothing here.
`
const guide = `${head}# Guide\n\n## Tone\n<!-- id: tone -->\n\nPlain.\n`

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
SKILL.md (file root)
  reads directly:
    line 7: #commands -> SKILL.md#commands
  reaches: SKILL.md#commands, SKILL.md#style, reference demo.guide#tone, references/notes.md
  depended on by: none
  a change would make stale:
    scopes: root, route, trigger
    cases: fire-route, overview, route-one, skip-other
    by part of the file root:
      SKILL.md front matter: root, route
      SKILL.md root text: root
      SKILL.md router row for references/route.md: route
      SKILL.md shared text: route
      description: trigger
SKILL.md#commands (Commands)
  reads directly: none
  reaches: none
  depended on by: SKILL.md
  a change would make stale:
    sections: SKILL.md
    scopes: root, route
    cases: overview, route-one
SKILL.md#commands/route (Route)
  reads directly:
    line 24: #style -> SKILL.md#style
    line 24: ref:demo.guide#tone -> reference demo.guide#tone
  reaches: SKILL.md#style, reference demo.guide#tone, references/notes.md
  depended on by: SKILL.md
  a change would make stale:
    sections: SKILL.md
    scopes: root, route
    cases: overview, route-one
SKILL.md#style (Style)
  reads directly:
    line 29: references/notes.md -> references/notes.md
    line 29: references/gone.md: unresolved, the edge \`references/gone.md\` does not resolve: it names a file that is not there
  reaches: references/notes.md
  depended on by: SKILL.md#commands/route, references/route.md#steps
  a change would make stale:
    sections: SKILL.md, SKILL.md#commands/route, references/route.md#steps
    scopes: root, route
    cases: overview, route-one
SKILL.md#unused (Unused)
  no edge, and nothing depends on it
  a change would make stale: nothing
`

const pinnedSection = `SKILL.md: in the skill explain-demo
SKILL.md#commands/route (Route)
  reads directly:
    line 24: #style -> SKILL.md#style
    line 24: ref:demo.guide#tone -> reference demo.guide#tone
  reaches: SKILL.md#style, reference demo.guide#tone, references/notes.md
  depended on by: SKILL.md
  a change would make stale:
    sections: SKILL.md
    scopes: root, route
    cases: overview, route-one
`

const pinnedCase = `case route-one of the skill explain-demo, scope route: 10 inputs (marked [whole] when read whole, [root only] when read outside its sections with an id)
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
  SKILL.md line 29: the edge \`references/gone.md\` names a file that is not there
the case's own definition, which skill test hashes with the case:
  its entry in evals/route/evals.yaml
  the rubrics it tests, in evals/evals.yaml: C1
`

const pinnedOverview = `case overview of the skill explain-demo, scope root: 8 inputs (marked [whole] when read whole, [root only] when read outside its sections with an id)
  SKILL.md front matter
  SKILL.md root text
  SKILL.md#commands
  SKILL.md#style
  evals/evals.yaml settings
  reference demo.guide#tone
  references/gone.md (unresolved edge)
  references/notes.md [whole]
edges that did not resolve:
  SKILL.md line 29: the edge \`references/gone.md\` names a file that is not there
the case's own definition, which skill test hashes with the case:
  its entry in evals/evals.yaml
  the rubrics it tests, in evals/evals.yaml: C1
  its files folder evals/files/overview
`

describe('instruction explain: sections', () => {
	it('E1: shows for each section what it reads directly, what it reaches, what depends on it, and what a change would make stale', async () => {
		const skill = explainSkill()
		expect(await run(join(skill.folder, 'SKILL.md'))).toBe(0)
		const out = printed()
		expect(out).toContain('SKILL.md#commands/route (Route)\n  reads directly:\n    line 24: #style -> SKILL.md#style')
		expect(out).toContain('  reaches: SKILL.md#style, reference demo.guide#tone, references/notes.md')
		expect(out).toContain('  depended on by: SKILL.md#commands/route, references/route.md#steps')
		expect(out).toContain('    sections: SKILL.md, SKILL.md#commands/route, references/route.md#steps')
		expect(out).toContain('    scopes: root, route\n    cases: overview, route-one')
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
			`${head}# A\n\n## P\n<!-- id: p -->\n\n### Inner\n<!-- id: inner -->\n\n## Q\n<!-- id: q -->\n\n### Inner\n<!-- id: inner -->\n\n## Uses\n<!-- id: uses; depends: #inner, gone.md -->\n`,
		)
		expect(await run(join(root, 'AGENTS.md'), '--section', 'uses')).toBe(0)
		expect(printed()).toContain(
			'    line 17: #inner: unresolved, the edge `#inner` does not resolve: it names more than one section: `p/inner`, `q/inner`',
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
		expect(errors()).toMatch(/error: section-not-found: no section of .*AGENTS\.md matches the address nope/)
		clear()
		const twice = write(
			'TWICE.md',
			`${head}# T\n\n## P\n<!-- id: p -->\n\n### Inner\n<!-- id: inner -->\n\n## Q\n<!-- id: q -->\n\n### Inner\n<!-- id: inner -->\n`,
		)
		expect(await run(twice, '--section', 'inner')).toBe(1)
		expect(errors()).toMatch(/error: section-ambiguous: .*p\/inner, q\/inner; use a longer id path/)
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
			'references/route.md (file root)\n  reads directly: none\n  reaches: none\n  depended on by: none\n  a change would make stale:\n    scopes: route\n',
		)
		expect(printed()).not.toContain('references/route.md (file root)\n  no edge')
		clear()
	})

	it('E17: says so for a section with no edge that nothing depends on', async () => {
		write('docs/guide.md', guide)
		expect(await run(write('AGENTS.md', agents), '--section', 'alone')).toBe(0)
		expect(printed()).toContain(
			'AGENTS.md#alone (Alone)\n  no edge, and nothing depends on it\n  a change would make stale: nothing\n',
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
			'edges that did not resolve:\n  SKILL.md line 29: the edge `references/gone.md` names a file that is not there\n',
		)
		expect(hashes?.unresolvedEdges).toEqual([
			'SKILL.md line 29: the edge `references/gone.md` names a file that is not there',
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
			'error: unknown-case: no case nope in the skill explain-demo; the cases are fire-route, overview, route-one, skip-other\n',
		)
		expect(printed()).toBe('')
	})

	it('E11: with --section, prints the closure of the case and whether the section is in it', async () => {
		const skill = explainSkill()
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'route-one', '--section', 'route')).toBe(0)
		expect(printed()).toBe(`${pinnedCase}section SKILL.md#commands/route: in the closure\n`)
		clear()
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'route-one', '--section', 'unused')).toBe(0)
		expect(printed()).toBe(`${pinnedCase}section SKILL.md#unused: not in the closure\n`)
		clear()
		expect(await run(join(skill.folder, 'references', 'route.md'), '--case', 'overview', '--section', 'steps')).toBe(0)
		expect(printed()).toMatch(/\nsection references\/route\.md#steps: not in the closure\n$/)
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
		// The file, not the skill, decides: an opted-in file of a skill that does not opt in answers --section.
		const mixed = scopedSkill({
			'references/write.md': `${head}# Write\n\n## Steps\n<!-- id: steps -->\n\nWrite it.\n\n## Unreached\n<!-- id: unreached -->\n\nText.\n`,
		})
		clear()
		expect(
			await run(join(mixed.folder, 'references', 'write.md'), '--case', 'write-two', '--section', 'unreached'),
		).toBe(0)
		expect(printed()).toMatch(/\nsection references\/write\.md#unreached: in the closure\n$/)
		expect(printed()).toContain('  references/write.md [whole]\n')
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
				{ target: '#style', line: 24, status: 'resolved', leadsTo: 'SKILL.md#style' },
				{ target: 'ref:demo.guide#tone', line: 24, status: 'resolved', leadsTo: 'reference demo.guide#tone' },
			],
			reaches: ['SKILL.md#style', 'reference demo.guide#tone', 'references/notes.md'],
			dependedOnBy: ['SKILL.md'],
			stale: { sections: ['SKILL.md'], scopes: ['root', 'route'], cases: ['overview', 'route-one'] },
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

	it('E15: shows no criteria of a section', async () => {
		const skill = explainSkill()
		await run(join(skill.folder, 'SKILL.md'))
		expect(printed()).not.toMatch(/C1|Done when|reaches one command/)
		clear()
		await run(join(skill.folder, 'SKILL.md'), '--format', 'json')
		const out = JSON.parse(printed())
		for (const item of out.sections) expect(Object.keys(item)).not.toContain('criteria')
	})

	it('E16: tells each outcome apart, and gives the same answer each time', async () => {
		const skill = explainSkill()
		write('docs/guide.md', guide)
		const file = write('AGENTS.md', agents)
		const twice = write(
			'TWICE.md',
			`${head}# T\n\n## P\n<!-- id: p -->\n### I\n<!-- id: i -->\n## Q\n<!-- id: q -->\n### I\n<!-- id: i -->\n`,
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
		expect(rootEntry).toContain('SKILL.md (file root)\n  reads directly:\n    line 7: #commands -> SKILL.md#commands')
		expect(rootEntry).toContain(
			'    scopes: root, route, trigger\n    cases: fire-route, overview, route-one, skip-other\n',
		)
		expect(rootEntry.endsWith('\n      description: trigger')).toBe(true)
		expect(rootEntry).toContain('      SKILL.md root text: root\n')
		clear()
		expect(await run(join(skill.folder, 'SKILL.md'), '--format', 'json')).toBe(0)
		const hashes = await hashed(skill.folder)
		const root = JSON.parse(printed()).sections[0]
		expect(root.name).toBe('SKILL.md')
		// Each part is an input name the hashing gives, and each scope listed for it hashes that input.
		for (const part of root.stale.parts)
			for (const scope of part.scopes) expect(Object.keys(hashes?.inputs?.[scope] ?? {})).toContain(part.input)
		expect(root.stale.parts).toContainEqual({ input: 'description', scopes: ['trigger'] })
		expect(root.stale.scopes).toEqual(['root', 'route', 'trigger'])
	})

	it('E19: counts the opted-in files of a skill outside its evals, and for a file of no skill that file alone', async () => {
		const skill = explainSkill()
		expect(await run(join(skill.folder, 'SKILL.md'), '--section', 'style')).toBe(0)
		expect(printed()).toContain('  depended on by: SKILL.md#commands/route, references/route.md#steps')
		clear()
		write('docs/guide.md', guide)
		write('docs/other.md', `${head}# Other\n\n## Uses\n<!-- id: uses; depends: ../AGENTS.md#style -->\n`)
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
		const skill = explainSkill({ 'node_modules/pkg/README.md': `${head}# Pkg\n\n## A\n<!-- id: a -->\n` })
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
			'references/demo.guide.default.md#tone (Tone)\n  reads directly: none\n  reaches: none\n  depended on by: SKILL.md#commands/route\n  a change would make stale:\n    sections: SKILL.md, SKILL.md#commands/route\n    scopes: root, route\n    cases: overview, route-one\n',
		)
		clear()
		expect(await run(guide, '--case', 'route-one', '--section', 'tone')).toBe(0)
		expect(printed()).toMatch(/\nsection references\/demo\.guide\.default\.md#tone: in the closure\n$/)
		clear()
		expect(await run(guide, '--case', 'route-one', '--section', 'other')).toBe(0)
		expect(printed()).toMatch(/: not in the closure\n$/)
	})

	it('E22: for a reference read by its ## headings, counts each scope that reads any part, and says it may list more', async () => {
		const skill = makeSkill(
			{
				'SKILL.md':
					'---\nname: legacy-ref\ndescription: Load a reference. Not for anything else.\nmetadata:\n  references: demo.guide\n---\n\n# Legacy\n\nFollow the `demo.guide` reference.\n',
				'references/demo.guide.default.md': `${head}# Demo guide\n\n## Tone\n<!-- id: tone -->\n\nPlain tone.\n`,
				'evals/evals.yaml': 'outcome:\n  - { id: overview, prompt: what can you do }\n',
			},
			'legacy-ref',
		)
		const guide = join(skill.folder, 'references', 'demo.guide.default.md')
		expect(await run(guide, '--section', 'tone')).toBe(0)
		expect(printed()).toContain(
			'    scopes: root\n      root: may list more: the scope reads the reference this file answers by its ## headings, which do not map to ids\n    cases: overview\n',
		)
		clear()
		expect(await run(guide, '--case', 'overview', '--section', 'tone')).toBe(0)
		expect(printed()).toMatch(
			/\nsection references\/demo\.guide\.default\.md#tone: in the closure; may list more: the scope reads the reference this file answers by its ## headings, which do not map to ids\n$/,
		)
		clear()
		expect(await run(guide, '--section', 'tone', '--format', 'json')).toBe(0)
		expect(JSON.parse(printed()).sections[0].stale.byHeading).toEqual(['root'])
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
			'references/route.md': `${head}# Route\n\nSee [the guide](guide.md).\n\n## Steps\n<!-- id: steps; depends: ../SKILL.md#style -->\n\nPick the command.\n`,
			'references/guide.md': `${head}# Guide\n\nRoot text.\n\n## Deep\n<!-- id: deep -->\n\nDeep text.\n`,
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
			stubs: [],
		})
		clear()
		expect(await run(join(skill.folder, 'SKILL.md'), '--case', 'fire-route')).toBe(0)
		expect(printed()).toMatch(
			/the case's own definition, which skill test hashes with the case:\n {2}its entry in evals\/evals\.yaml\n {2}the rubrics it tests, in evals\/evals\.yaml: none\n$/,
		)
	})
})
