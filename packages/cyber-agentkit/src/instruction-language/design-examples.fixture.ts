import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/** One fenced example of the design document, with the section it sits in. */
export type DesignExample = { section: string; language: string; text: string }

const designDocument = resolve(import.meta.dirname, '../../../../docs/agent-instruction-language.md')

/** The sections of the design whose examples slice 1 reads, in the order the document gives them. */
export const slice1Sections = ['Opt-in', 'Section identifiers', 'Dependency edges'] as const

/**
 * An example in its tagged form (instruction-model R54): the opt-in `ail`, and the tag `ail` on every annotation. An
 * example the design already writes tagged is left as it is, so this changes nothing once the document is rewritten.
 */
export function tagged(text: string): string {
	return text
		.replace(/<!--(\s*)instruction-lang:\s*/g, '<!--$1ail ')
		.replace(/<!--(\s*)(id|depends):/g, '<!--$1ail $2:')
		.replace(/^(\s*)instruction-lang:/gm, '$1ail:')
		.replace(/^(\s*)depends:/gm, '$1ail.depends:')
}

/**
 * Reads the fenced examples of the given sections from the design document itself, so a change to the document
 * changes what the tests parse, each in its tagged form (`tagged`). A section is found by its `###` heading, the first
 * one with that title.
 */
export function designExamples(sections: readonly string[] = slice1Sections): DesignExample[] {
	const lines = readFileSync(designDocument, 'utf8').replace(/\r\n/g, '\n').split('\n')
	const examples: DesignExample[] = []
	for (const section of sections) {
		const start = lines.indexOf(`### ${section}`)
		if (start < 0) throw new Error(`the design document has no section "${section}"`)
		let fence: { indent: string; marker: string; language: string; body: string[] } | undefined
		for (const line of lines.slice(start + 1)) {
			if (!fence && /^#{1,3} /.test(line)) break
			const open = /^( *)(`{3,})(\w*)\s*$/.exec(line)
			if (!fence && open) {
				fence = { indent: open[1] as string, marker: open[2] as string, language: open[3] as string, body: [] }
			} else if (fence && line.trim() === fence.marker) {
				const { indent, language, body } = fence
				examples.push({
					section,
					language,
					text: tagged(`${body.map((text) => text.slice(indent.length)).join('\n')}\n`),
				})
				fence = undefined
			} else if (fence) fence.body.push(line)
		}
	}
	return examples
}
