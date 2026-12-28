/** Whether a declaration says that a file imports what it names, or also implements it. */
export type DeclarationKind = 'import' | 'implements'

/** The words that start the key of a declaration, `imports.<key>` and `implements.<key>`. */
export const declarationWords = ['imports', 'implements'] as const

const declarationPattern = new RegExp(`^(${declarationWords.join('|')})\\.(.*)$`, 's')

/** The declaration a key writes, `imports.<key>` or `implements.<key>`, or `undefined` when it is another key. */
export function declarationOf(key: string): { kind: DeclarationKind; key: string } | undefined {
	const match = declarationPattern.exec(key)
	if (match === null) return undefined
	return { kind: match[1] === 'imports' ? 'import' : 'implements', key: match[2] as string }
}

/** The declaration a key of the `metadata` map writes, `ail.imports.<key>` or `ail.implements.<key>` (instruction-model K18). */
export const metadataDeclarationOf = (key: string) =>
	key.startsWith('ail.') ? declarationOf(key.slice('ail.'.length)) : undefined

/** The declaration a part of an opt-in comment writes, `imports.<key>: <target>`, one with no `:` included. */
export const partDeclarationOf = (part: string) => declarationOf((part.split(':')[0] as string).trim())

/** Whether a part of an opt-in comment declares a short key: `imports.` or `implements.`, whatever follows the dot. */
export const declaresShortKey = (part: string) => partDeclarationOf(part) !== undefined

/** The quick look: a text this is false for declares nothing. */
export const mayDeclare = (text: string) => /(?:imports|implements)\./.test(text)
