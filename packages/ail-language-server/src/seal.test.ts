import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sealInstructionSection, sealInstructionStatement } from 'cyber-agentkit/instruction-language'
import { afterEach, beforeEach, expect, it } from 'vitest'
import type { TextEdit } from 'vscode-languageserver'
import { type Client, startClient } from './client.fixture.js'

const text = `<!-- ail 0.1 -->
# Rules

## **F1** Reports
(decided)

The report is a CSV file.

- **R1** (approved) One.
- **R2** (derived) Two.
- **R3** Three.

## Later work
`
const lineOf = (words: string, of = text) => of.split(/\r\n|\n/).findIndex((one) => one.includes(words))

let root: string
let client: Client
let uri: string
let path: string

beforeEach(async () => {
	root = mkdtempSync(join(realpathSync.native(tmpdir()), 'ail-seal-'))
	path = join(root, 'rules.md')
	writeFileSync(path, text)
	client = await startClient(root)
	uri = client.uriOf(path)
	await client.open(uri, text)
})
afterEach(async () => {
	await client.stop()
	rmSync(root, { recursive: true, force: true })
})

function withEdits(of: string, edits: TextEdit[] = []): string {
	const starts = [0, ...[...of.matchAll(/\r\n|\n/g)].map((one) => one.index + one[0].length)]
	const offset = ({ line, character }: TextEdit['range']['start']) => (starts[line] as number) + character
	return [...edits]
		.sort((a, b) => offset(b.range.start) - offset(a.range.start))
		.reduce(
			(now, { range, newText }) => `${now.slice(0, offset(range.start))}${newText}${now.slice(offset(range.end))}`,
			of,
		)
}
const written = (answer: { status: string } | { text: string }) => ('text' in answer ? answer.text : answer.status)
const at = (line: number, character = 0) => ({ start: { line, character }, end: { line, character } })

it('shows the text a seal covers, and writes what `instruction seal` does', async () => {
	const statement = await client.seal(uri, lineOf('**R1**'), 0, 'Ada 2026-12-24')
	expect(statement).toMatchObject({ name: 'R1', confirms: true, covered: '(approved) One.', from: 'Ada 2026-12-24' })
	expect(withEdits(text, statement?.edits)).toBe(written(sealInstructionStatement(text, path, 'R1', 'Ada 2026-12-24')))
	const section = await client.seal(uri, lineOf('CSV'), 0, 'Ada 2026-12-24')
	expect(section).toMatchObject({ name: 'F1', kind: 'section', confirms: true })
	expect(section?.covered).toContain('The report is a CSV file.')
	expect(withEdits(text, section?.edits)).toBe(written(sealInstructionSection(text, path, 'F1', 'Ada 2026-12-24')))
	// It only answers; the file and the open text are as they were.
	expect(readFileSync(path, 'utf8')).toBe(text)
})

it('asks who confirmed a settled text, where a sourced one came from, and nothing of any other', async () => {
	expect(await client.seal(uri, lineOf('**R1**'))).toMatchObject({ confirms: true, ask: 'who' })
	expect(await client.seal(uri, lineOf('**R2**'))).toMatchObject({ confirms: false, ask: 'source' })
	const plain = await client.seal(uri, lineOf('**R3**'))
	expect(plain).toMatchObject({ confirms: false })
	expect(plain).not.toHaveProperty('ask')
})

it('asks again, starting from the old answer, when the sealed text has changed', async () => {
	const sealed = written(sealInstructionStatement(text, path, 'R1', 'Ada 2026-12-24'))
	await client.change(uri, sealed)
	const same = await client.seal(uri, lineOf('**R1**', sealed))
	expect(same).toMatchObject({ edits: [] })
	expect(same).not.toHaveProperty('ask')
	await client.change(uri, sealed.replace('One.', 'One more.'))
	expect(await client.seal(uri, lineOf('**R1**', sealed))).toMatchObject({
		ask: 'who',
		from: 'Ada 2026-12-24',
		covered: '(approved) One more.',
		version: 3,
	})
})

it.each([
	['Later work', undefined, 'has no state of its own'],
	['ail 0.1', undefined, 'no statement or section'],
	['**R1**', 'a --> b', 'cannot be written as `from`'],
])('says why it cannot seal at %s', async (words, from, why) => {
	await expect(client.seal(uri, lineOf(words), 0, from)).rejects.toThrow(why)
})

it('keeps Windows line endings', async () => {
	const windows = text.replaceAll('\n', '\r\n')
	await client.change(uri, windows)
	const preview = await client.seal(uri, lineOf('**R1**'), 0, 'Ada')
	expect(withEdits(windows, preview?.edits)).toBe(written(sealInstructionStatement(windows, path, 'R1', 'Ada')))
})

it('offers a seal on the two problems it fixes, as a command that asks, never for a whole file', async () => {
	const diagnostics = await client.diagnosticsAfter(0, uri)
	const shown = async (line: number) =>
		(
			await client.actions(
				uri,
				at(line),
				diagnostics.filter((one) => one.range.start.line === line),
			)
		)?.map(({ title, kind, edit, isPreferred, command, diagnostics }) => {
			expect(edit).toBeUndefined()
			expect(isPreferred).toBeUndefined()
			expect(command).toMatchObject({ command: 'ail.seal', arguments: [uri, { line, character: 0 }] })
			return [title, kind, diagnostics?.[0]?.code]
		})
	expect((await shown(lineOf('**F1**')))?.sort()).toEqual([
		['Record who gave F1, and seal it…', 'quickfix', 'unrecorded-source'],
		['Seal F1…', 'quickfix', 'unsealed-section'],
	])
	expect(await shown(lineOf('**R1**'))).toEqual([['Record who gave R1, and seal it…', 'quickfix', 'unrecorded-source']])
	expect(await client.actions(uri, at(0), diagnostics, ['source.fixAll'])).toEqual([])
})

it('offers a seal on an id, and not once it is sealed', async () => {
	const line = lineOf('**R3**')
	expect(await client.actions(uri, at(line, 5))).toMatchObject([{ title: 'Seal R3…', kind: 'refactor.rewrite' }])
	expect(await client.actions(uri, at(line, 12))).toEqual([])
	expect(await client.actions(uri, at(lineOf('Later work'), 5))).toEqual([])
	await client.change(uri, written(sealInstructionStatement(text, path, 'R3')))
	expect(await client.actions(uri, at(line, 5))).toEqual([])
})

it('offers nothing in a file that does not opt in, and no action to an editor without the command', async () => {
	expect(await client.optsIn(uri)).toBe(true)
	const plain = text.replace('<!-- ail 0.1 -->', '')
	await client.change(uri, plain)
	expect(await client.optsIn(uri)).toBe(false)
	expect(await client.seal(uri, lineOf('**R1**'))).toBeNull()
	expect(await client.actions(uri, at(lineOf('**R1**'), 5))).toEqual([])
	await client.stop()
	client = await startClient(root, undefined, true, false)
	expect(client.capabilities.codeActionProvider).toBeUndefined()
})

it('seals in a document that is not saved yet', async () => {
	await client.open('untitled:Untitled-1', text)
	expect(await client.seal('untitled:Untitled-1', lineOf('**R1**'))).toMatchObject({ covered: '(approved) One.' })
})
