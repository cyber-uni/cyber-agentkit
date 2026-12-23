import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand } from './instruction.command.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-check-'))
})
afterEach(() => {
	rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')

const head = '<!-- ail 1.0 -->\n# T\n'
const write = (name: string, text: string) => {
	mkdirSync(root, { recursive: true })
	writeFileSync(join(root, name), text)
	return join(root, name)
}

async function run(...args: string[]): Promise<number> {
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
		createInstructionCommand(),
	)
	try {
		const code = await app.parse<number | undefined>(['node', 'cyber-agentkit', 'instruction', ...args])
		return typeof code === 'number' ? code : 0
	} catch (error) {
		return (error as { code?: number }).code ?? 1
	}
}

describe('instruction check', () => {
	it('E1: check fails on a duplicate id under one parent, naming it and its line, and passes the same id under different parents', async () => {
		const file = write('AGENTS.md', `${head}## A\n<!-- ail id: a -->\n## B\n<!-- ail id: a -->\n`)
		expect(await run('check', file)).toBe(1)
		expect(printed()).toContain(`${file}:6: error duplicate-id`)
		expect(printed()).toMatch(/failed \(1 failing, 0 warnings\)/)
		stdout.mockClear()
		const scoped = write(
			'SCOPED.md',
			`${head}## A\n<!-- ail id: a -->\n### X\n<!-- ail id: x -->\n## B\n<!-- ail id: b -->\n### X\n<!-- ail id: x -->\n`,
		)
		expect(await run('check', scoped)).toBe(0)
		expect(printed()).not.toMatch(/duplicate-id/)
		expect(printed()).toMatch(/passed \(0 failing, 0 warnings\)/)
	})

	it('E37: warns of ail comments in a file that does not opt in, and passes; with --strict it fails', async () => {
		const file = write('AGENTS.md', '<!-- ail1.0 -->\n# T\n## A\n<!-- ail depends: #gone -->\n')
		expect(await run('check', file)).toBe(0)
		expect(printed()).toContain(`${file}:1: warning missed-opt-in`)
		expect(printed()).toContain(`${file}: does not opt in to the instruction language`)
		stdout.mockClear()
		expect(await run('check', file, '--format', 'json')).toBe(0)
		expect(JSON.parse(printed())).toMatchObject({
			optedIn: false,
			status: 'not-opted-in',
			failing: [],
			warnings: [{ code: 'missed-opt-in', line: 1 }],
		})
		stdout.mockClear()
		expect(await run('check', '--strict', file)).toBe(1)
		expect(printed()).toContain(`${file}: failed (1 failing, 0 warnings)`)
	})

	it('E37: over several files, counts it apart from a file with no ail comment', async () => {
		const bad = write('BAD.md', '<!-- ail: 1.0 -->\n# T\n')
		const plain = write('PLAIN.md', '# T\n')
		expect(await run('check', bad, plain)).toBe(0)
		expect(printed()).toContain(`${bad}:1: warning missed-opt-in`)
		expect(printed()).toContain('passed (2 files: 2 not-opted-in)')
		stdout.mockClear()
		expect(await run('check', '--strict', bad, plain)).toBe(1)
		expect(printed()).toContain('failed (2 files: 1 failed, 1 not-opted-in)')
	})

	it('E2: check passes a file with warnings only, and prints them', async () => {
		const file = write('AGENTS.md', `${head}## A\n<!-- ail id: a, b -->\n`)
		expect(await run('check', file)).toBe(0)
		expect(printed()).toMatch(/warning extra-id/)
		expect(printed()).toMatch(/passed \(0 failing, 1 warnings\)/)
	})

	it('E30: with --strict, check fails on a warning and names it, and passes what holds none (R35)', async () => {
		const typo = write('AGENTS.md', `${head}## A\n<!-- ail id: a; depnds: #a -->\n`)
		expect(await run('check', typo)).toBe(0)
		stdout.mockClear()
		expect(await run('check', typo, '--strict')).toBe(1)
		expect(printed()).toMatch(/warning unknown-key: the annotation key `depnds`/)
		expect(printed()).toMatch(/failed \(1 failing, 0 warnings\)/)
		const region = '<!-- other:begin -->\n<!-- other:end -->\n'
		const noted = write('AGENTS.md', `${head}## A\n<!-- ail id: a -->\n\nText.\n\n${region}`)
		stdout.mockClear()
		expect(await run('check', noted, '--strict')).toBe(0)
		expect(printed()).toMatch(/info excluded-region/)
		expect(await run('check', write('plain.md', '# Plain\n'), '--strict')).toBe(0)
	})

	it('E3: check passes a file that does not opt in, and says so', async () => {
		const file = write('AGENTS.md', '# Plain\n')
		expect(await run('check', file)).toBe(0)
		expect(printed()).toMatch(/does not opt in/)
	})

	it('E4: check resolves an edge to another file relative to the checked file, and fails when it names nothing', async () => {
		write('other.md', `${head}## Y\n<!-- ail id: y -->\n`)
		const ok = write('AGENTS.md', `${head}## A\n<!-- ail id: a; depends: other.md#y -->\n`)
		expect(await run('check', ok)).toBe(0)
		const bad = write('BAD.md', `${head}## A\n<!-- ail id: a; depends: other.md#z, gone.md -->\n`)
		expect(await run('check', bad)).toBe(1)
		expect(printed()).toMatch(/other\.md#z/)
		expect(printed()).toMatch(/gone\.md/)
	})

	it('E17: check fails on an edge whose address matches sections under different parents, and lists each full id path', async () => {
		write(
			'other.md',
			`${head}## P\n<!-- ail id: p -->\n\n### Inner\n<!-- ail id: inner -->\n\n## Q\n<!-- ail id: q -->\n\n### Inner\n<!-- ail id: inner -->\n`,
		)
		const file = write('AGENTS.md', `${head}## A\n<!-- ail id: a; depends: other.md#inner -->\n`)
		expect(await run('check', file)).toBe(1)
		expect(printed()).toMatch(/unresolved-edge.*more than one section/)
		expect(printed()).toContain('p/inner')
		expect(printed()).toContain('q/inner')
	})

	it('E5: check tells a file that cannot be read apart from a problem of the file', async () => {
		expect(await run('check', join(root, 'missing.md'))).toBe(1)
		expect(errors()).toMatch(/file-unreadable/)
		expect(printed()).toBe('')
	})

	it('E6: check changes no file and answers the same each time', async () => {
		const file = write('AGENTS.md', `${head}## A\n<!-- ail id: a -->\n## B\n<!-- ail id: a -->\n`)
		const before = readFileSync(file, 'utf8')
		await run('check', file)
		expect(readFileSync(file, 'utf8')).toBe(before)
		const first = printed()
		stdout.mockClear()
		await run('check', file)
		expect(printed()).toBe(first)
	})
})

describe('instruction check report', () => {
	it('E10: a failing check gives its report as json on stdout, the shape of a passing one, and exits 1', async () => {
		const file = write('AGENTS.md', `${head}## A\n<!-- ail id: a -->\n## B\n<!-- ail id: a, c -->\n`)
		expect(await run('check', file, '--format', 'json')).toBe(1)
		const report = JSON.parse(printed())
		expect(report).toEqual({
			error: expect.any(String),
			code: 'check-failed',
			file,
			optedIn: true,
			status: 'failed',
			failing: [{ severity: 'error', code: 'duplicate-id', message: expect.any(String), line: 6, section: 2 }],
			warnings: [{ severity: 'warning', code: 'extra-id', message: expect.any(String), line: 6, section: 2 }],
		})
	})

	it('E35: a passing check gives its report as json, with where each problem is', async () => {
		const file = write('AGENTS.md', `${head}## A\n<!-- ail id: a, b -->\n`)
		expect(await run('check', file, '--format', 'json')).toBe(0)
		expect(JSON.parse(printed())).toEqual({
			file,
			optedIn: true,
			status: 'passed',
			failing: [],
			warnings: [{ severity: 'warning', code: 'extra-id', message: expect.any(String), line: 4, section: 1 }],
		})
	})

	it('E36: a mention that names nothing fails, and the report gives its own line', async () => {
		const file = write('AGENTS.md', `${head}## A\n<!-- ail id: a -->\n\nText.\n\nSee [#gone].\n`)
		expect(await run('check', file)).toBe(1)
		expect(printed()).toContain(`${file}:8: error unresolved-mention`)
	})

	it('E11: a SKILL.md that opts in through frontmatter is checked and its problems reported', async () => {
		const skill =
			'---\nname: s\ndescription: d\nmetadata:\n  ail: "1.0"\n---\n# S\n## A\n<!-- ail id: a -->\n## B\n<!-- ail id: a -->\n'
		const file = write('SKILL.md', skill)
		expect(await run('check', file)).toBe(1)
		expect(printed()).toMatch(/SKILL\.md:11: error duplicate-id/)
	})

	it('E12: an annotation key the reader does not know is a warning, a core key with no effect is another, and the check passes', async () => {
		const core = write('CORE.md', '<!-- ail 1.0; id: top -->\n# T\n')
		expect(await run('check', core)).toBe(0)
		expect(printed()).toMatch(/warning unplaced-key/)
		expect(printed()).not.toMatch(/not known/)
		stdout.mockClear()
		const file = write('AGENTS.md', `${head}## A\n<!-- ail id: a; owner: me -->\n`)
		expect(await run('check', file)).toBe(0)
		expect(printed()).toMatch(/warning unknown-key/)
	})
})

describe('instruction check over several paths', () => {
	const good = `${head}## A\n<!-- ail id: a -->\n`
	const broken = `${head}## A\n<!-- ail id: a; depends: #gone -->\n`
	const typo = `${head}## A\n<!-- ail id: a; depnds: #a -->\n`
	const nest = (name: string, text: string) => {
		mkdirSync(dirname(join(root, name)), { recursive: true })
		return write(name, text)
	}

	it('E31: takes files and folders, walks a folder as format does, and applies --strict to every file', async () => {
		const file = write('AGENTS.md', good)
		nest('docs/sub/a.md', typo)
		nest('docs/b.txt', broken)
		nest('docs/.hidden/c.md', broken)
		nest('docs/node_modules/d.md', broken)
		const docs = join(root, 'docs')
		expect(await run('check', file, docs)).toBe(0)
		expect(printed()).toContain(`${file}: passed\n`)
		expect(printed()).toContain(`${join(docs, 'sub', 'a.md')}: passed\n`)
		expect(printed()).toContain('passed (2 files: 2 passed)\n')
		stdout.mockClear()
		expect(await run('check', '--strict', file, docs)).toBe(1)
		expect(printed()).toMatch(/a\.md:4: warning unknown-key/)
		expect(printed()).toContain('failed (2 files: 1 failed, 1 passed)\n')
	})

	it('E32: a failing file fails the run, names its file and line, and leaves the files after it checked', async () => {
		const bad = write('BAD.md', broken)
		const plain = write('PLAIN.md', '# Plain\n')
		const last = write('LAST.md', broken)
		expect(await run('check', bad, plain, last)).toBe(1)
		expect(printed()).toContain(`${bad}:4: error unresolved-edge`)
		expect(printed()).toContain(`${plain}: not-opted-in\n`)
		expect(printed()).toContain(`${last}:4: error unresolved-edge`)
		expect(printed()).toContain('failed (3 files: 2 failed, 1 not-opted-in)\n')
	})

	it('E33: a path that is missing fails the run with its reason, and the others are still checked', async () => {
		const gone = join(root, 'gone.md')
		const file = write('AGENTS.md', good)
		expect(await run('check', gone, file)).toBe(1)
		expect(printed()).toContain(`${gone}: not-found: ${gone} does not exist\n`)
		expect(printed()).toContain(`${file}: passed\n`)
	})

	it.skipIf(process.getuid?.() === 0 || process.platform === 'win32')(
		'E33: a file that cannot be read fails the run with its reason, and the others are still checked',
		async () => {
			const locked = write('LOCKED.md', good)
			chmodSync(locked, 0o000)
			const file = write('AGENTS.md', good)
			expect(await run('check', locked, file)).toBe(1)
			expect(printed()).toMatch(/LOCKED\.md: unreadable: .*EACCES/)
			expect(printed()).toContain(`${file}: passed\n`)
		},
	)

	it('E34: gives one shape as json whether the run passes or fails, and a folder of one file gives the list', async () => {
		const file = nest('docs/a.md', typo)
		const problem = { file, severity: 'warning', code: 'unknown-key', message: expect.any(String), line: 4, section: 1 }
		expect(await run('check', join(root, 'docs'), '--format', 'json')).toBe(0)
		expect(JSON.parse(printed())).toEqual({
			status: 'passed',
			files: [{ file, status: 'passed', reason: null }],
			failing: [],
			warnings: [problem],
		})
		stdout.mockClear()
		expect(await run('check', join(root, 'docs'), '--strict', '--format', 'json')).toBe(1)
		expect(JSON.parse(printed())).toEqual({
			error: 'failed (1 files: 1 failed)',
			code: 'check-failed',
			status: 'failed',
			files: [{ file, status: 'failed', reason: null }],
			failing: [problem],
			warnings: [],
		})
	})

	it('a run given no path is a usage error, not a pass', async () => {
		expect(await run('check')).toBe(2)
	})
})

describe('instruction find', () => {
	const agents = `${head}## Commit Discipline\n<!-- ail id: commits -->\n\nCommit each unit.\n\n## Other\n\nx\n`

	it("E13: find prints the file's own text, with its line ends and a BOM kept out of the section", async () => {
		const file = write('AGENTS.md', `\uFEFF${agents.replace(/\n/g, '\r\n')}`)
		expect(await run('find', file, 'commits')).toBe(0)
		expect(printed()).toBe(
			'id path: commits\n\n## Commit Discipline\r\n<!-- ail id: commits -->\r\n\r\nCommit each unit.\r\n\r\n',
		)
	})

	it('E7: find prints the section text of the id, after its heading is reworded', async () => {
		const file = write('AGENTS.md', agents.replace('Commit Discipline', 'How we commit'))
		expect(await run('find', file, 'commits')).toBe(0)
		expect(printed()).toBe('id path: commits\n\n## How we commit\n<!-- ail id: commits -->\n\nCommit each unit.\n\n')
	})

	it('E8: find returns the first section of a duplicated id', async () => {
		const file = write('AGENTS.md', `${agents}## Third\n<!-- ail id: commits -->\n\nlater\n`)
		expect(await run('find', file, 'commits')).toBe(0)
		expect(printed()).not.toContain('later')
	})

	it('E9: find tells a file that does not opt in apart from an id nobody declares', async () => {
		const plain = write('PLAIN.md', '# Plain\n')
		expect(await run('find', plain, 'a')).toBe(1)
		expect(errors()).toMatch(/not-opted-in/)
		stderr.mockClear()
		const file = write('AGENTS.md', agents)
		expect(await run('find', file, 'nope')).toBe(1)
		expect(errors()).toMatch(/section-not-found/)
		expect(printed()).toBe('')
	})

	it('E23: find tells a file that cannot be read apart from the other three outcomes (R8, UC2.7)', async () => {
		expect(await run('find', join(root, 'missing.md'), 'a')).toBe(1)
		expect(errors()).toMatch(/file-unreadable/)
		expect(errors()).not.toMatch(/not-opted-in|section-not-found|section-ambiguous/)
		expect(printed()).toBe('')
	})

	it('E16: find takes an id path, and an address under two parents fails listing each full id path', async () => {
		const scoped = `${head}## A\n<!-- ail id: a -->\n\n### References\n<!-- ail id: references -->\n\nOne.\n\n## B\n<!-- ail id: b -->\n\n### References\n<!-- ail id: references -->\n\nTwo.\n`
		const file = write('AGENTS.md', scoped)
		expect(await run('find', file, 'b/references')).toBe(0)
		expect(printed()).toContain('Two.')
		expect(printed()).not.toContain('One.')
		stdout.mockClear()
		expect(await run('find', file, 'references')).toBe(1)
		expect(errors()).toMatch(/section-ambiguous/)
		expect(errors()).toContain('a/references, b/references')
		expect(printed()).toBe('')
	})

	it('E18: check passes the same bare id under two namespaces and fails one in a SKILL.md, and find takes the short address', async () => {
		const two = `${head}## A\n<!-- ail id: one:delegation -->\n\nFirst.\n\n## B\n<!-- ail id: two:delegation -->\n\nSecond.\n\n## C\n<!-- ail id: rules -->\n\nThird.\n`
		const file = write('AGENTS.md', two)
		expect(await run('check', file)).toBe(0)
		const skill = write(
			'SKILL.md',
			'---\nname: s\ndescription: d\nmetadata:\n  ail: "1.0"\n---\n# S\n\n## A\n<!-- ail id: one:a -->\n',
		)
		expect(await run('check', skill)).toBe(1)
		expect(errors() + printed()).toMatch(/invalid-id/)
		stdout.mockClear()
		stderr.mockClear()
		expect(await run('find', file, 'rules')).toBe(0)
		expect(printed()).toContain('Third.')
		stdout.mockClear()
		expect(await run('find', file, 'two:delegation')).toBe(0)
		expect(printed()).toContain('Second.')
		stdout.mockClear()
		expect(await run('find', file, 'delegation')).toBe(1)
		expect(errors()).toContain('one:delegation, two:delegation')
		expect(errors()).toContain('or add the namespace')
		expect(printed()).toBe('')
	})

	it("E25: find prints the owner's own section when the address equals its full id path, though namespaced sections share the bare id", async () => {
		const file = write(
			'AGENTS.md',
			`${head}## A\n<!-- ail id: one:delegation -->\n\nFirst.\n\n## B\n<!-- ail id: two:delegation -->\n\nSecond.\n\n## Own\n<!-- ail id: delegation -->\n\nOwner's.\n`,
		)
		expect(await run('find', file, 'delegation')).toBe(0)
		expect(printed()).toContain("Owner's.")
		expect(printed()).not.toContain('First.')
		expect(printed()).not.toContain('Second.')
		expect(errors()).toBe('')
	})

	it('E26: the find help states the exact-match rule and that a top-level id beside a nested one stays ambiguous', async () => {
		await run('find', '--help')
		const help = (printed() + errors()).replace(/\s+/g, ' ')
		expect(help).toContain(
			"the address does not equal one section's full id path with every other match differing from it by namespace alone",
		)
		expect(help).toContain('a top-level `b` beside `a/b` and the address `b`')
	})

	it("E20: find prints the full id path and the namespace of a section found by its short address, and no namespace for the owner's own", async () => {
		const file = write(
			'AGENTS.md',
			`${head}## Delegation\n<!-- ail id: buddy:delegation -->\n\n### Rules\n<!-- ail id: rules -->\n\nPlugin.\n\n## Own\n<!-- ail id: own -->\n\nOwner's.\n`,
		)
		expect(await run('find', file, 'delegation')).toBe(0)
		expect(printed().startsWith('id path: buddy:delegation\n\n## Delegation')).toBe(true)
		stdout.mockClear()
		expect(await run('find', file, 'delegation/rules', '--format', 'json')).toBe(0)
		const plugin = JSON.parse(printed().slice(printed().indexOf('{')))
		const data = plugin.data ?? plugin
		expect(data).toMatchObject({ idPath: 'buddy:delegation/rules', sectionId: 'rules', namespace: null })
		stdout.mockClear()
		expect(await run('find', file, 'delegation', '--format', 'json')).toBe(0)
		const named = JSON.parse(printed().slice(printed().indexOf('{')))
		expect((named.data ?? named).namespace).toBe('buddy')
		expect((named.data ?? named).idPath).toBe('buddy:delegation')
		stdout.mockClear()
		expect(await run('find', file, 'own')).toBe(0)
		expect(printed().startsWith('id path: own\n\n## Own')).toBe(true)
		expect(printed()).not.toContain('namespace')
	})

	it('E21: find prints an entry like a section: its address, its own lines, and its range in JSON (R22, UC2.5)', async () => {
		const file = write('AGENTS.md', `${head}## A\n<!-- ail id: a -->\n\nFirst.\n<!-- ail id: UC7.1 -->\n\nSecond.\n`)
		expect(await run('find', file, 'a/UC7.1')).toBe(0)
		expect(printed()).toBe('id path: a/UC7.1\n\nFirst.\n<!-- ail id: UC7.1 -->\n')
		stdout.mockClear()
		expect(await run('find', file, 'UC7.1', '--format', 'json')).toBe(0)
		const parsed = JSON.parse(printed().slice(printed().indexOf('{')))
		expect(parsed.data ?? parsed).toMatchObject({
			kind: 'entry',
			idPath: 'a/UC7.1',
			range: { startLine: 6, endLine: 7 },
			text: 'First.\n<!-- ail id: UC7.1 -->\n',
		})
	})

	it('E22: an address ambiguous for an edge is ambiguous for find, listing each full address (R22, UC2.6)', async () => {
		const file = write(
			'AGENTS.md',
			`${head}## X\n<!-- ail id: x -->\n\n## A\n<!-- ail id: a -->\n\nText.\n<!-- ail id: x -->\n`,
		)
		expect(await run('find', file, 'x')).toBe(1)
		expect(errors()).toMatch(/section-ambiguous/)
		expect(errors()).toContain('x, a/x')
		expect(printed()).toBe('')
	})

	it('E24: find prints a section or an entry of a file whose check fails, and the first of two entries with one id (R28, UC2.8)', async () => {
		const file = write(
			'AGENTS.md',
			`${head}## A\n<!-- ail id: a; depends: #gone -->\n\nFirst.\n<!-- ail id: x -->\n\nLater.\n<!-- ail id: x -->\n`,
		)
		expect(await run('check', file)).toBe(1)
		stdout.mockClear()
		stderr.mockClear()
		expect(await run('find', file, 'a')).toBe(0)
		expect(printed()).toContain('## A')
		stdout.mockClear()
		expect(await run('find', file, 'x')).toBe(0)
		expect(printed()).toBe('id path: a/x\n\nFirst.\n<!-- ail id: x -->\n')
		expect(errors()).toBe('')
	})

	it('E19: check reports a managed region at the end of an always-loaded file as an info that fails nothing, in text and in JSON', async () => {
		const file = write(
			'AGENTS.md',
			`${head}## A\n<!-- ail id: a -->\n\nText.\n\n<!-- x:begin -->\nGenerated.\n<!-- x:end -->\n`,
		)
		expect(await run('check', file)).toBe(0)
		expect(printed()).toMatch(/info excluded-region/)
		stdout.mockClear()
		expect(await run('check', file, '--format', 'json')).toBe(0)
		const parsed = JSON.parse(printed().slice(printed().indexOf('{')))
		const data = parsed.data ?? parsed
		expect(data.warnings).toMatchObject([{ severity: 'info', code: 'excluded-region' }])
		expect(data.failing).toEqual([])
	})
})
