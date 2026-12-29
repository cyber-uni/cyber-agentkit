import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkInstructionFile, statementStates } from 'cyber-agentkit/instruction-language'
import { afterAll, beforeAll, expect, it } from 'vitest'
import type { CompletionItem, TextEdit } from 'vscode-languageserver'
import { type Client, startClient } from './client.fixture.js'

let root: string
let client: Client
let next = 0

beforeAll(async () => {
	root = mkdtempSync(join(tmpdir(), 'ail-completion-'))
	client = await startClient(root)
})
afterAll(async () => {
	await client.stop()
	rmSync(root, { recursive: true, force: true })
})

/** `§` marks where the cursor is. The document is open and never saved. */
async function ask(written: string, name?: string) {
	const at = written.indexOf('§')
	const text = written.slice(0, at) + written.slice(at + 1)
	const lines = written.slice(0, at).split(/\r\n|\r|\n/)
	const path = join(root, name ?? `doc-${++next}.md`)
	const uri = client.uriOf(path)
	await client.open(uri, text)
	const items = await client.complete(uri, lines.length - 1, (lines.at(-1) as string).length)
	await client.close(uri)
	// An editor hides a suggestion whose `filterText` does not match what is typed in its range, marks included.
	for (const item of items) {
		const { start } = (item.textEdit as TextEdit).range
		const marks = (lines.at(-1) as string).slice(start.character).replace(/[A-Za-z0-9-]*$/, '')
		expect((item.filterText ?? item.label).startsWith(marks)).toBe(true)
	}
	return { text, path, items }
}

const labels = (items: CompletionItem[]) => items.map((item) => item.label)

/** The text once the editor has taken a suggestion, with each tab stop left at what it offers. */
function accept(text: string, item: CompletionItem) {
	const lines = text.split(/(?<=\r\n|\n)/)
	const offset = ({ line, character }: { line: number; character: number }) =>
		lines.slice(0, line).join('').length + character
	const edits = [item.textEdit as TextEdit, ...(item.additionalTextEdits ?? [])]
		.map(({ range, newText }) => ({ start: offset(range.start), end: offset(range.end), newText }))
		.sort((a, b) => b.start - a.start)
	return edits.reduce((out, { start, end, newText }) => {
		const plain =
			item.insertTextFormat === 2
				? newText.replace(
						/\$\{\d+\|([^,|]*)[^}]*\|\}|\$\{\d+:([^}]*)\}|\$\d+/g,
						(_, choice, held) => choice ?? held ?? '',
					)
				: newText
		return out.slice(0, start) + plain + out.slice(end)
	}, text)
}

/** What the check that underlines mistakes reports. */
function problems(text: string, path: string) {
	const found = checkInstructionFile(text, path)
	return found.optedIn
		? [...found.failing, ...found.warnings].map(({ code, line }) => `${line} ${code}`)
		: ['not-opted-in']
}

/** Every suggestion, once taken, adds no problem the text did not have before the cursor's line was typed. */
async function accepted(written: string, name?: string) {
	const found = await ask(written, name)
	expect(found.items.length).toBeGreaterThan(0)
	return found.items.map((item) => {
		const text = accept(found.text, item)
		expect({ label: item.label, text, problems: problems(text, found.path) }).toEqual({
			label: item.label,
			text,
			problems: [],
		})
		return text
	})
}

const doc = `<!-- ail 0.1 -->

# Spec

## Commit discipline

Commit each unit.

## **UC2** Import a report

- **R1** The file name holds the date.
- **R2** (assumed) An empty report still writes a file.

**R3** Never push to main.
`

it('offers the ids of the file after [#, each with its heading or first words', async () => {
	const { items } = await ask(`${doc}\nSee [#§\n`)
	expect(items.map(({ label, detail }) => [label, detail])).toEqual([
		['spec', 'Spec'],
		['commit-discipline', 'Commit discipline'],
		['UC2', '**UC2** Import a report'],
		['R1', 'The file name holds the date.'],
		['R2', 'An empty report still writes a file.'],
		['R3', 'Never push to main.'],
	])
	await accepted(`${doc}\nSee [#§\n`)
})

it('completes a half typed or paired mention, and one of a group', async () => {
	expect((await accepted(`${doc}\nSee [#R§\n`))[3]).toContain('See [#R1]\n')
	expect((await accepted(`${doc}\nSee [#§] now.\n`))[3]).toContain('See [#R1] now.\n')
	expect((await accepted(`${doc}\n- Follow [#{R1, §\n`))[4]).toContain('[#{R1, R2}]\n')
	await accepted(`${doc}\n| Rule |\n| --- |\n| [#§ |\n`)
})

it('writes the longer address when an id is not unique', async () => {
	const { items } = await ask('<!-- ail 0.1 -->\n\n## A\n\n- **R1** a\n\n## B\n\n- **R1** b\n\n[#§\n')
	expect(labels(items)).toEqual(['a', 'a/R1', 'b', 'b/R1'])
})

it('offers ids after # in depends', async () => {
	const comment = `${doc}\n## Releases\n\n<!-- ail depends: #§ -->\n`
	expect(labels((await ask(comment)).items)).not.toContain('releases')
	await accepted(comment)
	await accepted(`${doc}\n## Releases\n\n<!-- ail depends: #R1, #§`)
	await accepted(`${doc}\n## Releases\n\n<!-- ail depends: #{R1, §} -->\n`)
	expect(labels((await ask(`${doc}\n## Releases\n\n<!-- ail depends: #R1, #§ -->\n`)).items)).not.toContain('R1')
})

it.each([
	['unquoted', 'ail.depends: #§'],
	['quoted', 'ail.depends: "#§"'],
	['after another', 'ail.depends: rules.md, #§'],
	['unclosed', 'ail.depends: "#§'],
])('offers ids after # in ail.depends, %s', async (_, line) => {
	const text = `---\nmetadata:\n  ail: "0.1"\n  ${line}\n---\n\n## One\n\nText.\n`
	const found = await ask(text)
	expect(labels(found.items)).toEqual(['one'])
	const after = accept(found.text, found.items[0] as CompletionItem)
	const edges = checkInstructionFile(after, found.path)
	expect(
		edges.optedIn && edges.failing.filter(({ code }) => code !== 'unresolved-edge' || !after.includes('rules.md')),
	).toEqual([])
	expect(after).toContain('#one"')
})

it('offers the keys that are valid where the comment stands', async () => {
	const at = async (written: string, name?: string) => labels((await ask(written, name)).items)
	expect(await at('<!-- ail 0.1; § -->\n\n# T\n')).toEqual(['depends', 'extends', 'imports.', 'implements.'])
	expect(await at(`${doc}\n## New\n\n<!-- ail § -->\n`)).toEqual(['depends', 'from', 'remove'])
	expect(await at(`${doc}\n## New\n\n<!-- ail §`, 'AGENTS.md')).toEqual(['depends', 'plugin', 'from', 'remove'])
	expect(await at(`${doc}\n## New\n\n<!-- ail § -->\n\n(approved)\n`)).toEqual(['depends', 'seal', 'from', 'remove'])
	expect(await at(`${doc}\n- **R4** (assumed) x\n  <!-- ail § -->\n`)).toEqual(['depends', 'seal', 'from', 'over'])
	expect(await at(`${doc}\nPlain paragraph.\n<!-- ail § -->\n`)).toEqual(['depends', 'from'])
	expect(await at(`${doc}\n## New\n\n<!-- ail remove: #R2; § -->\n`)).toContain('over')
	expect(await at(`${doc}\n## New\n\n<!-- ail depends: #R1; § -->\n`)).not.toContain('depends')
})

it.each([
	['the opt-in comment', '<!-- ail 0.1; § -->\n\n# T\n\n## One\n\ntext\n'],
	['a heading', `${doc}\n## New\n\n<!-- ail § -->\n`],
	['a half typed key', `${doc}\n## New\n\n<!-- ail dep§ -->\n`],
	['an open comment', `${doc}\n## New\n\n<!-- ail §`],
	['a key before another', `${doc}\n## New\n\n<!-- ail § depends: #R1 -->\n`],
	['a statement', `${doc}\n- **R4** (assumed) x\n  <!-- ail § -->\n`],
	['a plugin section', `${doc}\n## New\n\n<!-- ail § -->\n`],
])('every key taken in %s passes the check', async (where, written) => {
	await accepted(written, where === 'a plugin section' ? 'AGENTS.md' : undefined)
})

it('writes the seal the check computes for a settled section', async () => {
	const found = await ask(`${doc}\n## New\n\n<!-- ail § from: me -->\n\n(approved)\n\nText.\n`)
	const before = problems(found.text.replace('<!-- ail  from: me -->', '<!-- ail from: me -->'), found.path)
	expect(before.map((one) => one.split(' ')[1])).toEqual(['unsealed-section'])
	for (const item of found.items) {
		const left = problems(accept(found.text, item), found.path).map((one) => one.split(' ')[1])
		expect({ label: item.label, left }).toEqual({
			label: item.label,
			left: item.label === 'seal' ? [] : ['unsealed-section'],
		})
	}
	expect(labels(found.items)).toContain('seal')
})

it('completes beside a seal that names a tool key', async () => {
	const written = `${doc}\n- **R4** (assumed) x\n  <!-- ail seal: 00000000 sdd.grade; sdd.grade: beta; § -->\n`
	expect(labels((await ask(written)).items)).toEqual(['depends', 'from', 'over'])
})

it('keeps the punctuation around the id it replaces', async () => {
	expect((await accepted(`${doc}\nSee [#R§1].\n`))[3]).toContain('See [#R1].\n')
	expect((await accepted(`${doc}\nSee [#§.\n`))[3]).toContain('See [#R1].\n')
	expect((await accepted(`${doc}\n## New\n\n<!-- ail depends: #§-->\n`))[3]).toContain('depends: #R1-->')
})

it('offers the ail keys in front matter', async () => {
	const written = '---\nmetadata:\n  ail: "0.1"\n  §\n---\n\n## One\n\nText.\n'
	expect(labels((await ask(written)).items)).toEqual(['ail.depends', 'ail.extends', 'ail.imports.', 'ail.implements.'])
	await accepted(written)
	await accepted('---\nmetadata:\n  ail: "0.1"\n  ail.dep§\n---\n\n# T\n')
	expect((await ask('---\nmetadata:\n  ail: "0.1"\n§\n---\n\n# T\n')).items).toEqual([])
	expect((await ask('---\nmetadata:\n  ail: "0.1"\nname: x\n  §\n---\n')).items).toEqual([])
})

it('offers the states after a labelled entry, each with what the check then asks for', async () => {
	const { items } = await ask(`${doc}\n- **R4** §\n`)
	expect(labels(items)).toEqual(statementStates.map((state) => `(${state})`))
	for (const written of [
		`${doc}\n- **R4** §\n`,
		`${doc}\n- **R4** (§) Text.\n`,
		`${doc}\n- **R4** (der§ Text.\n`,
		`${doc}\n**R4** § Text\nover two lines.\n`,
		`${doc}\n- **R4** § Text.\n  - nested\n`,
		`${doc}\n- **R4** § Text.\n  <!-- ail depends: #R1 -->\n`,
		`${doc}\n- **R4** § Text.\n  <!-- ail from: me -->\n`,
		`${doc}\n- Outer\n  - **R4** §\n`,
	])
		await accepted(written)
})

it('reads Windows line endings, and keeps them', async () => {
	const windows = (text: string) => text.replace(/\n/g, '\r\n')
	for (const written of [`${doc}\nSee [#§\n`, `${doc}\n## New\n\n<!-- ail § -->\n`, `${doc}\n- **R4** § Text.\n`])
		for (const text of await accepted(windows(written))) expect(text.replace(/\r\n/g, '')).not.toContain('\n')
})

it.each([
	['a fenced block', '```\n[#§\n```\n'],
	['a fenced comment', '```\n<!-- ail § -->\n```\n'],
	['a fenced entry', '```\n- **R4** §\n```\n'],
	['an indented block', 'Text.\n\n    [#§\n'],
	['a code span', 'See `[#§` here.\n'],
	['a heading', '## See [#§\n'],
	['a comment of another tool', '<!-- toc: [#§ -->\n'],
	['plain text', 'Text #§\n'],
	['another file', 'See [a.md#§\n'],
	['the depends of another file', '## N\n\n<!-- ail depends: a.md#§ -->\n'],
])('offers nothing in %s', async (_, tail) => {
	expect((await ask(`${doc}\n${tail}`)).items).toEqual([])
})

it.each([
	['a mention', '# T\n\n- **R1** a\n\n[#§\n'],
	['a comment', '# T\n\n<!-- ail § -->\n'],
	['a state', '# T\n\n- **R1** §\n'],
	['front matter', '---\nmetadata:\n  §\n---\n'],
	['depends', '# T\n\n<!-- ail depends: #§ -->\n'],
])('offers nothing for %s in a file that does not opt in', async (_, written) => {
	expect((await ask(written)).items).toEqual([])
})

it('still suggests after a `<!--` that opens no comment', async () => {
	expect((await accepted(`${doc}\nWrite \`<!-- ail\` to start, then see [#§\n`))[3]).toContain('see [#R1]')
})

it('takes the `>` an editor paired with the `<` of an open comment', async () => {
	for (const written of [`${doc}\n## New\n\n<!-- ail §>\n`, `${doc}\n## New\n\n<!-- ail depends: #§>\n`])
		for (const text of await accepted(written)) expect(text).toMatch(/ -->\n$/)
})

it('writes plain text for an editor that reads no snippets', async () => {
	const plain = await startClient(root, undefined, false)
	const uri = plain.uriOf(join(root, 'plain.md'))
	await plain.open(uri, `${doc}\n## New\n\n<!-- ail  -->\n`)
	const items = await plain.complete(uri, doc.split('\n').length + 2, 9)
	expect(items.map((item) => [(item.textEdit as TextEdit).newText, item.insertTextFormat])).toContainEqual([
		'depends: #spec',
		1,
	])
	await plain.stop()
})
