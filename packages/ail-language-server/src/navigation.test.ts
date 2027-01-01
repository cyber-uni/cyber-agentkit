import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { LocationLink, TextEdit, WorkspaceEdit } from 'vscode-languageserver'
import { type Client, startClient } from './client.fixture.js'

const rules = `<!-- ail 0.1 -->
# Rules

## **F1** Reports

- **R1** One.
- **R4** The report is a CSV file, as [#R1] asks.

See [#R4] and [#F1/R4].

## Later work
`
const guide = '<!-- ail 0.1 -->\n\n# Guide\n\n<!-- ail depends: ../rules.md#R4 -->\n\nRead [../rules.md#R1].\n'

let root: string
let client: Client
let rulesUri: string
let guideUri: string
const at = (path: string) => join(root, path)
const write = (path: string, text: string) => writeFileSync(at(path), text)

beforeEach(async () => {
	root = mkdtempSync(join(realpathSync.native(tmpdir()), 'ail-nav-'))
	mkdirSync(at('docs'))
	write('rules.md', rules)
	write('docs/guide.md', guide)
	client = await startClient(root)
	rulesUri = client.uriOf(at('rules.md'))
	guideUri = client.uriOf(at('docs/guide.md'))
})
afterEach(async () => {
	await client.stop()
	rmSync(root, { recursive: true, force: true })
})

const lineBreak = /\r\n|\r|\n/
/** The position of `words` in `text`, `into` characters in, as an editor that drops a byte order mark counts it. */
function spot(text: string, words: string, into = 1): [number, number] {
	const lines = text.replace(/^\uFEFF/, '').split(lineBreak)
	const line = lines.findIndex((one) => one.includes(words))
	return [line, (lines[line] as string).indexOf(words) + into]
}
/** `<file>:<line>: <the words of the range>` of each place, read from `texts` or the disk. */
function shown(
	places: { uri: string; range: LocationLink['targetRange'] }[] | null,
	texts: Record<string, string> = {},
) {
	return places?.map(({ uri, range }) => {
		const path = Object.keys(texts).find((one) => client.uriOf(at(one)) === uri)
		const text = path === undefined ? readFileSync(new URL(uri), 'utf8') : (texts[path] as string)
		const line = text.replace(/^\uFEFF/, '').split(lineBreak)[range.start.line] as string
		const file = uri.slice(client.uriOf(root).length + 1)
		return `${file}:${range.start.line + 1}: ${line.slice(range.start.character, range.end.character)}`
	})
}
const defined = async (uri: string, text: string, words: string, into?: number, texts?: Record<string, string>) => {
	const links = (await client.define(uri, ...spot(text, words, into))) as LocationLink[] | null
	return shown(links?.map((one) => ({ uri: one.targetUri, range: one.targetSelectionRange })) ?? null, texts)
}

function withEdits(text: string, edits: TextEdit[]): string {
	const starts = [0, ...[...text.matchAll(/\r\n|\r|\n/g)].map((one) => one.index + one[0].length)]
	const offset = ({ line, character }: TextEdit['range']['start']) => (starts[line] as number) + character
	return [...edits]
		.sort((a, b) => offset(b.range.start) - offset(a.range.start))
		.reduce(
			(now, { range, newText }) => `${now.slice(0, offset(range.start))}${newText}${now.slice(offset(range.end))}`,
			text,
		)
}

/** Every file the edit changes, as it reads once the edit is applied to what is open, else to the disk. */
function applied(edit: WorkspaceEdit | null, texts: Record<string, string> = {}) {
	const changes = (edit?.documentChanges ?? []).flatMap((one) => ('edits' in one ? [one] : []))
	return Object.fromEntries(
		changes.map(({ textDocument: { uri }, edits }) => {
			const path = decodeURIComponent(uri.slice(client.uriOf(root).length + 1))
			const text = texts[path] ?? readFileSync(at(path), 'utf8').replace(/^\uFEFF/, '')
			return [path, withEdits(text, edits as TextEdit[])]
		}),
	)
}
const rename = (uri: string, text: string, words: string, next: string, into?: number) =>
	client.rename(uri, ...spot(text, words, into), next)

describe('go to definition', () => {
	beforeEach(() => client.open(rulesUri, rules))

	it('goes from a mention to the id, in the same file', async () => {
		expect(await defined(rulesUri, rules, '[#R4]')).toEqual(['rules.md:7: R4'])
	})

	it('underlines the whole mention, and shows the whole entry', async () => {
		const [line, character] = spot(rules, '[#F1/R4]')
		expect(await client.define(rulesUri, line, character)).toEqual([
			{
				originSelectionRange: { start: { line, character }, end: { line, character: character + 6 } },
				targetUri: rulesUri,
				targetRange: { start: { line: 6, character: 0 }, end: expect.anything() },
				targetSelectionRange: { start: { line: 6, character: 4 }, end: { line: 6, character: 6 } },
			},
		])
	})

	it('goes from a `depends` target and a mention to the id of another file', async () => {
		await client.open(guideUri, guide)
		expect(await defined(guideUri, guide, '../rules.md#R4')).toEqual(['rules.md:7: R4'])
		expect(await defined(guideUri, guide, '../rules.md#R1')).toEqual(['rules.md:6: R1'])
	})

	it('goes to each id a range takes in', async () => {
		const text = `${rules}\n<!-- ail depends: #{R1..R4} -->\n`
		await client.change(rulesUri, text)
		expect(await defined(rulesUri, text, 'R1..R4', 1, { 'rules.md': text })).toEqual([
			'rules.md:6: R1',
			'rules.md:7: R4',
		])
	})

	it('goes to a file outside the workspace', async () => {
		const outside = mkdtempSync(join(realpathSync.native(tmpdir()), 'ail-out-'))
		try {
			writeFileSync(join(outside, 'far.md'), rules)
			const text = `<!-- ail 0.1 -->\n\nSee [${join('..', outside.slice(outside.lastIndexOf('/') + 1), 'far.md')}#R4].\n`
			await client.change(rulesUri, text)
			const links = (await client.define(rulesUri, ...spot(text, '#R4'))) as LocationLink[]
			expect(links.map((one) => one.targetUri)).toEqual([client.uriOf(join(outside, 'far.md'))])
		} finally {
			rmSync(outside, { recursive: true, force: true })
		}
	})

	it('answers nothing on plain words, and for an id that is not there', async () => {
		const text = `${rules}\n[#R9] is gone.\n`
		await client.change(rulesUri, text)
		expect(await defined(rulesUri, text, 'CSV')).toBeUndefined()
		expect(await defined(rulesUri, text, '[#R9]')).toBeUndefined()
	})

	it('uses the unsaved text of an open file', async () => {
		const moved = rules.replace('- **R1**', '\n\n- **R1**')
		await client.change(rulesUri, moved)
		await client.open(guideUri, guide)
		expect(await defined(guideUri, guide, '../rules.md#R1', 1, { 'rules.md': moved })).toEqual(['rules.md:8: R1'])
	})
})

describe('find references', () => {
	beforeEach(() => client.open(rulesUri, rules))

	it('lists every mention and `depends` target of an id, in files that are not open too', async () => {
		const cited = ['rules.md:9: #R4', 'rules.md:9: #F1/R4', 'docs/guide.md:5: ../rules.md#R4']
		const [line, character] = spot(rules, '**R4**', 3)
		expect(shown(await client.references(rulesUri, line, character))).toEqual(cited)
		expect(shown(await client.references(rulesUri, line, character, true))).toEqual(['rules.md:7: R4', ...cited])
	})

	it('lists the same from a place that cites the id', async () => {
		await client.open(guideUri, guide)
		const found = await client.references(guideUri, ...spot(guide, '../rules.md#R1'))
		expect(shown(found)).toEqual(['rules.md:7: #R1', 'docs/guide.md:7: ../rules.md#R1'])
	})

	it('uses the unsaved text of an open file', async () => {
		await client.open(guideUri, '<!-- ail 0.1 -->\n\nNothing yet.\n')
		const [line, character] = spot(rules, '**R1**', 3)
		expect(shown(await client.references(rulesUri, line, character))).toEqual(['rules.md:7: #R1'])
	})
})

describe('rename', () => {
	beforeEach(() => client.open(rulesUri, rules))

	it('changes the id and everything that names it, in one edit for the versions that are open', async () => {
		const edit = await rename(rulesUri, rules, '**R4**', 'R9', 3)
		expect(applied(edit)).toEqual({
			'rules.md': rules.replaceAll('R4', 'R9'),
			'docs/guide.md': guide.replace('#R4', '#R9'),
		})
		expect(edit?.documentChanges?.map((one) => 'textDocument' in one && one.textDocument)).toEqual([
			{ uri: rulesUri, version: 1 },
			{ uri: guideUri, version: null },
		])
		expect(client.messages).toEqual([])
	})

	it('renames from a place that cites the id, and the part of an address the cursor is on', async () => {
		await client.open(guideUri, guide)
		expect(applied(await rename(guideUri, guide, '../rules.md#R4', 'R9'))['rules.md']).toBe(
			rules.replaceAll('R4', 'R9'),
		)
		const [line, character] = spot(rules, 'F1/R4')
		expect(await client.prepareRename(rulesUri, line, character)).toEqual({
			range: { start: { line, character: character - 1 }, end: { line, character: character + 1 } },
			placeholder: 'F1',
		})
		expect(applied(await rename(rulesUri, rules, 'F1/R4', 'F2'))).toEqual({ 'rules.md': rules.replaceAll('F1', 'F2') })
		expect(await client.prepareRename(rulesUri, line, character + 3)).toMatchObject({ placeholder: 'R4' })
	})

	it('renames a heading with no id by its words, and its short form where it is cited', async () => {
		const text = rules.replace('See ', 'See [#later-work], ')
		await client.change(rulesUri, text)
		expect(await client.prepareRename(rulesUri, ...spot(text, '#later-work', 2))).toMatchObject({
			placeholder: 'Later work',
		})
		const edit = await rename(rulesUri, text, '## Later', 'Next steps', 4)
		expect(applied(edit, { 'rules.md': text })['rules.md']).toBe(
			text.replace('Later work', 'Next steps').replace('#later-work', '#next-steps'),
		)
	})

	it.each([
		['R1', 'R1 is already declared in rules.md.'],
		['nine', '`nine` cannot be the new name: an id is one to three capital letters and a number, such as R9.'],
	])('refuses %s and says why', async (next, why) => {
		await expect(rename(rulesUri, rules, '**R4**', next, 3)).rejects.toThrow(why)
	})

	it('refuses as a whole when one file names the id in a range', async () => {
		write('docs/range.md', '<!-- ail 0.1 -->\n\n<!-- ail depends: ../rules.md#{R1..R4} -->\n')
		await client.changedOnDisk([{ uri: client.uriOf(at('docs/range.md')), type: 1 }])
		await expect(rename(rulesUri, rules, '**R4**', 'R9', 3)).rejects.toThrow(
			'docs/range.md:3 names `../rules.md#R4` without spelling it out, as in a range',
		)
	})

	it('refuses from inside a range, and answers nothing where there is no id', async () => {
		const text = `${rules}\n<!-- ail depends: #{R1..R4} -->\n`
		await client.change(rulesUri, text)
		await expect(client.prepareRename(rulesUri, ...spot(text, 'R1..R4'))).rejects.toThrow('not spelled out here')
		expect(await client.prepareRename(rulesUri, ...spot(text, 'CSV'))).toBeNull()
	})

	it('uses the unsaved text of open files', async () => {
		const typed = guide.replace('Read ', 'Read [../rules.md#R4] and ')
		await client.open(guideUri, typed)
		const edit = await rename(rulesUri, rules, '**R4**', 'R9', 3)
		expect(applied(edit, { 'docs/guide.md': typed })['docs/guide.md']).toBe(typed.replaceAll('R4', 'R9'))
	})

	it("changes `from`, and says which of a tool's own keys still name the id", async () => {
		const spec =
			'<!-- ail 0.1 -->\n\n- **S1** (derived) One.\n  <!-- ail from: rules.md#R4; sdd.from: rules.md#R4 -->\n'
		write('spec.md', spec)
		await client.changedOnDisk([{ uri: client.uriOf(at('spec.md')), type: 1 }])
		const edit = await rename(rulesUri, rules, '**R4**', 'R9', 3)
		expect(applied(edit)['spec.md']).toBe(spec.replace('from: rules.md#R4;', 'from: rules.md#R9;'))
		expect(client.messages).toEqual(['Left with the old id: `sdd.from` in spec.md:4.'])
	})

	it('says which Markdown links still name a heading by its old words', async () => {
		write(
			'docs/links.md',
			'<!-- ail 0.1 -->\n\nRead [this](../rules.md#later-work), not [that](other.md#later-work).\n',
		)
		await client.changedOnDisk([{ uri: client.uriOf(at('docs/links.md')), type: 1 }])
		const text = `${rules}\n[Up](#later-work)\n`
		await client.change(rulesUri, text)
		await rename(rulesUri, text, '## Later', 'Next steps', 4)
		expect(client.messages).toEqual([
			'Left with the old id: the link `#later-work` in rules.md:13, the link `../rules.md#later-work` in docs/links.md:3.',
		])
	})

	it('says which `ref:` targets still name the id of a reference', async () => {
		mkdirSync(at('.agents/references'), { recursive: true })
		mkdirSync(at('.agents/cyber-agentkit/references'), { recursive: true })
		const uri = client.uriOf(at('.agents/cyber-agentkit/references/style.md'))
		write('.agents/cyber-agentkit/references/style.md', rules)
		write('docs/uses.md', '<!-- ail 0.1 -->\n\nRead [ref:style#R4] and [ref:style#R1].\n')
		await client.changedOnDisk([
			{ uri, type: 1 },
			{ uri: client.uriOf(at('docs/uses.md')), type: 1 },
		])
		await client.open(uri, rules)
		await rename(uri, rules, '**R4**', 'R9', 3)
		expect(client.messages).toEqual(['Left with the old id: `ref:style#R4` in docs/uses.md:3.'])
	})

	it('answers plain changes to an editor that takes no versions', async () => {
		await client.stop()
		client = await startClient(root, undefined, true, false)
		await client.open(rulesUri, rules)
		expect(client.capabilities.renameProvider).toBe(true)
		const edit = await rename(rulesUri, rules, '**R4**', 'R9', 3)
		expect(Object.keys(edit?.changes ?? {})).toEqual([rulesUri, guideUri])
		expect(await client.define(rulesUri, ...spot(rules, '[#R4]'))).toEqual([
			{ uri: rulesUri, range: { start: { line: 6, character: 4 }, end: { line: 6, character: 6 } } },
		])
	})
})

describe.each([
	['Windows line endings', (text: string) => text.replaceAll('\n', '\r\n')],
	['a byte order mark', (text: string) => `\uFEFF${text}`],
	['both', (text: string) => `\uFEFF${text.replaceAll('\n', '\r\n')}`],
])('in files with %s', (_, as) => {
	it('keeps its positions, and the line endings', async () => {
		write('rules.md', as(rules))
		write('docs/guide.md', as(guide))
		await client.changedOnDisk([rulesUri, guideUri].map((uri) => ({ uri, type: 2 as const })))
		// An editor sends the text without the mark.
		const text = as(rules).replace(/^\uFEFF/, '')
		await client.open(rulesUri, text)
		expect(await defined(rulesUri, text, '[#R4]')).toEqual(['rules.md:7: R4'])
		expect(shown(await client.references(rulesUri, ...spot(text, '**R4**', 3)))).toEqual([
			'rules.md:9: #R4',
			'rules.md:9: #F1/R4',
			'docs/guide.md:5: ../rules.md#R4',
		])
		expect(applied(await rename(rulesUri, text, '**R4**', 'R9', 3))).toEqual({
			'rules.md': text.replaceAll('R4', 'R9'),
			'docs/guide.md': as(guide)
				.replace(/^\uFEFF/, '')
				.replace('#R4', '#R9'),
		})
	})
})

it('offers nothing in a file that does not opt in', async () => {
	const plain = rules.replace('<!-- ail 0.1 -->', '')
	await client.open(rulesUri, plain)
	expect(await client.define(rulesUri, ...spot(plain, '[#R4]'))).toBeNull()
	expect(await client.references(rulesUri, ...spot(plain, '**R4**', 3))).toBeNull()
	expect(await client.prepareRename(rulesUri, ...spot(plain, '**R4**', 3))).toBeNull()
	expect(await rename(rulesUri, plain, '**R4**', 'R9', 3)).toBeNull()
})
