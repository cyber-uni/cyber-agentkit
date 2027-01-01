import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import type { MarkupContent } from 'vscode-languageserver'
import { type Client, startClient } from './client.fixture.js'

let root: string
let client: Client
let uri: string

beforeEach(async () => {
	root = mkdtempSync(join(tmpdir(), 'ail-hover-'))
	client = await startClient(root)
	uri = client.uriOf(join(root, 'AGENTS.md'))
})
afterEach(async () => {
	await client.stop()
	rmSync(root, { recursive: true, force: true })
})

/** What is shown with the mouse on the first `word` of the text, as the words it covers and its Markdown. */
async function shown(text: string, word: string) {
	await client.open(uri, text)
	const before = text.slice(0, text.indexOf(word)).split(/\r\n|\n/)
	const found = await client.hover(uri, before.length - 1, (before.at(-1) as string).length + 1)
	if (!found?.range) return found
	const { start, end } = found.range
	const line = text.split(/\r\n|\n/)[start.line] as string
	return [line.slice(start.character, end.character), (found.contents as MarkupContent).value]
}

const site = 'https://cyber-uni.github.io/cyber-agentkit/instruction-language'

it('says what a key, a state, and the version mean, with a link', async () => {
	const text = '<!-- ail 0.1 -->\n\n# T\n\n- **R1** (decided) One.\n  <!-- ail from: owner; sdd.from: R5 -->\n'
	expect(await shown(text, 'from')).toEqual([
		'from',
		expect.stringMatching(
			/^Who or what the state came from, .*\n\n\[Documentation\]\(https:\S+\/instruction-language\/syntax\/#states\)$/,
		),
	])
	expect(await shown(text, '(decided)')).toEqual(['(decided)', expect.stringContaining('The owner said this firmly')])
	expect(await shown(text, '0.1')).toEqual(['0.1', expect.stringContaining(`(${site}/syntax/#versions)`)])
	expect(await shown(text, 'sdd.from')).toEqual(['sdd.from', expect.stringContaining('A key of the tool `sdd`')])
})

it('covers the right words after a byte order mark and Windows line ends', async () => {
	const text = '\uFEFF---\r\nmetadata:\r\n  ail: "0.1"\r\n  ail.depends: ref:x\r\n---\r\n\r\n# T\r\n'
	expect(await shown(text, 'ail.depends')).toEqual(['ail.depends', expect.stringContaining('What this relies on')])
	const first = '\uFEFF<!-- ail 0.1; depends: ref:x -->\r\n'
	expect(await shown(first, 'depends')).toEqual(['depends', expect.stringContaining('What this relies on')])
})

it('shows nothing elsewhere, or in a file that does not opt in', async () => {
	expect(await shown('<!-- ail 0.1 -->\n\nWords from: here.\n', 'from')).toBeNull()
	expect(await shown('# T\n\n- **R1** (decided) One.\n  <!-- ail from: owner -->\n', 'from')).toBeNull()
})

it('links a missing source and a missing seal to their documentation, and says how to fix them', async () => {
	await client.open(uri, '<!-- ail 0.1 -->\n\n# T\n\n(decided)\n\n- **R1** (approved) One.\n')
	const found = await client.diagnosticsAfter(0, uri)
	expect(
		found.map(({ code, message, codeDescription }) => [
			code,
			String(message).split(': ').slice(1).join(': '),
			codeDescription?.href,
		]),
	).toEqual([
		['unrecorded-source', 'add one, such as `<!-- ail from: owner 2026-12-23 -->`', `${site}/syntax/#states`],
		[
			'unsealed-section',
			'once the owner confirms the text, write one with `instruction seal`',
			`${site}/syntax/#states`,
		],
		['unrecorded-source', 'add one, such as `<!-- ail from: owner 2026-12-23 -->`', `${site}/syntax/#states`],
	])
})
