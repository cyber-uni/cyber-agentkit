import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { checkInstructionFile } from 'cyber-agentkit/instruction-language'
import { afterAll, beforeAll, expect, it } from 'vitest'
import type { CompletionItem, TextEdit } from 'vscode-languageserver'
import { type Client, startClient } from './client.fixture.js'
import { fileLookup } from './files.js'

const rules = `<!-- ail 0.1 -->

# Rules

## **F1** Reports

- **R1** One.
- **R4** (approved) The report is a CSV file.
  <!-- ail from: owner -->

## **F2** Sums

- **R1** Two.

## Later work
`
const all = ['rules', 'F1', 'F1/R1', 'R4', 'F2', 'F2/R1', 'later-work']

let root: string
let client: Client
let next = 0

beforeAll(async () => {
	root = mkdtempSync(join(tmpdir(), 'ail-other-'))
	for (const [file, text] of Object.entries({
		'rules.md': rules,
		'my rules.md': rules,
		'plain.md': '# Plain\n\n- **R1** One.\n',
		'work/here.md': '',
	})) {
		mkdirSync(dirname(join(root, file)), { recursive: true })
		writeFileSync(join(root, file), text)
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
	return { text, path, items }
}
const labels = async (written: string) => (await ask(written)).items.map((item) => item.label)

function accept(text: string, item: CompletionItem) {
	const lines = text.split(/(?<=\r\n|\n)/)
	const offset = ({ line, character }: { line: number; character: number }) =>
		lines.slice(0, line).join('').length + character
	const { range, newText } = item.textEdit as TextEdit
	return text.slice(0, offset(range.start)) + newText + text.slice(offset(range.end))
}

function problems(text: string, path: string) {
	const lookup = fileLookup(() => undefined)
	const found = checkInstructionFile(text, path, lookup)
	return found.optedIn ? [...found.failing, ...found.warnings].map(({ code }) => code) : ['not-opted-in']
}

const front = (lines: string) => `---\nmetadata:\n  ail: "0.1"\n${lines}\n---\n\n# T\n`

const places: [string, string][] = [
	['depends of the file', '<!-- ail 0.1; depends: ../rules.md#§ -->\n\n# T\n'],
	['depends of a section', '<!-- ail 0.1 -->\n\n## N\n\n<!-- ail depends: ../plain.md, ../rules.md#§ -->\n'],
	['depends of an entry', '<!-- ail 0.1 -->\n\n- **R9** a\n  <!-- ail depends: ../rules.md#§ -->\n'],
	['a comment that is open', '<!-- ail 0.1 -->\n\n## N\n\n<!-- ail depends: ../rules.md#§'],
	['an open comment an editor paired', '<!-- ail 0.1 -->\n\n## N\n\n<!-- ail depends: ../rules.md#§>\n'],
	[
		'an open comment above another',
		'<!-- ail 0.1 -->\n\n## N\n\n<!-- ail depends: ../rules.md#§\n\n## M\n\n<!-- ail depends: #N -->\n'.replace(
			'#N',
			'../rules.md',
		),
	],
	['a group', '<!-- ail 0.1; depends: ../rules.md#{§} -->\n\n# T\n'],
	['an open group', '<!-- ail 0.1; depends: ../rules.md#{§ -->\n\n# T\n'],
	['extends', '<!-- ail 0.1; extends: ../rules.md#§ -->\n\n# T\n'],
	['a short key', '<!-- ail 0.1; imports.r: ../rules.md -->\n\nSee [r#§]\n'],
	['a path with a space', '<!-- ail 0.1; depends: ../my rules.md#§ -->\n\n# T\n'],
	['a mention', '<!-- ail 0.1 -->\n\nSee [../rules.md#§] there.\n'],
	['an open mention', '<!-- ail 0.1 -->\n\nSee [../rules.md#§ there.\n'],
	['an open group in a mention', '<!-- ail 0.1 -->\n\nSee [../rules.md#{§\n'],
	['ail.depends', front('  ail.depends: ../rules.md#§')],
	['ail.depends, in quotes', front('  ail.depends: "../rules.md#§"')],
	['ail.depends, in an open quote', front('  ail.depends: "../rules.md#§')],
	['ail.depends, a list', front('  ail.depends:\n    - ../plain.md\n    - ../rules.md#§')],
	['ail.depends, an open flow list', front('  ail.depends: [../plain.md, ../rules.md#§')],
	['ail.extends', front('  ail.extends: ../rules.md#§')],
]

it.each(places)('suggests the ids of the other file in %s, each one the check accepts', async (_, written) => {
	for (const ends of ['\n', '\r\n']) {
		const found = await ask(written.replace(/\n/g, ends))
		expect(found.items.map((item) => item.label)).toEqual(all)
		for (const item of found.items) {
			const text = accept(found.text, item)
			expect({ text, problems: problems(text, found.path) }).toEqual({ text, problems: [] })
		}
	}
})

it('shows what each id is, and replaces the one being typed', async () => {
	const { text, items } = await ask('<!-- ail 0.1; depends: ../rules.md#R§9 -->\n\n# T\n')
	expect(items.map(({ detail }) => detail)).toContain('The report is a CSV file.')
	const r4 = items.find(({ label }) => label === 'R4') as CompletionItem
	expect(accept(text, r4)).toBe('<!-- ail 0.1; depends: ../rules.md#R4 -->\n\n# T\n')
})

it('leaves out an id the same `depends` has', async () => {
	const rest = all.filter((id) => id !== 'R4')
	expect(await labels('<!-- ail 0.1; depends: ../rules.md#R4, ../rules.md#§ -->\n')).toEqual(rest)
	expect(await labels('<!-- ail 0.1; depends: ../rules.md#{R4, § -->\n')).toEqual(rest)
	expect(await labels('<!-- ail 0.1; depends: ../rules.md#R4 -->\n\nSee [../rules.md#§]\n')).toEqual(all)
})

it('suggests what an open file declares before it is saved', async () => {
	const uri = client.uriOf(join(root, 'rules.md'))
	await client.open(uri, `${rules}\n- **R7** Not saved.\n`)
	expect(await labels('<!-- ail 0.1; depends: ../rules.md#§ -->\n')).toEqual([...all, 'R7'])
	await client.close(uri)
	expect(await labels('<!-- ail 0.1; depends: ../rules.md#§ -->\n')).toEqual(all)
})

it.each([
	['a file that does not opt in', '<!-- ail depends: ../rules.md#§ -->\n\n[../rules.md#]\n'],
	['a target that does not opt in', '<!-- ail 0.1; depends: ../plain.md#§ -->\n'],
	['a target that is not there', '<!-- ail 0.1; depends: ../nowhere.md#§ -->\n'],
	['a code block', '<!-- ail 0.1 -->\n\n```\n<!-- ail depends: ../rules.md#§ -->\n```\n'],
	['a code span', '<!-- ail 0.1 -->\n\nWrite `[../rules.md#§]` there.\n'],
	['plain text', '<!-- ail 0.1 -->\n\nSee ../rules.md#§ there.\n'],
	['a key that takes no target', '<!-- ail 0.1 -->\n\n## N\n\n<!-- ail from: ../rules.md#§ -->\n'],
	['a URL', '<!-- ail 0.1; depends: https://a.b/rules.md#§ -->\n'],
	['a reference', '<!-- ail 0.1; depends: ref:rules#§ -->\n'],
])('suggests nothing in %s', async (_, written) => {
	expect(await labels(written)).toEqual([])
})
