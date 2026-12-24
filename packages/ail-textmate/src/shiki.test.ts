import markdown from '@shikijs/langs/markdown'
import yaml from '@shikijs/langs/yaml'
import { createHighlighterCore } from 'shiki/core'
import { createOnigurumaEngine } from 'shiki/engine/oniguruma'
import { describe, expect, it } from 'vitest'
import ail from './index.js'

const highlighter = await createHighlighterCore({
	langs: [yaml, markdown, ail],
	themes: [
		{
			name: 'probe',
			type: 'dark',
			settings: [
				{ settings: { foreground: '#000000', background: '#ffffff' } },
				{ scope: 'keyword.control.tag.ail', settings: { foreground: '#110000' } },
				{ scope: 'entity.name.type.identifier.ail', settings: { foreground: '#002200' } },
				{ scope: 'constant.language.state.ail', settings: { foreground: '#000033' } },
				{ scope: 'constant.other.reference.mention.ail entity.name.type', settings: { foreground: '#444400' } },
				{ scope: 'support.type.property-name.ail', settings: { foreground: '#005555' } },
			],
		},
	],
	engine: createOnigurumaEngine(import('shiki/wasm')),
})

const source = '---\nmetadata:\n  ail: "1.0"\n---\n<!-- ail depends: #x -->\n- **R1** (approved) see [#R4].'

describe('Shiki', () => {
	it('loads the same grammar files and colors through them', () => {
		const colors = highlighter
			.codeToTokensBase(source, { lang: 'markdown', theme: 'probe' })
			.flat()
			.filter((token) => token.color !== '#000000')
			.map((token) => [token.content.trim(), token.color])
		expect(colors).toEqual([
			['ail', '#005555'],
			['ail', '#110000'],
			['depends', '#005555'],
			['R1', '#002200'],
			['approved', '#000033'],
			['R4', '#444400'],
		])
	})
})
