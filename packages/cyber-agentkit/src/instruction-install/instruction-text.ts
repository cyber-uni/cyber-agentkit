/** The instruction text itself: the part of a source file to install, and whether a file already carries it. */
import { type MdNode, readMarkdown } from '../instruction-language/read-markdown.js'

export type MarkdownHeading = { line: number; level: number; text: string }

const frontMatter = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/

function plain(node: MdNode): string {
	return node.value ?? (node.children ?? []).map(plain).join('')
}

/** The top-level headings, with 0-based lines. A heading inside a code block or a quote is not one. */
export function headingsOf(text: string): MarkdownHeading[] {
	return (readMarkdown(text).children ?? [])
		.filter((node) => node.type === 'heading')
		.map((node) => ({
			line: (node.position as { start: { line: number } }).start.line - 1,
			level: (node as MdNode & { depth: number }).depth,
			text: plain(node).trim(),
		}))
}

/**
 * The text to install from a source file: the whole file without its front matter, or, given a heading, that
 * section with every subsection under it. `undefined` when the file has no such heading or nothing to install.
 */
export function instructionText(source: string, heading?: string): string | undefined {
	const body = source.replace(/^\uFEFF/, '').replace(frontMatter, '')
	if (heading === undefined) return body.trim() ? `${body.trim()}\n` : undefined
	const wanted = heading.replace(/^#+\s*/, '').trim()
	const headings = headingsOf(body)
	const at = headings.findIndex((one) => one.text === wanted)
	const start = headings[at]
	if (!start) return undefined
	const end = headings.slice(at + 1).find((one) => one.level <= start.level)?.line
	return `${body.split(/\r?\n/).slice(start.line, end).join('\n').trim()}\n`
}

/** Comments and line wrapping do not change what an agent is told. */
export function normalizeInstruction(text: string): string {
	return text
		.replace(/<!--[\s\S]*?-->/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
}

/** The heading that names the instruction: its first line, when that is a heading of level 2 or deeper. */
export function sectionHeading(text: string): string | undefined {
	const first = headingsOf(text)[0]
	return first && first.line === 0 && first.level > 1 ? first.text : undefined
}

/**
 * Whether a file's content already carries the instruction: the same words, or a section under the same heading,
 * which the owner may have edited.
 */
export function carriesInstruction(content: string, text: string): boolean {
	const wanted = normalizeInstruction(text)
	if (wanted && normalizeInstruction(content).includes(wanted)) return true
	const heading = sectionHeading(text)
	return heading !== undefined && headingsOf(content).some((one) => one.text === heading)
}
