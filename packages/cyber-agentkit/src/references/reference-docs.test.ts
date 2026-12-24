import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { tempDir } from './reference-command.fixtures.js'
import { loadSections, locateDocs, searchDocs } from './reference-docs.js'

describe('section reader', () => {
	it('reads another site: its origin, and a docs folder found by its own marker', () => {
		const root = tempDir('section-reader-')
		mkdirSync(join(root, 'docs', 'guides'), { recursive: true })
		mkdirSync(join(root, 'dist'))
		writeFileSync(join(root, 'docs', 'guides', 'install.md'), '---\ntitle: Install\n---\n\n## Proxy\n\nSet a proxy.\n')

		const folder = locateDocs('guides', join(root, 'dist'))

		expect(folder).toBe(join(root, 'docs'))
		expect(searchDocs(loadSections(folder as string, 'https://example.com/tool/'), 'proxy')).toMatchObject([
			{ path: ['Install', 'Proxy'], url: 'https://example.com/tool/guides/install/#proxy' },
		])
	})
})
