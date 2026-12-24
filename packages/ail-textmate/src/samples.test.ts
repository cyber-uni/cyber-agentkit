// The samples the grammar and `ail-language-server` are both tested against. Each names its tokens by the LSP token type
// the server answers with, so a change to either copy of the syntax that the other does not follow fails here or there.
import { describe, expect, it } from 'vitest'
import samples from '../samples/samples.json' with { type: 'json' }
import { colored } from './tokenize.js'

const types: [prefix: string, type: string][] = [
	['keyword.control.tag', 'keyword'],
	['keyword.operator', 'operator'],
	['support.type.property-name', 'property'],
	['variable.other.short-key', 'variable'],
	['string.', 'string'],
	['markup.underline.link', 'string'],
	['constant.numeric', 'number'],
	['constant.language.state', 'enumMember'],
	['entity.name.type', 'type'],
	['storage.type.prefix', 'keyword'],
]

const typeOf = (scope: string) => types.find(([prefix]) => scope.startsWith(prefix))?.[1] ?? scope

describe('the samples shared with the language server', () => {
	it.each(samples)('$name', ({ source, tokens }) => {
		const found = colored(source).filter(([text]) => text.trim() !== '')
		expect(found.map(([text, scope]) => [text, typeOf(scope)])).toEqual(tokens)
	})
})
