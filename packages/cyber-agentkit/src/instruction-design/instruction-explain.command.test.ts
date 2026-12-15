import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { instructionModelSchema } from '../instruction-language/instruction-model-schema.js'
import { referenceLayers } from '../references/reference-layers.js'
import { inputHashes, runFolder, runResolver } from '../skill-design/input-hashes.js'
import { scopedSkill } from '../skill-design/skill-design.fixtures.js'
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
	return inputHashes(readSkill(folder) as SkillFiles, [], {
		resolve: runResolver(layers, folder),
		folderOf: runFolder(layers, folder),
		otherSkills: [],
	})
}

const pinnedSections = `SKILL.md: in the skill explain-demo
SKILL.md (file root)
  reads directly:
    line 7: #commands -> SKILL.md#commands
  reaches: SKILL.md#commands, SKILL.md#style, reference demo.guide#tone, references/notes.md
  depended on by: none
  a change would make stale:
    scopes: root, route
    cases: overview, route-one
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

const pinnedCase = `case route-one of the skill explain-demo, scope route: 10 inputs
  SKILL.md front matter
  SKILL.md router row for references/route.md
  SKILL.md shared text
  SKILL.md#commands
  SKILL.md#style
  evals/evals.yaml settings
  reference demo.guide#tone
  references/gone.md (unresolved edge)
  references/notes.md
  references/route.md
edges that did not resolve:
  SKILL.md line 29: the edge \`references/gone.md\` names a file that is not there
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

	it('E12: for a skill that does not opt in, prints the inputs skill test hashes for such a skill', async () => {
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
				.map((line) => line.trim()),
		)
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
	it('E18: prints the edges of no section under the file root, counting the scopes that read it and not the trigger scope', async () => {
		const skill = explainSkill()
		expect(await run(join(skill.folder, 'SKILL.md'))).toBe(0)
		const rootEntry = printed().split('\nSKILL.md#')[0] as string
		expect(rootEntry).toContain('SKILL.md (file root)\n  reads directly:\n    line 7: #commands -> SKILL.md#commands')
		expect(rootEntry).toContain('    scopes: root, route\n')
		expect(rootEntry).not.toContain('trigger')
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
