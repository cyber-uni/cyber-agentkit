import { parseDocument } from 'yaml'
import { frontMatterBlock, repeatedDeclaration } from './front-matter.js'

/** The problem of a file whose front matter writes a declaration twice, on the line of the second one. */
export type RepeatedDeclaration = { code: 'repeated-declaration'; message: string; line: number }

const blockOf = (text: string) => frontMatterBlock(text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'))

/**
 * The problem of a file whose front matter writes one declaration of a short key twice (instruction-model/imports R5).
 * Such a file has no model, and that is not because it does not opt in, so whoever finds no model asks this first.
 */
export function findRepeatedDeclaration(text: string): RepeatedDeclaration | undefined {
	const block = blockOf(text)
	const found = block && repeatedDeclaration(block)
	return (
		found && {
			code: 'repeated-declaration',
			message: `the front matter writes \`${found.key}\` twice, so it cannot be read, and neither is anything else in the file; keep one of them`,
			line: found.line,
		}
	)
}

/**
 * The front matter of a file `findRepeatedDeclaration` finds a problem in, read past that problem, for a hash that has to
 * change with every key in it. The reader keeps one of two equal keys, so each declaration is also given as it is
 * written. `undefined` for a file with no such problem.
 */
export function readPastRepeatedDeclaration(text: string): Record<string, unknown> | undefined {
	const block = blockOf(text)
	if (!block || repeatedDeclaration(block) === undefined) return undefined
	const value: unknown = parseDocument(block.raw).toJS()
	const front = typeof value === 'object' && value !== null && !Array.isArray(value) ? value : {}
	const declarations = block.raw.split('\n').filter((line) => /ail\.(?:imports|implements)\./.test(line))
	return { ...front, 'declarations as written': declarations }
}
