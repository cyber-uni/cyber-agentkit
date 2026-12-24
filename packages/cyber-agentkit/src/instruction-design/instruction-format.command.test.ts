import { execFileSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { designExamples } from '../instruction-language/design-examples.fixture.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { createInstructionCommand, type InstructionCommandOptions } from './instruction.command.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-format-'))
})
afterEach(() => {
	vi.unstubAllEnvs()
	rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')

const canonical = '<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail depends: #a -->\nBody.\n'
const loose = '<!-- ail 1.0 -->\n# T\n\n## A\n<!--ail depends: #a-->\n<!-- ail id: a -->\nBody.\n'
const write = (name: string, text: string) => {
	const path = join(root, name)
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, text)
	return path
}
const read = (path: string) => readFileSync(path, 'utf8')

async function run(args: string[], options: InstructionCommandOptions = {}, format = 'text'): Promise<number> {
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: format as 'text' }).command(
		createInstructionCommand(options),
	)
	try {
		const code = await app.parse<number | undefined>(['node', 'cyber-agentkit', 'instruction', ...args])
		return typeof code === 'number' ? code : 0
	} catch (error) {
		return (error as { code?: number }).code ?? 1
	}
}

describe('instruction format', () => {
	it('E1: rewrites an opted-in file in place in canonical form, and leaves a canonical one byte for byte', async () => {
		const file = write('AGENTS.md', loose)
		const done = write('docs/DONE.md', canonical)
		expect(await run(['format', file, done])).toBe(0)
		expect(read(file)).toBe(canonical)
		expect(read(done)).toBe(canonical)
		expect(printed()).toContain(`${file}: formatted\n${done}: canonical\n`)
	})

	it('E11: with --check, names the first line format would change, the end of the file included', async () => {
		const file = write('AGENTS.md', canonical.replace('<!-- ail depends: #a -->', '<!--ail depends: #a-->'))
		const unended = write('END.md', canonical.slice(0, -1))
		expect(await run(['format', '--check', file, unended], {}, 'json')).toBe(1)
		const { files } = JSON.parse(printed())
		expect(files).toEqual([
			{ file, status: 'not-canonical', reason: 'line 7 is not in canonical form' },
			{ file: unended, status: 'not-canonical', reason: 'line 9 is not in canonical form' },
		])
	})

	it('E2: skips a file that does not opt in, or declares only the untagged form, and leaves it unchanged', async () => {
		const plain = write('plain.md', '# Plain\n<!--ail id: a-->\n\n\n')
		const untagged = write('old.md', '<!-- instruction-lang: 1.0 -->\n# T\n## A\n<!--  id: a -->\n')
		expect(await run(['format', plain, untagged])).toBe(0)
		expect(read(plain)).toBe('# Plain\n<!--ail id: a-->\n\n\n')
		expect(read(untagged)).toBe('<!-- instruction-lang: 1.0 -->\n# T\n## A\n<!--  id: a -->\n')
		expect(printed()).toContain(`${plain}: skipped\n${untagged}: skipped\n`)
	})

	it('E3: walks a folder for .md files in name order, skipping hidden folders and node_modules', async () => {
		write('tree/b.md', loose)
		write('tree/a/x.md', loose)
		write('tree/notes.txt', loose)
		write('tree/.hidden/h.md', loose)
		write('tree/node_modules/pkg/n.md', loose)
		write('tree/.dot.md', loose)
		symlinkSync(join(root, 'tree/b.md'), join(root, 'tree/link.md'))
		const folder = join(root, 'tree')
		expect(await run(['format', folder])).toBe(0)
		expect(read(join(folder, 'b.md'))).toBe(canonical)
		expect(read(join(folder, 'a/x.md'))).toBe(canonical)
		for (const untouched of ['notes.txt', '.hidden/h.md', 'node_modules/pkg/n.md'])
			expect(read(join(folder, untouched))).toBe(loose)
		expect(printed()).toBe(
			`${join(folder, '.dot.md')}: formatted\n${join(folder, 'a/x.md')}: formatted\n${join(folder, 'b.md')}: formatted\npassed (3 files: 3 formatted)\n`,
		)
	})

	describe('E3 with git (R34)', () => {
		const git = (...args: string[]) => execFileSync('git', ['-C', root, ...args], { stdio: 'ignore' })
		const setup = () => {
			// the machine's own git settings must not reach these tests
			vi.stubEnv('GIT_CONFIG_GLOBAL', '/dev/null')
			vi.stubEnv('GIT_CONFIG_SYSTEM', '/dev/null')
			git('init', '-q')
			write('.gitignore', 'dist/\ntracked-ignored.md\n')
			write('src/a.md', loose)
			write('dist/b.md', loose)
			write('tracked-ignored.md', loose)
			git('add', '-f', 'tracked-ignored.md')
		}

		it('E3: skips an ignored file and reads a tracked one that matches an ignore pattern', async () => {
			setup()
			expect(await run(['format', root])).toBe(0)
			expect(read(join(root, 'src/a.md'))).toBe(canonical)
			expect(read(join(root, 'tracked-ignored.md'))).toBe(canonical)
			expect(read(join(root, 'dist/b.md'))).toBe(loose)
		})

		it('E3: reads an ignored file named directly', async () => {
			setup()
			expect(await run(['format', join(root, 'dist/b.md')])).toBe(0)
			expect(read(join(root, 'dist/b.md'))).toBe(canonical)
		})

		it('E3: skips the files in an ignored folder named directly', async () => {
			setup()
			expect(await run(['format', join(root, 'dist')])).toBe(0)
			expect(read(join(root, 'dist/b.md'))).toBe(loose)
		})

		it('E3: lists a nested repository as git lists it, a folder of its own, so its files are not walked', async () => {
			setup()
			execFileSync('git', ['-C', join(root, 'src'), 'init', '-q', 'nested'], { stdio: 'ignore' })
			const nested = write('src/nested/n.md', loose)
			expect(await run(['format', root])).toBe(0)
			expect(read(join(root, 'src/a.md'))).toBe(canonical)
			expect(read(nested)).toBe(loose)
			// named directly, its file is read
			expect(await run(['format', nested])).toBe(0)
			expect(read(nested)).toBe(canonical)
		})

		it('E3: in a repository, hidden folders and node_modules are skipped as outside one', async () => {
			setup()
			write('.hidden/h.md', loose)
			write('node_modules/pkg/n.md', loose)
			expect(await run(['format', root])).toBe(0)
			expect(read(join(root, '.hidden/h.md'))).toBe(loose)
			expect(read(join(root, 'node_modules/pkg/n.md'))).toBe(loose)
		})

		it.skipIf(process.getuid?.() === 0)('E3: does not enter an ignored folder it cannot read', async () => {
			setup()
			write('pgdata/p.md', loose)
			chmodSync(join(root, 'pgdata'), 0o000)
			try {
				write('.gitignore', 'dist/\ntracked-ignored.md\npgdata/\n')
				expect(await run(['format', '--check', root])).toBe(1)
				expect(printed()).not.toMatch(/pgdata/)
				expect(read(join(root, 'src/a.md'))).toBe(loose)
			} finally {
				chmodSync(join(root, 'pgdata'), 0o755)
			}
		})

		it('E3: keeps every file when git is not available', async () => {
			setup()
			vi.stubEnv('PATH', '')
			expect(await run(['format', root])).toBe(0)
			expect(read(join(root, 'dist/b.md'))).toBe(canonical)
		})

		it('E3: keeps every file outside a git repository', async () => {
			vi.stubEnv('GIT_CONFIG_GLOBAL', '/dev/null')
			vi.stubEnv('GIT_CONFIG_SYSTEM', '/dev/null')
			vi.stubEnv('GIT_CEILING_DIRECTORIES', dirname(root))
			write('.gitignore', 'dist/\n')
			write('dist/b.md', loose)
			expect(await run(['format', root])).toBe(0)
			expect(read(join(root, 'dist/b.md'))).toBe(canonical)
		})
	})

	it('E4: --check writes nothing, lists each non-canonical file, and fails; it passes when every file is canonical', async () => {
		const one = write('one.md', loose)
		const two = write('two.md', loose)
		const done = write('done.md', canonical)
		expect(await run(['format', '--check', one, done, two])).toBe(1)
		expect(read(one)).toBe(loose)
		expect(read(two)).toBe(loose)
		expect(printed()).toContain(
			`${one}: not-canonical: line 2 is not in canonical form\n${done}: canonical\n${two}: not-canonical: line 2 is not in canonical form\n`,
		)
		expect(printed()).toMatch(/failed \(3 files: 1 canonical, 2 not-canonical\)/)
		stdout.mockClear()
		expect(await run(['format', '--check', done, write('plain.md', '# Plain\n')])).toBe(0)
		expect(printed()).toMatch(/passed/)
	})

	it('E5: a refused file is left unchanged, its problems reported as instruction check reports them, and the run fails', async () => {
		const text = '<!-- ail 1.0 -->\n# T\n## **A1** A\n## **A1** B\n'
		const file = write('dup.md', text)
		expect(await run(['format', file])).toBe(1)
		expect(read(file)).toBe(text)
		expect(printed()).toContain(`${file}: refused\n${file}:4: error duplicate-id: `)
		// an edge to another file is resolved relative to the file, as the check resolves it
		const edge = write('edge.md', '<!-- ail 1.0 -->\n# T\n## A\n<!--ail depends: gone.md#x-->\n')
		stdout.mockClear()
		expect(await run(['format', '--check', edge])).toBe(1)
		expect(printed()).toMatch(/error unresolved-edge: .*gone\.md#x/)
	})

	it('E6: a missing path is reported and fails the run, and every other path is still handled', async () => {
		const one = write('one.md', loose)
		const missing = join(root, 'missing.md')
		const two = write('two.md', loose)
		expect(await run(['format', one, missing, two])).toBe(1)
		expect(read(one)).toBe(canonical)
		expect(read(two)).toBe(canonical)
		expect(printed()).toContain(`${missing}: not-found: ${missing} does not exist\n`)
		stdout.mockClear()
		write('one.md', loose)
		write('two.md', loose)
		expect(await run(['format', '--check', one, missing, two])).toBe(1)
		expect(printed()).toContain(`${one}: not-canonical: line 2 is not in canonical form\n${missing}: not-found`)
		expect(printed()).toContain(`${two}: not-canonical: line 2 is not in canonical form\n`)
	})

	it('E6: a path that cannot be read is reported unreadable with the reason, and every other path is still handled', async () => {
		const one = write('one.md', loose)
		const file = write('plain.md', '# Plain\n')
		const beneath = join(file, 'child.md')
		expect(await run(['format', one, beneath], {}, 'json')).toBe(1)
		const report = JSON.parse(printed())
		expect(report.files.map((f: { status: string }) => f.status)).toEqual(['formatted', 'unreadable'])
		expect(report.files[1].reason).toMatch(/ENOTDIR/)
		expect(read(one)).toBe(canonical)
		if (process.getuid?.() !== 0) {
			const locked = write('locked.md', loose)
			chmodSync(locked, 0o000)
			stdout.mockClear()
			expect(await run(['format', locked, one])).toBe(1)
			chmodSync(locked, 0o644)
			expect(printed()).toMatch(new RegExp(`${locked}: unreadable: EACCES`))
			expect(read(locked)).toBe(loose)
		}
	})

	it.skipIf(process.getuid?.() === 0)(
		'E6: a folder that cannot be read is reported unreadable, and its siblings are still formatted',
		async () => {
			const one = write('docs/a.md', loose)
			const two = write('docs/z.md', loose)
			const locked = join(root, 'docs', 'locked')
			mkdirSync(locked)
			chmodSync(locked, 0o000)
			try {
				expect(await run(['format', join(root, 'docs')], {}, 'json')).toBe(1)
			} finally {
				chmodSync(locked, 0o755)
			}
			const report = JSON.parse(printed())
			expect(report.files.map((f: { file: string; status: string }) => [f.file, f.status])).toEqual([
				[one, 'formatted'],
				[locked, 'unreadable'],
				[two, 'formatted'],
			])
			expect(read(one)).toBe(canonical)
			expect(read(two)).toBe(canonical)
		},
	)

	it('E7: a file that cannot be written stays as it was, is reported with the reason, and fails the run', async () => {
		const file = write('locked.md', loose)
		const other = write('other.md', loose)
		const writeFile = (path: string, text: string) => {
			if (path === file) throw new Error('EACCES: permission denied')
			writeFileSync(path, text)
		}
		expect(await run(['format', file, other], { writeFile })).toBe(1)
		expect(read(file)).toBe(loose)
		expect(read(other)).toBe(canonical)
		expect(printed()).toContain(`${file}: unwritable: EACCES: permission denied\n`)
	})

	it('E8: each status is told apart, in text and JSON, failing or not, and the same input gives the same answer', async () => {
		const files = [
			write('a.md', canonical),
			write('b.md', loose),
			write('c.md', '# Plain\n'),
			write('d.md', '<!-- ail 1.0 -->\n# T\n## **A1** A\n## **A1** B\n'),
			join(root, 'e.md'),
		]
		const restore = () => write('b.md', loose)
		expect(await run(['format', '--check', ...files], {}, 'json')).toBe(1)
		const first = printed()
		const report = JSON.parse(first)
		expect(report).toMatchObject({ code: 'format-check-failed', check: true, status: 'failed' })
		expect(report.files.map((one: { status: string }) => one.status)).toEqual([
			'canonical',
			'not-canonical',
			'skipped',
			'refused',
			'not-found',
		])
		expect(report.problems).toMatchObject([{ file: files[3], line: 4, severity: 'error', code: 'duplicate-id' }])
		stdout.mockClear()
		expect(await run(['format', '--check', ...files], {}, 'json')).toBe(1)
		expect(printed()).toBe(first)
		restore()
		// every status is named in the text report as the count line names it
		const unreadable = join(files[2] as string, 'child.md')
		stdout.mockClear()
		await run(['format', '--check', ...files, unreadable])
		const report2 = printed()
		for (const status of ['canonical', 'not-canonical', 'skipped', 'refused', 'not-found', 'unreadable'])
			expect(report2).toMatch(new RegExp(`: ${status}(:|\\n)`))
		expect(report2).toContain(
			'failed (6 files: 1 canonical, 1 not-canonical, 1 skipped, 1 refused, 1 not-found, 1 unreadable)',
		)
		stdout.mockClear()
		await run(['format', files[1] as string])
		expect(printed()).toContain(`${files[1]}: formatted\n`)
		expect(printed()).toContain('passed (1 files: 1 formatted)')
		stdout.mockClear()
		restore()
		const failing = () => {
			throw new Error('EACCES: permission denied')
		}
		expect(await run(['format', files[1] as string], { writeFile: failing })).toBe(1)
		expect(printed()).toContain(`${files[1]}: unwritable: EACCES: permission denied\n`)
		stdout.mockClear()
		restore()
		expect(await run(['format', files[0] as string, files[1] as string], {}, 'json')).toBe(0)
		expect(JSON.parse(printed())).toEqual({
			check: false,
			status: 'passed',
			files: [
				{ file: files[0], status: 'canonical', reason: null },
				{ file: files[1], status: 'formatted', reason: null },
			],
			problems: [],
		})
	})

	it("E10: each design example, as a file beside the files its edges name, formats through the command's lookup and stays", async () => {
		const positions = ['range', 'reach', 'ranges', 'root', 'line', 'startLine', 'endLine', 'start', 'end', 'message']
		const shape = (text: string, path: string) =>
			JSON.stringify(parseInstructionFile(text, path), (key, value) => {
				if (positions.includes(key)) return undefined
				// format migrates the old `id` key, so the warning about it goes with the key
				return key === 'problems' ? value.filter((one: { code: string }) => one.code !== 'removed-id-key') : value
			})
		const examples = designExamples().map(({ text }, index) => {
			// a fragment of the design, with no opt-in of its own, gets the opt-in comment before it
			const input = /^---|<!-- ail \d/.test(text) ? text : `<!-- ail 1.0 -->\n${text}`
			const name = input.startsWith('---') ? `ex${index}/skills/s/SKILL.md` : `ex${index}/AGENTS.md`
			return { input, path: write(name, input) }
		})
		// the Dependency edges example names two files, which the lookup finds beside it
		const edges = examples.find(({ input }) => input.includes('references/api.md')) as { path: string; input: string }
		const folder = relative(root, dirname(edges.path))
		const api = write(join(folder, 'references/api.md'), '# API\n')
		write(join(folder, 'src/client.ts'), 'export {}\n')
		const paths = examples.map(({ path }) => path)
		expect(await run(['format', ...paths], {}, 'json')).toBe(0)
		for (const { input, path } of examples) expect(shape(read(path), path), input).toBe(shape(input, path))
		for (const { path } of examples) expect(read(path)).not.toMatch(/<!-- ail id:/)
		const formatted = paths.map(read)
		stdout.mockClear()
		expect(await run(['format', '--check', ...paths], {}, 'json')).toBe(0)
		expect(JSON.parse(printed()).files.map((file: { status: string }) => file.status)).toEqual(
			paths.map(() => 'canonical'),
		)
		expect(paths.map(read)).toEqual(formatted)
		// without a file its edge names, the lookup finds nothing and the example is refused
		rmSync(api)
		stdout.mockClear()
		expect(await run(['format', '--check', edges.path])).toBe(1)
		expect(printed()).toMatch(/error unresolved-edge: .*references\/api\.md/)
	})

	it('E9: a run given no path fails, and says a path is needed, with or without --check', async () => {
		expect(await run(['format'])).toBe(2)
		expect(printed()).toMatch(/missing required argument <paths>/)
		expect(errors()).toBe('')
		expect(await run(['format', '--check'])).toBe(2)
	})
})

describe('instruction format on asset targets', () => {
	const naming = '<!-- ail 1.0; imports.t: asset:ak795-t.md -->\n# T\n'

	it('E5: refuses a file whose asset is not there, with and without --check, and formats one whose skill holds it', async () => {
		const missing = write('AGENTS.md', naming)
		for (const args of [
			['format', missing],
			['format', '--check', missing],
		]) {
			expect(await run(args)).toBe(1)
			expect(printed()).toContain(`${missing}: refused`)
			expect(printed()).toContain('missing-declared-file')
		}
		expect(read(missing)).toBe(naming)
		write('skill/SKILL.md', '---\nname: s\ndescription: d\n---\n')
		write('skill/assets/ak795-t.md', 'x\n')
		const held = write('skill/references/a.md', naming)
		expect(await run(['format', held])).toBe(0)
	})
})
