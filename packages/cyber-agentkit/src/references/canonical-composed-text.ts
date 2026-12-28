import { formatInstructionFile } from '../instruction-language/format-instruction-file.js'
import { effectiveFrontMatter } from '../instruction-language/front-matter.js'
import { isKnownVersion, optInKey } from '../instruction-language/language-version.js'

const optInFront = `---\nmetadata:\n  ${optInKey}\n---\n`

/**
 * The text composed from several layers as `instruction format` writes it, when it opts in to the instruction language,
 * so it passes `instruction format --check` whatever the layers hold (reference R201). `metadata` is the composed front
 * matter, which the text does not hold. A project section passes its own front matter instead, so an opt-in only the
 * managed contribution holds does not reach it (reference R221). A text that does not opt in, or that format refuses, is given back as it is.
 */
export function canonicalComposedText(text: string, metadata: Record<string, unknown>): string {
	const own = effectiveFrontMatter(metadata)?.metadata as Record<string, unknown> | undefined
	const front = isKnownVersion(own?.ail) ? optInFront : ''
	const formatted = formatInstructionFile(`${front}${text}`, 'reference.md')
	return formatted.status === 'formatted' ? formatted.text.slice(front.length) : text
}
