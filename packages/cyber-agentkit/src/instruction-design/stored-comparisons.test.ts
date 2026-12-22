import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand } from './instruction.command.js'
import { type CompareResult, compareResultsFolder, saveCompare } from './instruction-compare.js'
import { comparisonName, readWording, textHash, type Wording } from './wording.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'stored-comparisons-'))
	mkdirSync(join(root, '.git'))
})
afterEach(() => {
	rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
})

const write = (name: string, text: string) => {
	mkdirSync(dirname(join(root, name)), { recursive: true })
	writeFileSync(join(root, name), text)
	return join(root, name)
}

const agents = `<!-- ail 1.0 -->
# Agents

## Delegation
<!-- ail id: delegation; depends: #style -->

Delegate the routine work.

### Sizing
<!-- ail id: sizing -->

Size the job.

## Style
<!-- ail id: style -->

Write plainly.

## Alone
<!-- ail id: alone -->

Nothing here.

## Review
<!-- ail id: demo:review -->

Review the work.
`

/** Saves a comparison of two wordings as `instruction compare` run from the root does, under the name it gives it. */
function compared(a: string, b: string, winner: CompareResult['winner'] = 'A', name?: string) {
	const [A, B] = [a, b].map((source) => readWording(source, root) as Wording) as [Wording, Wording]
	const measured = (wording: Wording) => ({ source: wording.source, sha256: textHash(wording.text) })
	const under = name ?? comparisonName(A)
	saveCompare(compareResultsFolder(root, under), {
		version: 1,
		instruction: under,
		at: '2026-12-20T10:00:00.000Z',
		winner,
		wordings: { A: measured(A), B: measured(B) },
	} as CompareResult)
}

async function explain(...args: string[]): Promise<string> {
	stdout.mockClear()
	await cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' })
		.command(createInstructionCommand({ installedPlugins: async () => [] }))
		.parse(['node', 'cyber-agentkit', 'instruction', 'explain', ...args])
	return stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
}

/** The lines each entry says of stored comparisons, by the entry's name. */
async function comparisonLines(file: string): Promise<Record<string, string[]>> {
	const out: Record<string, string[]> = {}
	let entry = ''
	for (const line of (await explain(file)).split('\n')) {
		if (/^\S.* \(.*\)$/.test(line)) entry = line.replace(/ \(.*$/, '')
		else if (line.startsWith('  stored comparisons')) out[entry] = [...(out[entry] ?? []), line.trim()]
	}
	return out
}

const stale = 'stored comparisons of this file it would make stale:'

describe('instruction explain: the stored comparisons a change would make stale (instruction-explain R45)', () => {
	it('E39: names the result of a section for it, its subsection, and a section it depends on, and says none for the rest', async () => {
		const file = write('AGENTS.md', agents)
		write('drafts/delegation.md', 'Delegate more.\n')
		compared('AGENTS.md#delegation', 'drafts/delegation.md', 'B')
		compared('AGENTS.md#demo:review', 'drafts/delegation.md')
		const own = 'delegation (winner B, saved 2026-12-20T10:00:00.000Z)'
		expect(await comparisonLines(file)).toEqual({
			'AGENTS.md': [`${stale} none`],
			'AGENTS.md#delegation': [`${stale} ${own}`],
			'AGENTS.md#delegation/sizing': [`${stale} ${own}`],
			'AGENTS.md#style': [
				`${stale} delegation (winner B, saved 2026-12-20T10:00:00.000Z, measures AGENTS.md#delegation, which depends on this)`,
			],
			'AGENTS.md#alone': [`${stale} none`],
			// A plugin's section is named with its namespace, and its results are under the plugin's own folder.
			'AGENTS.md#demo:review': [`${stale} @demo/review (winner A, saved 2026-12-20T10:00:00.000Z)`],
		})
		const data = JSON.parse(await explain(file, '--section', 'style', '--format', 'json'))
		expect(data.sections[0].comparisons).toEqual([
			{
				name: 'delegation',
				at: '2026-12-20T10:00:00.000Z',
				winner: 'B',
				wordings: { A: 'AGENTS.md#delegation', B: 'drafts/delegation.md' },
				through: ['AGENTS.md#delegation'],
			},
		])
	})

	it('E39: finds a result by the text it measured, under any name, and one of the whole file for every section', async () => {
		const file = write('AGENTS.md', agents)
		write('draft.md', 'Other.\n')
		compared('draft.md', 'AGENTS.md#alone', 'tie', 'my-try')
		compared('AGENTS.md', 'draft.md')
		const lines = await comparisonLines(file)
		expect(lines['AGENTS.md#alone']?.[0]).toBe(
			`${stale} agents (winner A, saved 2026-12-20T10:00:00.000Z), my-try (winner tie, saved 2026-12-20T10:00:00.000Z)`,
		)
		expect(lines['AGENTS.md']?.[0]).toBe(`${stale} agents (winner A, saved 2026-12-20T10:00:00.000Z)`)
	})

	it('E39: lists apart a comparison of a wording the file no longer holds', async () => {
		const file = write('AGENTS.md', agents)
		write('draft.md', 'Other.\n')
		compared('AGENTS.md#alone', 'draft.md')
		write('AGENTS.md', agents.replace('Nothing here.', 'Something new.'))
		const lines = await comparisonLines(file)
		expect(lines['AGENTS.md#alone']).toEqual([`${stale} none`, 'stored comparisons already out of date: alone'])
		expect(lines['AGENTS.md#style']).toEqual([`${stale} none`])
	})
})
