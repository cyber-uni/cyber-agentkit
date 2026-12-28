import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { checkInstructionFile } from 'cyber-agentkit/instruction-language'
import { afterAll, beforeAll, expect, it } from 'vitest'
import type { CompletionItem, TextEdit } from 'vscode-languageserver'
import { type Client, startClient } from './client.fixture.js'
import { fileLookup } from './files.js'

let root: string
let client: Client
let next = 0

beforeAll(async () => {
	root = mkdtempSync(join(tmpdir(), 'ail-paths-'))
	for (const file of [
		'rules.md',
		'work/here.md',
		'work/notes.md',
		'work/my notes.md',
		'work/a: b.md',
		'work/@team/x.md',
		'work/sub dir/deep.md',
		'work/sub/inner.md',
		'work/data.json',
		'work/bad,name.md',
		'work/node_modules/n.md',
		'work/.git/config',
		'work/.agents/a.md',
	]) {
		mkdirSync(dirname(join(root, file)), { recursive: true })
		writeFileSync(join(root, file), '# F\n')
	}
	client = await startClient(root)
})
afterAll(async () => {
	await client.stop()
	rmSync(root, { recursive: true, force: true })
})

/** `§` marks the cursor. The document sits in `work/`, open and never saved. */
async function ask(written: string) {
	const at = written.indexOf('§')
	const text = written.slice(0, at) + written.slice(at + 1)
	const lines = written.slice(0, at).split(/\r\n|\r|\n/)
	const path = join(root, 'work', `doc-${++next}.md`)
	const uri = client.uriOf(path)
	await client.open(uri, text)
	const items = await client.complete(uri, lines.length - 1, (lines.at(-1) as string).length)
	await client.close(uri)
	return { text, path, items: items.filter((item) => !/^doc-/.test(item.label)) }
}

const labels = async (written: string) => (await ask(written)).items.map((item) => item.label)

function accept(text: string, item: CompletionItem) {
	const lines = text.split(/(?<=\r\n|\n)/)
	const offset = ({ line, character }: { line: number; character: number }) =>
		lines.slice(0, line).join('').length + character
	const { range, newText } = item.textEdit as TextEdit
	const plain = item.insertTextFormat === 2 ? newText.replace('$0', '').replace(/\\([\\$}])/g, '$1') : newText
	return text.slice(0, offset(range.start)) + plain + text.slice(offset(range.end))
}

function problems(text: string, path: string) {
	const found = checkInstructionFile(
		text,
		path,
		fileLookup(() => undefined),
	)
	return found.optedIn ? [...found.failing, ...found.warnings].map(({ code }) => code) : ['not-opted-in']
}

const here = ['.agents/', '@team/', 'sub/', 'sub dir/', 'a: b.md', 'data.json', 'here.md', 'my notes.md', 'notes.md']

const places: [string, string, boolean?][] = [
	['depends of the file', '<!-- ail 0.1; depends: § -->\n\n# T\n'],
	['depends of a section', '<!-- ail 0.1 -->\n\n## N\n\n<!-- ail depends: rules.md, § -->\n'],
	['depends of an entry', '<!-- ail 0.1 -->\n\n- **R1** a\n  <!-- ail depends: § -->\n'],
	['an open comment', '<!-- ail 0.1 -->\n\n## N\n\n<!-- ail depends: §'],
	['extends', '<!-- ail 0.1; extends: § -->\n\n# T\n'],
	['extends in a call', '<!-- ail 0.1; extends: [combine, §] -->\n\n# T\n'],
	['imports', '<!-- ail 0.1; imports.abc: § -->\n\n# T\n'],
	['implements', '<!-- ail 0.1; implements.abc: § -->\n\n# T\n'],
	['ail.depends', '---\nmetadata:\n  ail: "0.1"\n  ail.depends: §\n---\n'],
	['ail.depends, a second item', '---\nmetadata:\n  ail: "0.1"\n  ail.depends: ../rules.md, §\n---\n'],
	['ail.depends, quoted', '---\nmetadata:\n  ail: "0.1"\n  ail.depends: "§"\n---\n'],
	['ail.depends, a list', '---\nmetadata:\n  ail: "0.1"\n  ail.depends:\n    - ../rules.md\n    - §\n---\n'],
	['ail.depends, a flow list', '---\nmetadata:\n  ail: "0.1"\n  ail.depends: [../rules.md, §]\n---\n'],
	['ail.extends', '---\nmetadata:\n  ail: "0.1"\n  ail.extends: §\n---\n'],
	['ail.imports', '---\nmetadata:\n  ail: "0.1"\n  ail.imports.abc: §\n---\n'],
	['ail.implements', '---\nmetadata:\n  ail: "0.1"\n  ail.implements.abc: §\n---\n'],
]

it.each(places)('lists the folder in %s', async (_, written) => {
	for (const typed of ['', './', '../work/']) {
		const found = await ask(written.replace('§', `${typed}§`))
		expect(found.items.map((item) => item.label)).toEqual(here)
	}
})

it.each(places)('takes each file in %s as a target the check accepts', async (_, written) => {
	for (const typed of ['', '../work/']) {
		const found = await ask(written.replace('§', `${typed}§`))
		const before = problems(found.text, found.path)
		for (const item of found.items.filter((one) => one.label.endsWith('.md') && one.label !== 'here.md')) {
			// A comment cannot hold a comma, and `extends` reads brackets as calls.
			const text = accept(found.text, item)
			const after = problems(text, found.path).filter((code) => !before.includes(code))
			expect({ label: item.label, text, after }).toEqual({ label: item.label, text, after: [] })
			expect(text).toContain(item.label)
		}
	}
})

it('goes on into a chosen folder', async () => {
	for (const written of [
		'<!-- ail 0.1; depends: § -->\n',
		'---\nmetadata:\n  ail: "0.1"\n  ail.imports.abc: §\n---\n',
	]) {
		const found = await ask(written)
		for (const item of found.items.filter((one) => one.label.endsWith('/'))) {
			const text = accept(found.text, item)
			// The cursor goes after the name, inside a quote when one was added.
			const at = text.indexOf(item.label) + item.label.length
			const inside = await ask(`${text.slice(0, at)}§${text.slice(at)}`)
			expect({ folder: item.label, entries: inside.items.length > 0 }).toEqual({ folder: item.label, entries: true })
		}
	}
})

it('quotes a value YAML would read otherwise', async () => {
	const found = await ask('---\nmetadata:\n  ail: "0.1"\n  ail.depends: §\n---\n')
	const text = accept(found.text, found.items.find((item) => item.label === 'a: b.md') as CompletionItem)
	expect(text).toContain('ail.depends: "a: b.md"')
})

it('completes a half typed name, and one with a space', async () => {
	const found = await ask('<!-- ail 0.1; depends: ../work/no§tes -->\n')
	const text = accept(found.text, found.items.find((item) => item.label === 'notes.md') as CompletionItem)
	expect(text).toContain('depends: ../work/notes.md -->')
	const spaced = await ask('<!-- ail 0.1; depends: my no§ -->\n')
	const item = spaced.items.find((one) => one.label === 'my notes.md') as CompletionItem
	expect(accept(spaced.text, item)).toContain('depends: my notes.md -->')
	expect(await labels('<!-- ail 0.1; depends: sub dir/§ -->\n')).toEqual(['deep.md'])
})

it('offers folders and Markdown files in a mention once it reads as a path', async () => {
	expect(await labels('<!-- ail 0.1 -->\n\nSee [./§\n')).toEqual(
		['.agents/', '@team/', 'sub/', 'here.md', 'notes.md', 'a: b.md']
			.filter((name) => !name.includes(' '))
			.sort((a, b) => Number(b.endsWith('/')) - Number(a.endsWith('/')) || a.localeCompare(b)),
	)
	expect(await labels('<!-- ail 0.1 -->\n\nSee [sub§\n')).toEqual([])
	expect(await labels('<!-- ail 0.1 -->\n\n`[./§`\n')).toEqual([])
})

it.each([
	['a folder that does not exist', '<!-- ail 0.1; depends: ../nowhere/§ -->\n'],
	['a reference', '<!-- ail 0.1; depends: ref:§ -->\n'],
	['a URL', '<!-- ail 0.1; depends: https://§ -->\n'],
	['a key that takes no path', '<!-- ail 0.1 -->\n\n## N\n\n<!-- ail from: § -->\n'],
	['the function of a call', '<!-- ail 0.1; extends: [§] -->\n'],
	['a code block', '<!-- ail 0.1 -->\n\n```\n<!-- ail depends: ./§ -->\n```\n'],
	['a file that does not opt in', '<!-- ail depends: ./§ -->\n'],
	['front matter that does not opt in', '---\nmetadata:\n  ail.depends: ./§\n---\n'],
	['another list of front matter', '---\ntags:\n  - ./§\nmetadata:\n  ail: "0.1"\n---\n'],
])('offers no file for %s', async (_, written) => {
	expect((await ask(written)).items.filter((item) => item.kind === 17 || item.kind === 19)).toEqual([])
})

it('reads Windows line endings', async () => {
	for (const written of [
		'<!-- ail 0.1 -->\r\n\r\n## N\r\n\r\n<!-- ail depends: ./§ -->\r\n',
		'---\r\nmetadata:\r\n  ail: "0.1"\r\n  ail.depends: ./§\r\n---\r\n',
	])
		expect(await labels(written)).toEqual(here)
})

it('stays fast in a large folder', async () => {
	mkdirSync(join(root, 'many'))
	for (let i = 0; i < 5000; i++) writeFileSync(join(root, 'many', `file-${i}.md`), '')
	const started = performance.now()
	const found = await ask('<!-- ail 0.1; depends: ../many/§ -->\n')
	const took = performance.now() - started
	console.log(`5000 entries: ${Math.round(took)} ms`)
	expect(found.items).toHaveLength(5000)
	expect(took).toBeLessThan(2000)
})
