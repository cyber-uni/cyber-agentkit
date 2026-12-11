import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ReferenceDocsReport } from './reference.command.js'
import { createReferenceCommands } from './reference.command.js'
import { docs, exec, json, lastError, repo, stdout, tempDir, written } from './reference-command.fixtures.js'

function pages(files: Record<string, string>): string {
	const folder = tempDir('reference-docs-')
	for (const [name, text] of Object.entries(files)) {
		mkdirSync(dirname(join(folder, name)), { recursive: true })
		writeFileSync(join(folder, name), text)
	}
	return folder
}

const naming = pages({
	'reference-system/authoring.md':
		'---\ntitle: Authoring references\ndescription: How to write one.\n---\n\nIntro text.\n\n## Naming\n\nA name is a file name, never a path.\n\n```sh\n# not a heading\n```\n\n## Labels\n\nLabels group references.\n',
	'reference-system/index.md':
		'---\ntitle: What a reference is\ndescription: Start.\n---\n\n## Layers\n\nFour tiers.\n',
})

const run = (docsFolder: string | null, query: string, args: Record<string, unknown> = {}) =>
	exec(createReferenceCommands({ docs: docsFolder }).docs, { format: 'text', query, ...args })

describe('docs', () => {
	it('prints the matching section with its heading path and site URL, and no other section', async () => {
		const root = repo()
		expect(await run(naming, 'how do I name a reference', { root })).toBe(0)
		const out = written()
		expect(out).toContain('## Authoring references > Naming')
		expect(out).toContain('https://cyber-uni.github.io/cyber-agentkit/reference-system/authoring/#naming')
		expect(out).toContain('A name is a file name, never a path.')
		expect(out).not.toContain('Four tiers.')
	})

	it('gives the same sections as JSON under --format json', async () => {
		const root = repo()
		expect(await run(naming, 'naming', { root, format: 'json' })).toBe(0)
		const report = json<ReferenceDocsReport>()
		expect(report.sections).toEqual([
			{
				heading: 'Authoring references > Naming',
				url: 'https://cyber-uni.github.io/cyber-agentkit/reference-system/authoring/#naming',
				text: expect.stringContaining('# not a heading'),
			},
		])
	})

	it('names the installed references a section mentions', async () => {
		const root = repo()
		const folder = pages({
			'a.md': '---\ntitle: A\ndescription: d\n---\n\n## Shape\n\nSee `acme.shape` and `not.installed` for the shape.\n',
		})
		writeFile(root, '.agents/references/acme.shape.md', 'body\n')
		expect(await run(folder, 'shape', { root })).toBe(0)
		expect(written()).toContain('Installed references these name: acme.shape')
	})

	it('says so and exits 0 when no section matches, like search', async () => {
		const root = repo()
		expect(await run(naming, 'quantum entanglement', { root, format: 'json' })).toBe(0)
		expect(json()).toEqual({
			empty: '0 documentation sections match "quantum entanglement"',
			help: [expect.stringContaining('llms.txt')],
		})
	})

	it('fails with exit 2 and a code when the query is empty', async () => {
		const root = repo()
		expect(await run(naming, '  ', { root })).toBe(2)
		expect(lastError().code).toBe('query-missing')
	})

	it('fails with exit 1 and a pointer to the site when no documentation is bundled', async () => {
		const root = repo()
		expect(await run(null, 'naming', { root })).toBe(1)
		expect(lastError()).toEqual({ error: expect.stringContaining('not bundled'), code: 'docs-missing' })
	})

	it('answers a question about naming a many interface from the bundled pages, in under 3k characters', async () => {
		const root = repo()
		stdout.mockClear()
		expect(await docs("name a many interface's implementations", { root })).toBe(0)
		const out = written()
		expect(out.length).toBeLessThan(3000)
		expect(out).toContain('reference-system/authoring/#naming')
		expect(out).toContain('reference-system/interfaces/#implementing-an-interface')
		expect(out).toContain('`<id>.<key>` for `many`')
	})
})

function writeFile(root: string, rel: string, text: string): void {
	mkdirSync(dirname(join(root, rel)), { recursive: true })
	writeFileSync(join(root, rel), text)
}
