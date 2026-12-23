import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { run } from '../cli.js'
import { assetSetup, binaryBytes, put } from './asset.fixtures.js'

// The machine's own harness would add its managed folders and enabled plugins to every name.
vi.mock('../detection/detect-harness.js', () => ({
	detectHarness: () => ({ harness: 'unknown', evidence: [], candidates: [] }),
}))

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
const reported = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')

function setup() {
	const fixture = assetSetup()
	vi.stubEnv('HOME', fixture.home)
	const png = put(fixture.skill, 'assets/logo.png', binaryBytes)
	put(fixture.skill, 'assets/x.json', '{}\n')
	const load = (...args: string[]) =>
		run(['node', 'cyber-agentkit', 'asset', 'load', ...args, '--root', fixture.root, '--default', fixture.skill])
	return { png, load }
}

beforeEach(() => {
	stdout.mockClear()
	stderr.mockClear()
})

afterEach(() => {
	vi.unstubAllEnvs()
	process.exitCode = undefined
})

describe('asset load of a binary file', () => {
	it('E1: in text prints the path on stdout, says on stderr that it is binary, and exits 0', async () => {
		const { png, load } = setup()
		expect(await load('logo.png', '--format', 'text')).toBe(0)
		expect(printed().trim()).toBe(png)
		expect(reported()).toContain('logo.png: a binary file')
	})

	it('E2: with several names carries the path in an attribute of its block', async () => {
		const { png, load } = setup()
		expect(await load('logo.png', 'x.json', '--format', 'text')).toBe(0)
		expect(printed()).toContain(`<reference name="logo.png" path="${png}" />`)
		expect(printed()).toContain('<reference name="x.json">\n{}\n</reference>')
	})

	it('E3: in structured output gives the path and no content', async () => {
		const { png, load } = setup()
		expect(await load('logo.png', '--format', 'json')).toBe(0)
		expect(JSON.parse(printed())).toEqual([{ name: 'logo.png', status: 'found', path: png, format: 'binary' }])
	})
})

describe('asset load of a binary file in a folder with markup characters', () => {
	it('E6: escapes `&`, `"`, and `<` in the path attribute', async () => {
		const { root, home } = assetSetup()
		vi.stubEnv('HOME', home)
		const skill = join(root, 'a&b"c<d')
		put(skill, 'assets/logo.png', binaryBytes)
		put(skill, 'assets/x.json', '{}\n')
		const args = ['asset', 'load', 'logo.png', 'x.json', '--root', root, '--default', skill, '--format', 'text']
		expect(await run(['node', 'cyber-agentkit', ...args])).toBe(0)
		expect(printed()).toContain(`path="${root}/a&amp;b&quot;c&lt;d/assets/logo.png" />`)
	})
})

describe('asset load of an empty file', () => {
	it('E5: structured output keeps the empty content', async () => {
		const { root, home, skill } = assetSetup()
		vi.stubEnv('HOME', home)
		put(skill, 'assets/e.json', '')
		const args = ['asset', 'load', 'e.json', '--root', root, '--default', skill, '--format', 'json']
		expect(await run(['node', 'cyber-agentkit', ...args])).toBe(0)
		expect(JSON.parse(printed())).toEqual([{ name: 'e.json', status: 'found', content: '', format: 'json' }])
	})
})

describe('asset names', () => {
	it("E4: with --default lists the skill's own files", async () => {
		const { root, home, skill } = assetSetup()
		vi.stubEnv('HOME', home)
		put(skill, 'assets/x.json', '{}\n')
		put(skill, 'assets/run.bat', 'x\n')
		const code = await run([
			'node',
			'cyber-agentkit',
			'asset',
			'names',
			'--root',
			root,
			'--default',
			skill,
			'--format',
			'json',
		])
		expect(code).toBe(0)
		expect(JSON.parse(printed())).toEqual({
			references: [
				{ name: 'run.bat', format: 'txt' },
				{ name: 'x', format: 'json' },
			],
		})
	})
})

describe('asset load of text that is not UTF-8', () => {
	it('E7: shows the warning in text and in structured output, and exits 0', async () => {
		const { root, home, skill } = assetSetup()
		vi.stubEnv('HOME', home)
		put(skill, 'assets/l.txt', Buffer.from('café\n', 'latin1'))
		const load = (format: string) =>
			run(['node', 'cyber-agentkit', 'asset', 'load', 'l.txt', '--root', root, '--default', skill, '--format', format])
		expect(await load('text')).toBe(0)
		expect(printed()).toContain('caf\uFFFD')
		expect(reported()).toContain('warning: not-utf8: ')
		stdout.mockClear()
		expect(await load('json')).toBe(0)
		expect(JSON.parse(printed())).toMatchObject([{ content: 'caf\uFFFD\n', warnings: [{ code: 'not-utf8' }] }])
	})
})

describe('asset commands on an ambiguous name that only empty files hold', () => {
	function setupEmptyHolders() {
		const { root, home } = assetSetup()
		vi.stubEnv('HOME', home)
		const dependencies: Record<string, string> = {}
		for (const name of ['a', 'b']) {
			dependencies[name] = '*'
			put(root, `node_modules/${name}/assets/x.json`, '')
			put(root, `node_modules/${name}/package.json`, `{ "name": "${name}", "version": "1.0.0" }`)
			put(root, `node_modules/${name}/.claude-plugin/plugin.json`, `{ "name": "plugin-${name}" }`)
		}
		put(root, 'package.json', JSON.stringify({ dependencies }))
		return (mode: string, format: string) =>
			run([
				'node',
				'cyber-agentkit',
				'asset',
				mode,
				...(mode === 'names' ? [] : ['x']),
				'--root',
				root,
				'--format',
				format,
			])
	}
	const why = expect.stringContaining('every file that holds it is empty')

	it('E8: load says why it offers no option in structured output', async () => {
		const asset = setupEmptyHolders()
		expect(await asset('load', 'json')).toBe(1)
		expect(JSON.parse(printed())).toEqual([
			{ name: 'x', status: 'ambiguous', code: 'reference-ambiguous', message: why },
		])
	})

	it('E8: where says why in structured output and in text', async () => {
		const asset = setupEmptyHolders()
		expect(await asset('where', 'json')).toBe(0)
		expect(JSON.parse(printed())).toMatchObject({ status: 'ambiguous', message: why })
		stdout.mockClear()
		expect(await asset('where', 'text')).toBe(0)
		expect(printed()).toContain('every file that holds it is empty')
	})

	it('E8: names says why in the row of the name', async () => {
		const asset = setupEmptyHolders()
		expect(await asset('names', 'json')).toBe(0)
		expect(JSON.parse(printed()).references).toContainEqual({ name: 'x', status: 'ambiguous', message: why })
	})
})
