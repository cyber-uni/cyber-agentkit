import { describe, expect, it } from 'vitest'
import { type AnnotationPlace, type LanguageKey, languageKeys } from './annotations.js'
import { checkInstructionFile } from './check-instruction-file.js'

const values: Record<LanguageKey, string> = {
	depends: 'ref:other',
	plugin: 'tool:one',
	seal: '00000000',
	from: 'owner',
	extends: 'ref:other',
	remove: '#R9',
	over: '00000000',
}

const written: Record<AnnotationPlace, (part: string) => string> = {
	file: (part) => `<!-- ail 0.1; ${part} -->\n\n# T\n`,
	section: (part) => `<!-- ail 0.1 -->\n\n## One\n\n<!-- ail ${part} -->\n`,
	entry: (part) => `<!-- ail 0.1 -->\n\n## One\n\n- **R1** a\n  <!-- ail ${part} -->\n`,
}

// Completion suggests a key where this table lists it, so the table has to say what the check does.
describe.each(Object.keys(languageKeys) as LanguageKey[])('the key %s', (key) => {
	it.each(Object.keys(written) as AnnotationPlace[])('has an effect in a %s comment only where listed', (place) => {
		// `over` under a heading stands beside the `remove` it answers for.
		const beside = key === 'over' && place === 'section' ? 'remove: #R9; ' : ''
		const found = checkInstructionFile(written[place](`${beside}${key}: ${values[key]}`), 'AGENTS.md')
		const codes = found.optedIn ? [...found.failing, ...found.warnings].map(({ code }) => code) : []
		const noEffect = codes.filter((code) => code === 'unplaced-key' || /override/.test(code))
		expect(noEffect.length === 0).toBe((languageKeys[key] as readonly AnnotationPlace[]).includes(place))
	})
})
