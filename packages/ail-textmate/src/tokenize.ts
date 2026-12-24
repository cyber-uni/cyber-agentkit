// Test helper: tokenizes a sample as VS Code does, with the two injection grammars injected into the real Markdown
// grammar.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import html from '@shikijs/langs/html'
import htmlDerivative from '@shikijs/langs/html-derivative'
import markdown from '@shikijs/langs/markdown'
import yaml from '@shikijs/langs/yaml'
import oniguruma from 'vscode-oniguruma'
import textmate, { type IGrammar, type IRawGrammar, type StateStack } from 'vscode-textmate'
import grammars from './index.js'

export type Token = { text: string; scopes: string[] }

await oniguruma.loadWASM(readFileSync(createRequire(import.meta.url).resolve('vscode-oniguruma/release/onig.wasm')))

const host = [...markdown, ...yaml, ...htmlDerivative, ...html]

async function load(injections: typeof grammars): Promise<IGrammar> {
	const all = new Map<string, unknown>([...host, ...injections].map((one) => [one.scopeName, one]))
	const registry = new textmate.Registry({
		onigLib: Promise.resolve({
			createOnigScanner: (patterns) => new oniguruma.OnigScanner(patterns),
			createOnigString: (text) => new oniguruma.OnigString(text),
		}),
		loadGrammar: async (scope) => (all.get(scope) as IRawGrammar | undefined) ?? null,
		getInjections: (scope) =>
			scope === 'text.html.markdown' ? injections.map((grammar) => grammar.scopeName) : undefined,
	})
	const grammar = await registry.loadGrammar('text.html.markdown')
	if (!grammar) throw new Error('the Markdown grammar did not load')
	return grammar
}

const withAil = await load(grammars)
const plain = await load([])

function run(grammar: IGrammar, source: string): Token[] {
	let state: StateStack = textmate.INITIAL
	return source.split('\n').flatMap((line) => {
		const result = grammar.tokenizeLine(line, state)
		state = result.ruleStack
		return result.tokens.map((token) => ({ text: line.slice(token.startIndex, token.endIndex), scopes: token.scopes }))
	})
}

export const tokenize = (source: string) => run(withAil, source)

/** The same sample without the injection, as ordinary Markdown reads it. */
export const tokenizePlain = (source: string) => run(plain, source)

const isAil = (scope: string) => scope.endsWith('.ail')

/** Each token the grammar colors, as its text and its own innermost scope, punctuation left out. */
export function colored(source: string): [string, string][] {
	return tokenize(source).flatMap(({ text, scopes }) => {
		const scope = scopes.findLast((one) => isAil(one) && !/^(punctuation|comment|meta)\./.test(one))
		return scope && !scopes.at(-1)?.startsWith('punctuation.') ? [[text, scope.replace(/\.ail$/, '')]] : []
	})
}

/** The tokens that carry any scope of the grammar, punctuation included. */
export const ailTokens = (source: string) => tokenize(source).filter(({ scopes }) => scopes.some(isAil))
