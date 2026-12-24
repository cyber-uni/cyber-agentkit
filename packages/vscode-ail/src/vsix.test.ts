import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import grammars from 'ail-textmate'
import { strFromU8, unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const files = unzipSync(readFileSync(new URL('../dist/vscode-ail.vsix', import.meta.url)))

type Grammar = { scopeName: string; path: string; injectTo: string[] }
const manifest = () => {
	const file = files['extension/package.json']
	if (!file) throw new Error('the .vsix holds no manifest')
	return JSON.parse(strFromU8(file)) as { main?: string; browser?: string; contributes: { grammars: Grammar[] } }
}

describe('the built .vsix', () => {
	it('holds the grammars, the README, the changelog, the license, the icon, and no source or test files', () => {
		expect(Object.keys(files).sort()).toEqual([
			'[Content_Types].xml',
			'extension.vsixmanifest',
			'extension/LICENSE.txt',
			'extension/changelog.md',
			'extension/images/icon.png',
			'extension/package.json',
			'extension/readme.md',
			'extension/syntaxes/ail-frontmatter.tmLanguage.json',
			'extension/syntaxes/ail.tmLanguage.json',
		])
	})

	it('adds each grammar to Markdown, under the scope the grammar declares', () => {
		expect(manifest().contributes.grammars).toEqual(
			grammars.map(({ name, scopeName, injectTo }) => ({
				scopeName,
				path: `./syntaxes/${name}.tmLanguage.json`,
				injectTo,
			})),
		)
	})

	it('ships no code', () => {
		expect([manifest().main, manifest().browser]).toEqual([undefined, undefined])
	})

	it.each(manifest().contributes.grammars)('holds $path as ail-textmate has it', ({ path }) => {
		const shipped = files[`extension/${path.slice(2)}`]
		expect(shipped && strFromU8(shipped)).toBe(readFileSync(require.resolve(`ail-textmate/${path.slice(2)}`), 'utf8'))
	})
})
