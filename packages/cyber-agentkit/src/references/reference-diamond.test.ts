import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ReferenceLayer } from './reference-layers.js'
import { resolveReference } from './resolve-reference.js'

function layer(tier: ReferenceLayer['tier'], documents: Record<string, string>, plugin?: string): ReferenceLayer {
	const dir = mkdtempSync(join(tmpdir(), 'diamond-'))
	for (const [file, content] of Object.entries(documents)) {
		mkdirSync(dirname(join(dir, file)), { recursive: true })
		writeFileSync(join(dir, file), content)
	}
	return plugin === undefined ? { tier, dir } : { tier, dir, plugin }
}

const base = '## Steps\n\nRun the tests.\n'
const sibling = (merge: string, text: string) =>
	`---\nextends: [repobuddy]\nmerge: ${merge}\n---\n\n## Steps\n\n${text}\n`

/** The diamond example on the resolution page: two plugins build on `repobuddy`, each adding to `Steps`. */
function diamond(merge: 'patch' | 'combine', selection: boolean) {
	return resolveReference('commit.message', [
		...(selection ? [layer('repo', { 'commit.message.md': '---\nextends: [house-a, house-b]\n---\n' })] : []),
		layer('plugin', { 'commit.message.md': sibling(merge, 'Tag the commit.') }, 'house-a'),
		layer('plugin', { 'commit.message.md': sibling(merge, 'Sign the commit.') }, 'house-b'),
		layer('plugin', { 'commit.message.md': base }, 'repobuddy'),
	])
}

describe('two plugins that both extend one base', () => {
	it('is ambiguous with no selection, and nothing loads', () => {
		const resolved = diamond('combine', false)
		expect(resolved.status).toBe('ambiguous')
		expect(resolved.code).toBe('reference-ambiguous')
		expect(resolved.content).toBeUndefined()
		expect(resolved.message).toBe('the plugins house-a, house-b, repobuddy hold it, and no extends orders them')
	})

	it('loads with a repo file that only lists both plugins; combine keeps every section text', () => {
		const resolved = diamond('combine', true)
		expect(resolved.status).toBe('found')
		expect(resolved.content).toBe(
			[
				'Where these sections conflict, the later text wins.',
				'',
				'## Steps',
				'',
				'Run the tests.',
				'',
				'Tag the commit.',
				'',
				'Sign the commit.',
				'',
			].join('\n'),
		)
	})

	it('with patch, the later plugin replaces the earlier one', () => {
		const resolved = diamond('patch', true)
		expect(resolved.status).toBe('found')
		expect(resolved.content).toBe('## Steps\n\nSign the commit.\n')
	})
})
