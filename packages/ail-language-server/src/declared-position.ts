import type { InstructionEntry, InstructionSection } from 'cyber-agentkit/instruction-language'

/** How a file gives an id: in bold, by a plugin's claim on the section, or by nothing but its heading's words. */
export type IdForm = 'bold' | 'plugin' | 'anchor'

/** Offsets into the parsed text. */
type Span = { start: number; end: number }

const boldId = /^(?:(?:[-*+]|\d{1,9}[.)])[ \t]+)*\*\*([A-Z]{1,3}\d+(?:\.\d+)*)\*\*/

/**
 * Where an id is written: the id between its `**` marks, the name in a plugin's claim, or the words of the heading whose
 * anchor it is. The model does not say. This is the one place that works it out, so a range of the model can replace it
 * once the model has one.
 */
export function declaredPosition(
	source: string,
	one: InstructionSection | InstructionEntry,
): { form: IdForm; span: Span } {
	const lineEnd = source.indexOf('\n', one.range.start)
	const line = source.slice(one.range.start, lineEnd < 0 ? source.length : lineEnd)
	const lead = /^[ \t]*(?:#{1,6}[ \t]+)?/.exec(line)?.[0].length ?? 0
	const bold = boldId.exec(line.slice(lead))
	if (bold && bold[1] === one.id) {
		const end = one.range.start + lead + bold[0].length - 2
		return { form: 'bold', span: { start: end - (one.id as string).length, end } }
	}
	if ('pluginRanges' in one && one.pluginRanges) {
		const { start, end } = one.pluginRanges.valueRange
		const colon = source.slice(start, end).indexOf(':')
		return { form: 'plugin', span: { start: start + colon + 1, end } }
	}
	const words = line.slice(lead).replace(/[ \t]+#*[ \t]*$/, '')
	const start = one.range.start + lead
	return { form: 'anchor', span: { start, end: start + words.length } }
}
