import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkReferences } from './reference-check.js'
import type { ReferenceLayer } from './reference-layers.js'
import { resolveReference } from './resolve-reference.js'

function layer(tier: ReferenceLayer['tier'], text: string, plugin?: string): ReferenceLayer {
	const dir = mkdtempSync(join(tmpdir(), 'reference-version-'))
	const path = join(dir, 'x.md')
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, text)
	return { tier, dir, ...(plugin ? { plugin } : {}) }
}

const comment = (version: string) => `<!-- ail ${version} -->\n\n## Release\n\n- **R1** Test.\n`
const front = (version: string) => `---\nmetadata:\n  ail: ${version}\n---\n\n## Release\n\n- **R1** Test.\n`
const versionWarnings = (...layers: ReferenceLayer[]) =>
	resolveReference('x', layers).warnings.filter(({ code }) => code === 'unknown-version')

describe('a guide on an AIL version this reader does not know (reference R300)', () => {
	it.each([
		['the opt-in comment', comment('1.0'), '1.0', '`<!-- ail 0.1 -->`'],
		['the front matter', front('"2.0"'), '2.0', '`ail: "0.1"`'],
		['a YAML number', front('0.1'), '0.1', '`ail: "0.1"`'],
	])('load warns for %s, naming the file, the version, and what to write', (_, text, version, fix) => {
		const at = layer('plugin', text, 'acme')
		const [warning, ...rest] = versionWarnings(at)
		expect(rest).toEqual([])
		expect(warning?.message).toContain(join(at.dir, 'x.md'))
		expect(warning?.message).toContain(`"${version}"`)
		expect(warning?.message).toContain(fix)
		expect(resolveReference('x', [at]).content).toContain('- **R1** Test.')
	})

	it('names each such file, the override as well as the one below', () => {
		const below = layer('plugin', comment('1.0'), 'acme')
		const over = layer('repo', '<!-- ail 2.0 -->\n\n## Release\n\n- **R2** Tag.\n')
		const messages = versionWarnings(over, below).map(({ message }) => message)
		expect(messages).toHaveLength(2)
		expect(messages.join('\n')).toMatch(/"1\.0"/)
		expect(messages.join('\n')).toMatch(/"2\.0"/)
		expect(resolveReference('x', [over, below]).content).toContain('- **R2** Tag.')
	})

	it.each([
		['is on 0.1', comment('0.1')],
		['is on 0.1 in front matter', front('"0.1"')],
		['does not opt in', '## Release\n\n- **R1** Test.\n'],
		['only speaks of AIL', '## Release\n\nWrite `<!-- ail 2.0 -->` in no file.\n'],
	])('says nothing of one that %s', (_, text) => {
		expect(versionWarnings(layer('repo', text))).toEqual([])
	})

	it('check reports it and does not fail', () => {
		const [entry] = checkReferences([layer('repo', comment('2.0'))], { names: ['x'] })
		expect(entry?.failures).toEqual([])
		expect(entry?.warnings.map(({ code }) => code)).toContain('unknown-version')
	})

	it('warns for a project section too', () => {
		const root = mkdtempSync(join(tmpdir(), 'reference-version-'))
		const path = join(root, 'app', '.agents', 'references', 'x.md')
		mkdirSync(dirname(path), { recursive: true })
		writeFileSync(path, comment('2.0'))
		const { warnings } = resolveReference('x', {
			layers: [layer('plugin', comment('0.1'), 'acme')],
			root,
			projects: new Map(),
			harnesses: [],
		})
		expect(warnings.filter(({ code }) => code === 'unknown-version').map(({ message }) => message)).toEqual([
			expect.stringContaining('"2.0"'),
		])
	})
})
