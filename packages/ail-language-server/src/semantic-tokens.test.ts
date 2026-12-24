import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import samples from 'ail-textmate/samples.json' with { type: 'json' }
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { SemanticTokenTypes } from 'vscode-languageserver/node'
import { type Client, startClient } from './client.fixture.js'

let root: string
let client: Client
beforeAll(async () => {
	root = mkdtempSync(join(tmpdir(), 'ail-ls-'))
	client = await startClient(root)
})
afterAll(async () => {
	await client.stop()
	rmSync(root, { recursive: true, force: true })
})

let count = 0
async function tokensOf(text: string) {
	const uri = client.uriOf(join(root, `${++count}.md`))
	await client.open(uri, text)
	const found = await client.tokens(uri)
	await client.close(uri)
	return found
}
const pairs = async (text: string) => (await tokensOf(text))?.map((one) => [one.text, one.type])

/** The punctuation the grammar's samples leave out: the server colors it as `operator` and `comment`. */
const isPunctuation = ([text, type]: string[]) => type === 'comment' || (type === 'operator' && text !== '..')

describe('the samples shared with the TextMate grammar', () => {
	it.each(samples)('$name', async ({ source, tokens }) => {
		expect((await pairs(source))?.filter((one) => !isPunctuation(one))).toEqual(tokens)
	})
})

describe('the legend', () => {
	it('holds standard token types only', () => {
		const standard: string[] = Object.values(SemanticTokenTypes)
		expect(client.legend.tokenTypes.filter((type) => !standard.includes(type))).toEqual([])
	})

	it('offers whole documents', () => {
		expect(client.capabilities.semanticTokensProvider).toMatchObject({ full: true })
	})
})

describe('a file that does not opt in', () => {
	it.each([
		['plain Markdown', '# Title\n\n- **R1** text [#R4]\n\n(approved)\n'],
		['an `ail` comment that opts nothing in', '# Title\n\n<!-- ail depends: a.md -->\n'],
		['other front matter', '---\nname: x\n---\n# Title\n'],
		['an empty file', ''],
	])('gets no tokens, not an empty list, for %s', async (_, text) => {
		expect(await tokensOf(text)).toBeNull()
	})

	it('gets none for a document that is not open', async () => {
		expect(await client.rawTokens(client.uriOf(join(root, 'closed.md')))).toBeNull()
	})
})

describe('punctuation', () => {
	it('colors the marks of a comment and of its parts', async () => {
		expect(await pairs('<!-- ail 1.0; depends: a.md#{R1, R2}, ref:b@2 -->')).toEqual([
			['<!--', 'comment'],
			['ail', 'keyword'],
			['1.0', 'number'],
			[';', 'operator'],
			['depends', 'property'],
			[':', 'operator'],
			['a.md', 'string'],
			['#', 'operator'],
			['{', 'operator'],
			['R1', 'type'],
			[',', 'operator'],
			['R2', 'type'],
			['}', 'operator'],
			[',', 'operator'],
			['ref:', 'keyword'],
			['b', 'string'],
			['@', 'operator'],
			['2', 'number'],
			['-->', 'comment'],
		])
	})

	it('colors a part it cannot read as a comment', async () => {
		expect(await pairs('<!-- ail 1.0; nothing -->')).toContainEqual(['nothing', 'comment'])
	})
})

describe('positions', () => {
	it('marks an id, and no other token, as a declaration', async () => {
		const found = await tokensOf('<!-- ail 1.0 -->\n# T\n\n- **R1** [#R1]\n')
		expect(found?.filter((one) => one.declaration).map((one) => [one.text, one.line, one.character])).toEqual([
			['R1', 3, 4],
		])
	})

	it('counts lines and characters as the editor does, past a byte order mark, `\\r\\n`, and wide characters', async () => {
		const found = await tokensOf('\uFEFF<!-- ail 1.0 -->\r\n# 😀\r\n\r\n- **R1** 😀 [a.md#x]\r\n')
		expect(found?.map((one) => [one.text, one.line, one.character])).toEqual([
			['<!--', 0, 1],
			['ail', 0, 6],
			['1.0', 0, 10],
			['-->', 0, 14],
			['R1', 3, 4],
			['a.md', 3, 13],
			['#', 3, 17],
			['x', 3, 18],
		])
	})

	it('keeps each token on one line', async () => {
		const found = await tokensOf('<!-- ail 1.0 -->\n# T\n\n<!-- ail nothing\nat all; depends: #t -->\n')
		expect(found?.filter((one) => one.line === 3 || one.line === 4).map((one) => one.text)).toContain('nothing')
		expect(found?.every((one) => one.text.length > 0 && !one.text.includes('\n'))).toBe(true)
	})
})

it('answers for a document that is no file', async () => {
	await client.open('untitled:Untitled-1', '<!-- ail 1.0 -->\n')
	expect((await client.tokens('untitled:Untitled-1'))?.map((one) => one.text)).toContain('ail')
	await client.close('untitled:Untitled-1')
})
