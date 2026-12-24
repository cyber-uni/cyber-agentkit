/**
 * The token types the server answers with, all of them standard ones of LSP, since several editors leave a custom type
 * uncolored. The order is the legend's, so a token is sent as an index into it.
 */
export const tokenTypes = [
	'comment',
	'keyword',
	'property',
	'variable',
	'string',
	'number',
	'operator',
	'type',
	'enumMember',
] as const

export type TokenType = (typeof tokenTypes)[number]

export const tokenModifiers = ['declaration'] as const
