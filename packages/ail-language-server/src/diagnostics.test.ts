import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { type Client, startClient } from './client.fixture.js'

const cli = fileURLToPath(new URL('../../cyber-agentkit/bin/cyber-agentkit.mjs', import.meta.url))

let root: string
let client: Client
beforeEach(async () => {
	root = mkdtempSync(join(tmpdir(), 'ail-ls-'))
	execFileSync('git', ['init', '-q'], { cwd: root })
	client = await startClient(root)
})
afterEach(async () => {
	await client.stop()
	rmSync(root, { recursive: true, force: true })
})

const write = (name: string, text: string) => {
	const path = join(root, name)
	writeFileSync(path, text)
	return path
}

/** What `instruction check` says of the saved file, as the server words it. */
function checked(path: string) {
	const ran = spawnSync(process.execPath, [cli, 'instruction', 'check', path, '--format', 'json'], {
		cwd: root,
		encoding: 'utf8',
	})
	const report = JSON.parse(ran.stdout)
	const { failing, warnings } = report.failing === undefined ? report.error.details : report
	return [...failing, ...warnings]
		.map(({ severity, code, line, message }) => [severity, code, line, message])
		.sort((a, b) => a[2] - b[2])
}

const severities = { 1: 'error', 2: 'warning', 3: 'info' } as Record<number, string>
async function served(text: string, name = 'AGENTS.md') {
	const uri = client.uriOf(join(root, name))
	const seen = client.published.length
	await client.open(uri, text)
	const found = await client.diagnosticsAfter(seen, uri)
	return found.map((one) => [severities[one.severity as number], one.code, one.range.start.line + 1, one.message])
}

const broken = [
	'<!-- ail 0.1; imports.gone: gone.md; frob: x -->',
	'',
	'# Title',
	'',
	'<!-- ail depends: missing.md, plain.md#x, other.md#nothing, #nowhere, asset:none.md, asset:have.md -->',
	'',
	'- **R1** one [#R9]',
	'- **R1** two',
	'',
	'## A',
	'',
	'(approved)',
	'',
	'## B',
	'',
	'<!-- ail depends: ref:anything; from: x',
	'-->',
	'',
	'(derived)',
	'',
].join('\n')

function files() {
	mkdirSync(join(root, '.agents', 'assets'), { recursive: true })
	write('.agents/assets/have.md', 'x\n')
	write('plain.md', '# Plain\n\n## x\n')
	write('other.md', '<!-- ail 0.1 -->\n\n# Other\n')
}

describe('a file that opts in', () => {
	it('gets the errors and warnings `instruction check` reports, on the same lines', async () => {
		files()
		const expected = checked(write('AGENTS.md', broken))
		expect(expected.map((one) => one[1])).toEqual(
			expect.arrayContaining(['missing-declared-file', 'unresolved-edge', 'unresolved-mention', 'duplicate-id']),
		)
		expect(await served(broken)).toEqual(expected)
	})

	it('gets them for a declaration its front matter writes twice', async () => {
		const text = '---\nmetadata:\n  ail: "0.1"\n  ail.imports.a: x.md\n  ail.imports.a: y.md\n---\n# T\n'
		const expected = checked(write('AGENTS.md', text))
		expect(expected.map((one) => one[1])).toEqual(['repeated-declaration'])
		expect(await served(text)).toEqual(expected)
	})

	it('gets an error for a version it does not know, a warning for the deprecated 1.0, and nothing for 0.1', async () => {
		const text = (version: string) => `<!-- ail ${version} -->\n\n# T\n`
		expect(await served(text('2.0'))).toEqual([['error', 'unknown-version', 1, expect.stringContaining('0.1')]])
		const uri = client.uriOf(join(root, 'AGENTS.md'))
		const typed = async (version: string) => {
			const seen = client.published.length
			await client.change(uri, text(version))
			return client.diagnosticsAfter(seen, uri)
		}
		expect(await typed('1.0')).toMatchObject([
			{ code: 'deprecated-version', severity: 2, message: expect.stringContaining('0.1') },
		])
		expect(await typed('0.1')).toEqual([])
	})

	it('is checked as typed, before it is saved, and cleared when fixed', async () => {
		const fine = '<!-- ail 0.1 -->\n\n# T\n'
		const uri = client.uriOf(write('AGENTS.md', fine))
		await client.open(uri, fine)
		let seen = client.published.length
		await client.change(uri, `${fine}\n<!-- ail depends: #nowhere -->\n`)
		const [error, ...more] = await client.diagnosticsAfter(seen, uri)
		expect(more).toEqual([])
		expect(error).toMatchObject({
			code: 'unresolved-edge',
			severity: 1,
			source: 'ail',
			range: { start: { line: 4, character: 0 }, end: { line: 4, character: 30 } },
		})
		seen = client.published.length
		await client.change(uri, fine)
		expect(await client.diagnosticsAfter(seen, uri)).toEqual([])
	})

	it('reads another open file as the editor holds it, and checks again when it changes', async () => {
		const other = client.uriOf(write('other.md', '<!-- ail 0.1 -->\n\n# Other\n'))
		const uri = client.uriOf(join(root, 'AGENTS.md'))
		const text = '<!-- ail 0.1 -->\n\n# T\n\n<!-- ail depends: other.md#added -->\n'
		let seen = client.published.length
		await client.open(uri, text)
		expect(await client.diagnosticsAfter(seen, uri)).toHaveLength(1)
		seen = client.published.length
		await client.open(other, '<!-- ail 0.1 -->\n\n# Other\n\n## Added\n')
		expect(await client.diagnosticsAfter(seen, uri)).toEqual([])
		// Closed without a save, the file on disk answers again.
		seen = client.published.length
		await client.close(other)
		expect(await client.diagnosticsAfter(seen, uri)).toHaveLength(1)
	})

	it('has its errors taken away when it closes, and when it opts out', async () => {
		const uri = client.uriOf(join(root, 'AGENTS.md'))
		const text = '<!-- ail 0.1 -->\n\n# T\n\n<!-- ail depends: #nowhere -->\n'
		let seen = client.published.length
		await client.open(uri, text)
		await client.diagnosticsAfter(seen, uri)
		seen = client.published.length
		await client.change(uri, text.replace('<!-- ail 0.1 -->', ''))
		expect(await client.diagnosticsAfter(seen, uri)).toEqual([])
		seen = client.published.length
		await client.change(uri, text)
		await client.diagnosticsAfter(seen, uri)
		seen = client.published.length
		await client.close(uri)
		expect(await client.diagnosticsAfter(seen, uri)).toEqual([])
	})
})

it('says nothing of a file that does not opt in, its `ail` comments included', async () => {
	const uri = client.uriOf(join(root, 'README.md'))
	await client.open(uri, '# Title\n\n<!-- ail depends: #nowhere -->\n')
	// A later file's answer shows the first has had its turn.
	expect(await served('<!-- ail 0.1 -->\n\n# T\n\n<!-- ail depends: #nowhere -->\n')).toHaveLength(1)
	expect(client.published.filter((one) => one.uri === uri)).toEqual([])
})

it('exits cleanly when asked', async () => {
	const one = await startClient(root)
	expect(await one.stop()).toBe(0)
})
