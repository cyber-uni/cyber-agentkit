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
