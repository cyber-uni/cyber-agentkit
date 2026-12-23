import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { editFrontmatter } from './create-reference.js'
import { bundledCopy } from './reference-bundle.js'
import { customizeContribution } from './reference-customize.js'
import type { ReferenceLayers } from './reference-layers.js'
import { skillFrontmatter } from './reference-loads.js'
import { resolveReference } from './resolve-reference.js'

const mark = '\uFEFF'
const dirs: string[] = []
afterEach(() => {
	for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

type Files = Record<string, string>

function layersOf(files: Files, marked: boolean): { dir: string; layers: ReferenceLayers } {
	const dir = mkdtempSync(join(tmpdir(), 'byte-order-mark-'))
	dirs.push(dir)
	for (const [file, text] of Object.entries(files)) {
		const path = join(dir, file)
		mkdirSync(dirname(path), { recursive: true })
		writeFileSync(path, marked ? `${mark}${text}` : text)
	}
	return {
		dir,
		layers: {
			layers: [
				{ tier: 'repo', dir: join(dir, 'root/.agents/references') },
				{ tier: 'plugin', dir: join(dir, 'plugin'), plugin: 'a' },
			],
			root: join(dir, 'root'),
			harnesses: [],
		},
	}
}

function composed(files: Files, marked: boolean) {
	const resolved = resolveReference('n', layersOf(files, marked).layers)
	return {
		status: resolved.status,
		content: resolved.content,
		metadata: resolved.metadata,
		projects: resolved.projectSections.map(({ content }) => content),
		warnings: resolved.warnings.map(({ code }) => code),
	}
}

const repo = 'root/.agents/references/n'
const base = '## A\n\nBase.\n\n## B\n\nEnd.\n'

describe('byte order mark (R224)', () => {
	it.each<[string, Files]>([
		['a first heading', { [`${repo}.md`]: '## A\n\nMine.\n', 'plugin/n.md': base }],
		['front matter', { [`${repo}.md`]: '---\nmerge: combine\n---\n\n## A\n\nMine.\n', 'plugin/n.md': base }],
		['one file alone', { 'plugin/n.md': `---\ndescription: d\n---\n\n${base}` }],
		['a project section', { 'plugin/n.md': base, 'root/app/.agents/references/n.md': '## A\n\nApp.\n' }],
		['JSON files that merge', { [`${repo}.json`]: '{"a":1}', 'plugin/n.json': '{"b":2}' }],
		[
			'JSON files that merge by their metadata file',
			{ [`${repo}.json`]: '{"a":1}', [`${repo}.meta.md`]: '---\nmerge: patch\n---\n', 'plugin/n.json': '{"b":2}' },
		],
	])('R224: a reference reads the same with and without the mark: %s', (_, files) => {
		const expected = composed(files, false)

		expect(expected.status).toBe('found')
		expect(composed(files, true)).toEqual(expected)
	})

	it('R224: an edit changes the front matter that is there, and keeps the mark first', () => {
		expect(editFrontmatter(`${mark}---\nmerge: combine\n---\n\n## A\n`, { extends: ['a'] })).toBe(
			`${mark}---\nmerge: combine\nextends: [a]\n---\n\n## A\n`,
		)
		expect(editFrontmatter(`${mark}## A\n`, { merge: 'patch' })).toBe(`${mark}---\nmerge: patch\n---\n\n## A\n`)
		expect(editFrontmatter(`${mark}---\nmerge: patch\n---\n\n## A\n`, { merge: undefined })).toBe(`${mark}## A\n`)
	})

	it('R224: customize picks into a file with the mark, and loading reads the pick', () => {
		const { dir, layers } = layersOf(
			{ [`${repo}.md`]: '---\nmerge: combine\n---\n\n## A\n\nMine.\n', 'plugin/n.md': base },
			true,
		)

		const result = customizeContribution(layers, { root: join(dir, 'root'), home: dir, name: 'n', extends: ['a'] })

		expect(readFileSync(join(dir, `${repo}.md`), 'utf8').match(/^\uFEFF?---$/gm)).toHaveLength(2)
		expect(result.after?.trace.builtBy).toContain('repo')
		expect(result.after?.content).toContain('Base.\n\nMine.\n')
	})

	it('R224: a bundled copy is the same with and without the mark', () => {
		const canonical = '---\nextends: [default, base]\n---\n## A\n\nx\n'
		expect(bundledCopy(`${mark}${canonical}`, 'x')).toBe(bundledCopy(canonical, 'x'))
	})

	it("R224: a skill's declared loads are read with the mark", () => {
		expect(skillFrontmatter(`${mark}---\nname: s\n---\n`)).toEqual({ name: 's' })
	})
})
