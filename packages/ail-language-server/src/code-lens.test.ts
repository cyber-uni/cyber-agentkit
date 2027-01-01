import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { FileChangeType, type Location } from 'vscode-languageserver'
import { type Client, startClient } from './client.fixture.js'

const rules = `<!-- ail 0.1 -->

# Rules

## **F1** Reports

- **R1** One.
- **R4** The report is a CSV file, as [#R1] asks.

## Later work
`
const guide =
	'<!-- ail 0.1 -->\n\n# Guide\n\n<!-- ail depends: ../rules.md#R4 -->\n\nRead [../rules.md#R4] and [../rules.md#R1].\n'

let root: string
let client: Client
let uri: string
const at = (path: string) => join(root, path)

beforeEach(async () => {
	root = mkdtempSync(join(realpathSync.native(tmpdir()), 'ail-lens-'))
	mkdirSync(at('docs'))
	writeFileSync(at('rules.md'), rules)
	writeFileSync(at('docs/guide.md'), guide)
	client = await startClient(root)
	uri = client.uriOf(at('rules.md'))
})
afterEach(async () => {
	await client.stop()
	rmSync(root, { recursive: true, force: true })
})

/** Each line as `<the id it is above>: <title>`, whose number is checked against the list it opens. */
async function shown(text = rules) {
	const lenses = await client.lenses(uri)
	return lenses?.map(({ range, command }) => {
		const id = text.split('\n')[range.start.line]?.slice(range.start.character, range.end.character)
		const places = (command?.arguments?.[2] ?? []) as Location[]
		expect(command?.title).toBe(places.length === 1 ? '1 reference' : `${places.length} references`)
		expect(command?.command).toBe(places.length === 0 ? '' : 'ail.showReferences')
		return `${id}: ${command?.title}`
	})
}

it('counts the places that cite each id across the workspace, and lists them', async () => {
	await client.open(uri, rules)
	expect(await shown()).toEqual(['F1: 0 references', 'R1: 2 references', 'R4: 2 references'])
	const r4 = (await client.lenses(uri))?.[2]
	const guideUri = client.uriOf(at('docs/guide.md'))
	expect(r4?.command?.arguments).toEqual([
		uri,
		{ line: 7, character: 4 },
		[
			{ uri: guideUri, range: { start: { line: 4, character: 18 }, end: { line: 4, character: 32 } } },
			{ uri: guideUri, range: { start: { line: 6, character: 6 }, end: { line: 6, character: 20 } } },
		],
	])
})

it('follows a citation typed in another file, and asks the editor to read the lines again', async () => {
	await client.open(uri, rules)
	const other = client.uriOf(at('docs/other.md'))
	await client.open(other, '<!-- ail 0.1 -->\n')
	await shown()
	const seen = client.refreshes()
	await client.change(other, '<!-- ail 0.1; depends: ../rules.md#F1, ../rules.md#later-work -->\n')
	await client.refreshedAfter(seen)
	expect(await shown()).toEqual([
		'F1: 1 reference',
		'R1: 2 references',
		'R4: 2 references',
		// A heading with no id of its own shows a line once it is cited.
		'Later work: 1 reference',
	])
})

it('follows a file added and deleted on disk, which it asks the editor to watch', async () => {
	await client.open(uri, rules)
	await shown()
	expect(client.registered.map(({ method }) => method)).toEqual(['workspace/didChangeWatchedFiles'])
	const more = { uri: client.uriOf(at('docs/more.md')) }
	writeFileSync(at('docs/more.md'), guide)
	let seen = client.refreshes()
	await client.changedOnDisk([{ ...more, type: FileChangeType.Created }])
	await client.refreshedAfter(seen)
	expect(await shown()).toEqual(['F1: 0 references', 'R1: 3 references', 'R4: 4 references'])
	rmSync(at('docs/more.md'))
	seen = client.refreshes()
	await client.changedOnDisk([{ ...more, type: FileChangeType.Deleted }])
	await client.refreshedAfter(seen)
	expect(await shown()).toEqual(['F1: 0 references', 'R1: 2 references', 'R4: 2 references'])
})

it('counts one place once, where a file writes two citations that only their line tells', async () => {
	writeFileSync(
		at('docs/guide.md'),
		'---\nmetadata:\n  ail: "0.1"\n  ail.depends: ["..\\u002Frules.md#R4", "..\\u002Frules.md#F1/R4"]\n---\n',
	)
	await client.open(uri, rules)
	expect(await shown()).toEqual(['F1: 0 references', 'R1: 1 reference', 'R4: 1 reference'])
})

it('shows none in a file that does not opt in', async () => {
	const plain = rules.replace('<!-- ail 0.1 -->', '')
	await client.open(uri, plain)
	expect(await client.lenses(uri)).toBeNull()
	await client.change(uri, rules)
	expect(await shown()).toHaveLength(3)
})
