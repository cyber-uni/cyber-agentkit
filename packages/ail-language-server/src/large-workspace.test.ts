import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { type Client, startClient } from './client.fixture.js'
import { createWorkspace } from './workspace.js'

const count = 900
const name = (file: number) => join('docs', `part-${file % 30}`, `rules-${file}.md`)

/** About 7 KB, with 24 rules that each cite one of this file and one of the next. */
function rules(file: number) {
	const next = (file + 30) % count
	const rule = (at: number) =>
		`- **R${at}** (derived) The report of part ${at} is written before the next one starts, as [#R${(at % 24) + 1}] asks.\n\n  It keeps the order of the ones before it, and says which of them it read, so a reader can tell.\n  <!-- ail from: interview; depends: rules-${next}.md#R${at} -->\n`
	const section = (at: number) =>
		`## **F${at}** — Part ${at}\n\n${Array.from({ length: 6 }, (_, i) => rule(at * 6 + i - 5)).join('\n')}`
	return `<!-- ail 0.1 -->\n\n# Rules ${file}\n\n${[1, 2, 3, 4].map(section).join('\n')}`
}

let root: string
let client: Client | undefined

beforeAll(() => {
	root = mkdtempSync(join(tmpdir(), 'ail-large-'))
	for (let i = 0; i < 30; i++) mkdirSync(join(root, 'docs', `part-${i}`), { recursive: true })
	for (let i = 0; i < count; i++) writeFileSync(join(root, name(i)), rules(i))
	execFileSync('git', ['init', '-q', root])
})
afterAll(async () => {
	await client?.stop()
	rmSync(root, { recursive: true, force: true })
})

it('indexes 900 files without a long pause', { timeout: 120_000 }, async () => {
	const workspace = createWorkspace((error) => {
		throw error
	})
	let pause = 0
	let last = performance.now()
	const timer = setInterval(() => {
		pause = Math.max(pause, performance.now() - last)
		last = performance.now()
	}, 1)
	const started = performance.now()
	workspace.setFolders([root])
	const index = await workspace.settled()
	const built = performance.now() - started
	clearInterval(timer)
	const asked = performance.now()
	const r4 = index.find(join(root, name(31)), 'R4')?.idPath as string
	const cited = index.citationsOf(join(root, name(31)), r4)
	const answered = performance.now() - asked
	console.log(
		`${count} files of ${rules(0).length} characters: built in ${Math.round(built)} ms, longest pause ${Math.round(pause)} ms, one answer ${answered.toFixed(1)} ms`,
	)
	expect(index.files()).toHaveLength(count)
	expect(cited).toHaveLength(2)
	expect(pause).toBeLessThan(1000)
})

it('answers what is typed while it builds', { timeout: 120_000 }, async () => {
	client = await startClient(root)
	const uri = client.uriOf(join(root, name(0)))
	const text = `${rules(0)}\nSee [#`
	const lines = text.split('\n')
	await client.open(uri, text)
	const waits: number[] = []
	for (let i = 0; i < 20; i++) {
		await client.change(uri, `${text}${' '.repeat(i % 2)}`)
		const asked = performance.now()
		const items = await client.complete(uri, lines.length - 1, (lines.at(-1) as string).length)
		waits.push(performance.now() - asked)
		expect(items).toHaveLength(29)
	}
	const longest = Math.max(...waits.slice(1))
	console.log(`while indexing: completion answers in ${Math.round(longest)} ms at most, after the first`)
	expect(longest).toBeLessThan(2000)
})

it('renames an id that every file could name', { timeout: 120_000 }, async () => {
	const editor = client as Client
	const uri = editor.uriOf(join(root, name(31)))
	await editor.open(uri, rules(31))
	const line = rules(31)
		.split('\n')
		.findIndex((one) => one.startsWith('- **R4**'))
	// Waits for the index, so that the rename alone is measured.
	await editor.references(uri, line, 5)
	const asked = performance.now()
	const edit = await editor.rename(uri, line, 5, 'R99')
	const took = performance.now() - asked
	console.log(`${count} files: a rename answers in ${Math.round(took)} ms`)
	expect(edit?.documentChanges).toHaveLength(2)
	expect(took).toBeLessThan(2000)
})
