import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { formatInstructionFile } from '../instruction-language/format-instruction-file.js'
import { customizeContribution } from './reference-customize.js'
import type { ReferenceLayers } from './reference-layers.js'
import { resolveReference } from './resolve-reference.js'

const dirs: string[] = []
afterEach(() => {
	for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

type Files = { managed?: string; repo?: string; plugin?: string; app?: string }

const places: Record<keyof Files, string> = {
	managed: 'managed/n.md',
	repo: 'root/.agents/references/n.md',
	plugin: 'plugin/n.md',
	app: 'root/app/.agents/references/n.md',
}

function layersOf(files: Files, crlf: readonly string[]): { dir: string; layers: ReferenceLayers } {
	const dir = mkdtempSync(join(tmpdir(), 'line-endings-'))
	dirs.push(dir)
	mkdirSync(join(dir, 'root'))
	for (const [place, text] of Object.entries(files)) {
		const path = join(dir, places[place as keyof Files])
		mkdirSync(dirname(path), { recursive: true })
		writeFileSync(path, crlf.includes(place) ? text.replaceAll('\n', '\r\n') : text)
	}
	return {
		dir,
		layers: {
			layers: [
				{ tier: 'managed', dir: join(dir, 'managed') },
				{ tier: 'repo', dir: join(dir, 'root/.agents/references') },
				{ tier: 'plugin', dir: join(dir, 'plugin'), plugin: 'a' },
			],
			root: join(dir, 'root'),
			harnesses: [],
		},
	}
}

function composed(files: Files, crlf: readonly string[] = []) {
	const resolved = resolveReference('n', layersOf(files, crlf).layers)
	return {
		status: resolved.status,
		content: resolved.content,
		projects: resolved.projectSections.map(({ content }) => content),
		warnings: resolved.warnings.map(({ code }) => code),
	}
}

/** Every choice of which files have Windows line endings, but none of them. */
function choices(places: readonly string[]): string[][] {
	const all: string[][] = [[]]
	for (const place of places) all.push(...all.map((one) => [...one, place]))
	return all.slice(1)
}

const base = 'Intro.\n\n## A\n\nBase.\n\n```md\n## Not a heading\n```\n\n## B\n<!-- ail id: b -->\n\nEnd.\n'

describe('line endings (R223)', () => {
	const cases: [string, Files][] = [
		['a section replaced', { repo: '## A\n\nMine.\n', plugin: base }],
		['a section combined by its marker', { repo: '## A\n<!-- merge: combine -->\n\nMine.\n', plugin: base }],
		['a section removed by its marker', { repo: '## A\n<!-- merge: remove -->\n', plugin: base }],
		['a merge in the front matter', { repo: '---\nmerge: combine\n---\n\n## A\n\nMine.\n', plugin: base }],
		['one file alone', { plugin: base }],
		['a managed layer over a project section', { managed: '## A\n\nManaged.\n', plugin: base, app: base }],
	]

	it.each(cases)('R223: composes the same whichever files have Windows line endings: %s', (_, files) => {
		const expected = composed(files)

		expect(expected.status).toBe('found')
		for (const crlf of choices(Object.keys(files))) {
			expect(composed(files, crlf), `Windows line endings in ${crlf.join(', ')}`).toEqual(expected)
		}
	})

	it('R223, R201: a file with Windows line endings that opts in composes to canonical form', () => {
		const plugin =
			'<!-- ail 1.0 -->\n\n## A\n\n- **R1** item\n\n  <!--ail   depends: #b-->\n\n## B\n<!-- ail id: b -->\n\nEnd.\n'
		const files = { repo: '## A\n<!-- merge: combine -->\n\nMine.\n', plugin }

		for (const crlf of choices(Object.keys(files))) {
			const { content = '' } = composed(files, crlf)
			expect(content).toContain('  <!-- ail depends: #b -->\n')
			expect(formatInstructionFile(content, 'AGENTS.md').status).toBe('canonical')
		}
	})

	it('R223: a write to a file with Windows line endings leaves its body as it was', () => {
		const body = '## A\n\nMine.\n'
		const { dir, layers } = layersOf({ repo: body, plugin: base }, ['repo'])

		customizeContribution(layers, { root: join(dir, 'root'), home: dir, name: 'n', extends: ['a'] })

		const written = readFileSync(join(dir, places.repo), 'utf8')
		expect(written).toMatch(/^---\n/)
		expect(written.endsWith(body.replaceAll('\n', '\r\n'))).toBe(true)
	})
})
