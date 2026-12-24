/** A TextMate injection grammar. */
export type AilGrammar = {
	name: string
	scopeName: string
	injectTo: string[]
	injectionSelector: string
	patterns: { include: string }[]
	repository: Record<string, object>
}

/** Both injection grammars, ready for Shiki's `langs`. Load `markdown` beside them. */
declare const grammars: AilGrammar[]

export default grammars
