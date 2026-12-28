import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkInstructionFile } from '../instruction-language/check-instruction-file.js'
import { sealInstructionSection, sealInstructionStatement } from '../instruction-language/statement-records.js'
import type { ReferenceLayer } from './reference-layers.js'
import { printOf } from './reference-statements.js'
import { type ReferenceTrace, resolveReference } from './resolve-reference.js'

const ail = '<!-- ail 1.0 -->\n\n'
const tier = (at: ReferenceLayer['tier'], text: string, plugin?: string, name = 'x'): ReferenceLayer => {
	const dir = mkdtempSync(join(tmpdir(), 'statements-'))
	const path = join(dir, at === 'default' ? `${name}.default.md` : `${name}.md`)
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, text)
	return { tier: at, dir, ...(plugin ? { plugin } : {}), ...(at === 'default' ? { skill: 'ship' } : {}) }
}
const load = (...layers: ReferenceLayer[]) => {
	const { content = '', warnings, trace, metadata } = resolveReference('x', layers)
	return {
		text: content.replace(ail, ''),
		codes: warnings.map(({ code }) => code),
		messages: warnings.map(({ message }) => message).join('\n'),
		trace,
		metadata,
		raw: content,
	}
}
const [r1, r2, r3] = ['- **R1** Test.', '- **R2** Email.', '- **R3** No Friday.']
const lines = (...all: string[]) => `${all.join('\n')}\n`
const guide = (...all: string[]) => `## Release\n\nIn order.\n\n${lines(...all)}`
const acme = (text = ail + guide(r1, r2, r3)) => tier('plugin', text, 'acme')
const repo = (text: string) => tier('repo', ail + text)
const release = (...all: string[]) => `## Release\n\n${lines(...all)}`
/** An override whose short key `base` is on its laid-over list. */
const over = (text: string, list = 'extends: base') =>
	tier('repo', `<!-- ail 1.0; imports.base: ref:acme/x; ${list} -->\n\n${text}`)
const print = (statement: string) => printOf(statement)

describe('two sections merge by statement (statement-override R246 to R248, R251, UC38)', () => {
	it.each([
		['a top section', '', '##'],
		['under a title', '# Checklist\n\n', '##'],
		['three levels down', '# Checklist\n\n## Part\n\n', '###'],
	])(
		'R246, R247, R248, R251: %s replaces, adds, and removes one, and keeps the others and the text with no label',
		(_, lead, mark) => {
			const base = `${lead}${mark} Release\n\nIn order.\n\n`
			const made = load(
				repo(`${lead}${mark} Release\n\n<!-- ail remove: #R1 -->\n\n- **R2** Post.\n- **AC1** Page.\n`),
				acme(ail + base + lines(r1, r2, r3)),
			)
			expect(made.text).toBe(base + lines('- **R2** Post.', r3, '- **AC1** Page.'))
			expect(made.codes).toEqual([])
		},
	)
	it('R246: the author’s later change of another statement comes through', () => {
		const made = load(repo(release('- **R2** Post.')), acme(ail + guide('- **R1** Lint, then test.', r2, r3)))
		expect(made.text).toBe(guide('- **R1** Lint, then test.', '- **R2** Post.', r3))
	})
	it('reference R2: a load pinned to a plugin takes its version, with the override of one statement over it', () => {
		const { content = '' } = resolveReference('acme/x', [
			repo(release('- **R2** Post.')),
			tier('plugin', ail + guide('- **R1** Theirs.'), 'other'),
			acme(),
		])
		expect(content).toBe(ail + guide(r1, '- **R2** Post.', r3))
	})
	it.each([
		['the override', '---\nmetadata:\n  ail: "1.0"\n---\n\n', ail],
		['the plugin', ail, '---\nmetadata:\n  ail: "1.0"\n---\n\n'],
		['both', '---\nmetadata:\n  ail: "1.0"\n---\n\n', '---\nmetadata:\n  ail: "1.0"\n---\n\n'],
	])('R246: they merge the same where %s opts in through front matter', (_, own, base) => {
		const made = load(tier('repo', own + release('- **R2** Post.')), acme(base + guide(r1, r2, r3)))
		expect(made.text).toContain(guide(r1, '- **R2** Post.', r3))
		expect(made.codes).toEqual([])
	})
	it('R246: paragraphs merge as list items do, and each takes the form of the one below', () => {
		const made = load(
			repo('## Release\n\n**R2** Post.\n\n- **R4** Tag.\n'),
			acme(`${ail}## Release\n\n**R1** Test.\n\n**R2** Email.\n<!-- ail from: me -->\n\nThe end.\n`),
		)
		expect(made.text).toBe('## Release\n\n**R1** Test.\n\n**R2** Post.\n\n**R4** Tag.\n\nThe end.\n')
	})
	it('R251: a list item with no label stays where it is among the labelled ones', () => {
		const made = load(repo(release('- **R2** Post.', '- **AC1** Page.')), acme(ail + guide(r1, '- Plain.', r2, r3)))
		expect(made.text).toBe(guide(r1, '- Plain.', '- **R2** Post.', r3, '- **AC1** Page.'))
		expect(made.codes).toEqual([])
	})
	it('R247: a numbered list goes on with its next number, and a loose one stays loose', () => {
		const numbered = load(
			repo(release('- **R9** Tag.')),
			acme(`${ail}## Release\n\n1. **R1** Test.\n2. **R2** Email.\n`),
		)
		expect(numbered.text).toBe('## Release\n\n1. **R1** Test.\n2. **R2** Email.\n3. **R9** Tag.\n')
		const loose = load(repo(release('- **R9** Tag.')), acme(`${ail}## Release\n\n${r1}\n\n${r2}\n`))
		expect(loose.text).toBe(`## Release\n\n${r1}\n\n${r2}\n\n- **R9** Tag.\n`)
	})
	it('R248: removing the last statement leaves one blank line before the next heading', () => {
		const after = '\n## After\n\nRest.\n'
		const base = (...all: string[]) => acme(ail + guide(...all) + after)
		const removes = (ids: string) => repo(`## Release\n\n<!-- ail remove: ${ids} -->\n`)
		expect(load(removes('#R3'), base(r1, r2, r3)).text).toBe(guide(r1, r2) + after)
		expect(load(removes('#{R2, R3}'), base(r1, r2, r3)).text).toBe(guide(r1) + after)
		expect(load(removes('#R3'), base(`${r1}\n`, `${r2}\n`, r3)).text).toBe(guide(`${r1}\n`, r2) + after)
		expect(load(removes('#{R1, R2, R3}'), base(r1, r2, r3)).text).toBe(`## Release\n\nIn order.\n${after}`)
	})
	it('R248: remove takes a group and a range', () => {
		expect(load(repo('## Release\n\n<!-- ail remove: #{R1..R2} -->\n'), acme()).text).toBe(guide(r3))
	})
	it('R261: five tiers each change one statement over the result below them', () => {
		const made = load(
			tier('managed', `${ail}${release('- **M1** Log.')}`),
			tier('local', `${ail}${release('- **R3** Any day.')}`),
			repo(release('- **R2** Post.')),
			tier('user', `${ail}${release('- **R1** Lint.', '- **R2** Call.')}`),
			acme(),
		)
		expect(made.text).toBe(guide('- **R1** Lint.', '- **R2** Post.', '- **R3** Any day.', '- **M1** Log.'))
	})
	it('R254: a heading matches the one with its bold ID, and otherwise the one with its text', () => {
		const made = load(
			repo('## **UC1** Exporting\n\n- **R2** Post.\n\n## Other\n\n- **R1** Mine.\n'),
			acme(`${ail}## **UC1** Export\n\n${lines(r1, r2)}\n## Other\n\n${r1}\n`),
		)
		expect(made.text).toBe(`## **UC1** Export\n\n${lines(r1, '- **R2** Post.')}\n## Other\n\n- **R1** Mine.\n`)
	})
	it('R254: a statement matches only within the matched section', () => {
		const made = load(repo('## Later\n\n- **R1** Mine.\n'), acme(`${ail}## Release\n\n${r1}\n\n## Later\n\n${r2}\n`))
		expect(made.text).toBe(`## Release\n\n${r1}\n\n## Later\n\n${lines(r2, '- **R1** Mine.')}`)
	})
	it('R254: a statement of a section does not match one with its ID in a subsection', () => {
		const made = load(repo(release('- **R1** Mine.')), acme(`${ail}## Release\n\n${r2}\n\n### Checks\n\n${r1}\n`))
		expect(made.text).toBe(`## Release\n\n${r2}\n- **R1** Mine.\n\n### Checks\n\n${r1}\n`)
	})
	it('R254: of two sections below with one heading the first is matched (rare case)', () => {
		const made = load(
			repo(release('- **R1** Mine.')),
			acme(`${ail}## Release\n\n${r1}\n\n## Release\n\n${lines(r1, r2)}`),
		)
		expect(made.text).toBe(`## Release\n\n- **R1** Mine.\n\n## Release\n\n${lines(r1, r2)}`)
		expect(made.codes).toContain('heading-repeated')
	})
	it('R255: a replaced statement loses its comment, and one the override writes is kept', () => {
		const made = load(
			repo('## Release\n\n- **R1** Lint.\n- **R2** (decided) Post.\n  <!-- ail from: us -->\n'),
			acme(
				`${ail}## Release\n\n- **R1** (decided) Test.\n  <!-- ail depends: #R2; from: me; seal: 00000000 -->\n- **R2** Email.\n`,
			),
		)
		expect(made.text).toBe('## Release\n\n- **R1** Lint.\n- **R2** (decided) Post.\n  <!-- ail from: us -->\n')
	})
	it('a section whose text the override replaces still merges the sections in it by statement', () => {
		const made = load(
			repo('# C\n\n## Part\n\nmine\n\n### Release\n\n- **R2** Post.\n'),
			acme(`${ail}# C\n\n## Part\n\nold\n\n### Release\n\n${lines(r1, r2, r3)}`),
		)
		expect(made.text).toBe(`# C\n\n## Part\n\nmine\n\n### Release\n\n${lines(r1, '- **R2** Post.', r3)}`)
	})
	it('labelled statements above the first heading merge too, and the comment that opts in is no text (rare case)', () => {
		const made = load(repo('- **R1** Lint.\n'), acme(`${ail}Always.\n\n${lines(r1, r2)}\n## Release\n\n${r3}\n`))
		expect(made.text).toContain(`Always.\n\n${lines('- **R1** Lint.', r2)}`)
		expect(load(repo(release('- **R3** Any day.')), acme(`${ail}Always.\n\n## Release\n\n${r3}\n`)).text).toContain(
			'Always.',
		)
	})
	it('a section left with no statement keeps its heading (rare case)', () => {
		const made = load(
			repo('## Release\n\n<!-- ail remove: #R1 -->\n'),
			acme(`${ail}## Release\n\n${r1}\n\n## Next\n\nn\n`),
		)
		expect(made.text).toBe('## Release\n\n## Next\n\nn\n')
	})
})

describe('nested and doubled statements (statement-override R260, R297)', () => {
	const nested = `${ail}## Release\n\n- **R1** Test:\n  - **R1.1** unit\n  - **R1.2** end to end\n- **R2** Email.\n`
	it('R260: one that goes with the statement that holds it is named', () => {
		const made = load(repo(release('- **R1** Lint.')), acme(nested))
		expect(made.text).toBe(release('- **R1** Lint.', r2))
		expect(made.codes).toEqual(['statement-lost', 'statement-lost'])
		expect(made.messages).toContain('R1.2')
	})
	it('R260: there is no warning for one the override writes or removes too', () => {
		const made = load(
			repo('## Release\n\n<!-- ail remove: #R1.2 -->\n\n- **R1** Lint:\n  - **R1.1** types\n'),
			acme(nested),
		)
		expect(made.text).toBe('## Release\n\n- **R1** Lint:\n  - **R1.1** types\n- **R2** Email.\n')
		expect(made.codes).toEqual([])
	})
	it('a nested statement is replaced where it stands', () => {
		const made = load(repo(release('- **R1.1** types')), acme(nested))
		expect(made.text).toContain('- **R1** Test:\n  - **R1.1** types\n  - **R1.2** end to end\n')
	})
	it('R297: one written at the top level is added there, also when it stood in one the override replaces', () => {
		const made = load(repo(release('- **R1** Lint.', '- **R1.1** types')), acme(nested))
		expect(made.text).toBe(release('- **R1** Lint.', r2, '- **R1.1** types'))
		const removed = load(repo('## Release\n\n<!-- ail remove: #R1 -->\n\n- **R1.1** types\n'), acme(nested))
		expect(removed.text).toBe(release(r2, '- **R1.1** types'))
	})
	it('R297: a new one goes after the last statement and all it holds', () => {
		const made = load(
			repo(release('- **R9** Tag.')),
			acme(`${ail}## Release\n\n${r2}\n- **R1** Test:\n  - **R1.1** unit\n\nThe end.\n`),
		)
		expect(made.text).toBe(`## Release\n\n${r2}\n- **R1** Test:\n  - **R1.1** unit\n- **R9** Tag.\n\nThe end.\n`)
	})
	it('R297: a new one goes where the last one stood when none is left', () => {
		const made = load(
			repo('## Release\n\n<!-- ail remove: #{R1, R2} -->\n\n- **R9** Tag.\n'),
			acme(`${ail}## Release\n\nIn order.\n\n${lines(r1, r2)}\nThe end.\n`),
		)
		expect(made.text).toBe('## Release\n\nIn order.\n\n- **R9** Tag.\n\nThe end.\n')
	})
	it('R297: one the override writes in another of its own stays there, unless the section below holds it elsewhere', () => {
		const inside = '- **R1** Lint:\n  - **R7** types\n  - **R2** Post.'
		expect(load(repo(release(inside)), acme(ail + guide(r1, r2, r3))).text).toBe(
			guide('- **R1** Lint:\n  - **R7** types', '- **R2** Post.', r3),
		)
	})
	it('R297: an ID the section below declares twice is replaced, and removed, at both places', () => {
		const twice = `${ail}## Release\n\n- **R1** One.\n- **R2** Two.\n- **R1** Three.\n`
		expect(load(repo(release('- **R1** Mine.')), acme(twice)).text).toBe(
			release('- **R1** Mine.', '- **R2** Two.', '- **R1** Mine.'),
		)
		expect(load(repo('## Release\n\n<!-- ail remove: #R1 -->\n'), acme(twice)).text).toBe(release('- **R2** Two.'))
	})
	it('an override that writes one ID twice puts the first in its place and adds the other (rare case)', () => {
		const made = load(repo(release('- **R1** One.', '- **R1** Two.')), acme(`${ail}${release(r1, r2)}`))
		expect(made.text).toBe(release('- **R1** One.', r2, '- **R1** Two.'))
	})
})

describe('sections that are overridden as before (statement-override R249, R250, R253, R258)', () => {
	it.each([
		['an override that does not opt in', release('- **R2** Post.'), ail + guide(r1, r2, r3)],
		['a plugin that does not opt in', ail + release('- **R2** Post.'), guide(r1, r2, r3)],
		['a section below that holds no label', ail + release('- **R2** Post.'), `${ail}## Release\n\nTest, then email.\n`],
		[
			'a section marked replace',
			`${ail}## Release\n<!-- merge: replace -->\n\n- **R2** Post.\n`,
			ail + guide(r1, r2, r3),
		],
		[
			'a file that applies with replace',
			`---\nmerge: replace\n---\n\n${ail}${release('- **R2** Post.')}`,
			ail + guide(r1, r2, r3),
		],
	])('R249, R250, R258: with %s, the section is replaced whole', (_, text, base) => {
		const made = load(tier('repo', text), acme(base))
		expect(made.text).toBe(release('- **R2** Post.'))
		expect(made.codes).toEqual([])
	})
	it('R253: text with no labelled statement replaces the section, and each one lost is named', () => {
		const made = load(repo('## Release\n\nOur way.\n'), acme())
		expect(made.text).toBe('## Release\n\nOur way.\n')
		expect(made.codes).toEqual(['statement-lost'])
		expect(made.messages).toContain('R1, R2, R3')
	})
	it('R253: the text replaces that of the section only, and its subsections stay', () => {
		const made = load(repo('## Release\n\nOur way.\n'), acme(`${ail}${guide(r1, r2)}\n### Checks\n\n${r3}\n`))
		expect(made.text).toBe(`## Release\n\nOur way.\n\n### Checks\n\n${r3}\n`)
		expect(made.codes).toEqual(['statement-lost'])
		expect(made.messages).not.toContain('R3')
	})
	it('R252: labelled statements beside other text keep the ones below, and the other text goes last', () => {
		const made = load(repo('## Release\n\nOur way.\n\n- **R2** Post.\n- **AC1** Page.\n- plain\n'), acme())
		expect(made.text).toBe(`${guide(r1, '- **R2** Post.', r3, '- **AC1** Page.')}\nOur way.\n\n- plain\n`)
		expect(made.codes).toEqual(['section-mixed'])
	})
	it.each([
		['a marker', `${ail}## Release\n<!-- merge: combine -->\n\n- **R2** Post.\n`],
		['the file', `---\nmerge: combine\n---\n\n${ail}${release('- **R2** Post.')}`],
	])('R258: combine, by %s, keeps both, and an override above acts on each', (_, text) => {
		const combined = tier('repo', text)
		const made = load(combined, acme())
		expect(made.text).toContain('- **R2** Email.')
		expect(made.text).toContain('- **R2** Post.')
		const above = load(tier('local', `${ail}${release('- **R2** Call.')}`), combined, acme())
		expect(above.text.match(/\*\*R2\*\* Call\./g)).toHaveLength(2)
		const removed = load(tier('local', `${ail}## Release\n\n<!-- ail remove: #R2 -->\n`), combined, acme())
		expect(removed.text).not.toContain('**R2**')
	})
	it('a section combine joined of an opted-in file and one that is not merges by statement (rare case)', () => {
		const joined = tier('repo', `---\nmerge: combine\n---\n\n${release('- **R4** Tag.')}`)
		const made = load(tier('local', `${ail}${release('- **R1** Lint.', '- **R4** Sign.')}`), joined, acme())
		expect(made.text).toContain('- **R1** Lint.')
		expect(made.text).toContain('- **R4** Sign.')
		expect(made.text).toContain(r3)
	})
})

describe('what the agent does not get (statement-override R256, resolve annotations R193, R194)', () => {
	const text =
		'## Release\n\n<!-- ail remove: #R9; over: 00000000 -->\n\n- **R1** Mine.\n  <!-- ail over: 00000000 -->\n- **R2** Two.\n  <!-- ail over: 00000000; from: me -->\n'
	const clean = '## Release\n\n- **R1** Mine.\n- **R2** Two.\n  <!-- ail from: me -->\n'
	it('R256, R194: an override that alone supplies the guide holds none of the three keys', () => {
		expect(load(over(text)).raw).toBe(`${ail}${clean}`)
		const front = tier('repo', `---\nmetadata:\n  ail: "1.0"\n  ail.extends: ref:acme/x\n---\n\n${text}`)
		expect(load(front)).toMatchObject({ raw: clean, metadata: { metadata: { ail: '1.0' } } })
	})
	it('R256: nor does one that is laid over another, or a file taken for one section', () => {
		for (const made of [
			load(over(text), acme()),
			load(tier('repo', '---\nextends: [{house: {sections: [Release]}}]\n---\n'), tier('plugin', ail + text, 'house')),
		]) {
			expect(made.raw).not.toMatch(/remove|over:|extends/)
			expect(JSON.stringify(made.metadata)).not.toContain('extends')
		}
	})
	it('R193: a remove under a heading is no annotation, so the section keeps the comment of the one below', () => {
		const made = load(
			repo('## Release\n\n<!-- ail remove: #R1 -->\n'),
			acme(`${ail}## Release\n\n<!-- ail owner: ops -->\n\n${lines(r1, r2)}`),
		)
		expect(made.text).toBe(`## Release\n\n<!-- ail owner: ops -->\n\n${r2}\n`)
	})
	it('R193: a comment that holds a remove and another key is an annotation of the other key', () => {
		const made = load(
			repo('## Release\n\n<!-- ail remove: #R1; owner: me -->\n'),
			acme(`${ail}## Release\n\n${lines(r1, r2)}`),
		)
		expect(made.text).toBe(`## Release\n\n<!-- ail owner: me -->\n\n${r2}\n`)
	})
	it('R250: a file that has not opted in is read as before, whatever its comments say', () => {
		const plain = '## Release\n\n<!-- ail remove: #R1 -->\n\n- **R1** x\n'
		expect(load(tier('repo', plain)).raw).toBe(plain)
	})
})

describe('a `remove` or an `over` with nothing to act on (statement-override R257)', () => {
	it.each([
		['the section below does not hold the ID', '## Release\n\n<!-- ail remove: #R9 -->\n', undefined],
		['no section below matches', '## Later\n\n<!-- ail remove: #R1 -->\n\n- **R9** x\n', undefined],
		[
			'the section replaces the one below',
			'## Release\n<!-- merge: replace -->\n<!-- ail remove: #R1 -->\n\n- **R9** x\n',
			undefined,
		],
		[
			'the section combines with the one below',
			'## Release\n<!-- merge: combine -->\n<!-- ail remove: #R1 -->\n\n- **R9** x\n',
			undefined,
		],
		[
			'the section below has no label',
			'## Release\n\n<!-- ail remove: #R1 -->\n\n- **R9** x\n',
			`${ail}## Release\n\nTest.\n`,
		],
		['the file below has not opted in', '## Release\n\n<!-- ail remove: #R1 -->\n\n- **R9** x\n', guide(r1)],
		[
			'a subsection of a section below with no label',
			'# T\n\n## Release\n\nmine\n\n### Deep\n\n<!-- ail remove: #R1 -->\n\nx\n',
			`${ail}# T\n\n## Release\n\nr\n\n### Deep\n\nd\n`,
		],
		['the key has no effect', '## Release\n\n- **R9** x\n  <!-- ail remove: #R1 -->\n', undefined],
		['the value cannot be read', '## Release\n\n- **R9** x\n  <!-- ail over: soon -->\n', undefined],
	])('R257: %s: nothing changes, with a warning', (_, text, base) => {
		const made = load(repo(text), acme(base))
		expect(made.codes).toEqual(['statement-unmatched'])
		expect(made.text).not.toMatch(/remove|over:/)
		// The guide is the one the override gives without the comment that has nothing to act on.
		const without = load(repo(text.replace(/ *<!-- ail (remove|over): .*? -->\n/g, '')), acme(base))
		expect(made.text.replace(/\n{3,}/g, '\n\n')).toBe(without.text.replace(/\n{3,}/g, '\n\n'))
	})
	it.each([
		['the section below has no label', '', `${ail}## Release\n\nTest.\n`],
		['the file below has not opted in', '', guide(r1, r2, r3)],
		['the section replaces the one below', '<!-- merge: replace -->\n', undefined],
		['the section combines with the one below', '<!-- merge: combine -->\n', undefined],
	])('R257: an over warns too where %s', (_, marker, base) => {
		const text = (over: string) => `## Release\n${marker}\n- **R3** After noon.\n${over}`
		const made = load(repo(text(`  <!-- ail over: ${print(r3)} -->\n`)), acme(base))
		expect(made.codes).toEqual(['statement-unmatched'])
		expect(made.text).toBe(load(repo(text('')), acme(base)).text)
	})
	it('R257: an ID the override both removes and writes is replaced, with a warning', () => {
		const made = load(repo('## Release\n\n<!-- ail remove: #R1 -->\n\n- **R1** Lint.\n'), acme())
		expect(made.text).toBe(guide('- **R1** Lint.', r2, r3))
		expect(made.codes).toEqual(['statement-unmatched'])
	})
	it.each(['user', 'local'] as const)('R257: no warning for an ID only the `remove` of a %s file took out', (at) => {
		const personal = tier(at, `${ail}## Release\n\n<!-- ail remove: #R1 -->\n`)
		const own = '## Release\n\n<!-- ail remove: #R1 -->\n'
		const above = at === 'user' ? repo(own) : tier('managed', `${ail}${own}`)
		const made = load(above, personal, acme())
		expect(made.codes).toEqual([])
		expect(made.text).toBe(guide(r2, r3))
	})
	it('R257: an ID that the repository or a plugin removed warns', () => {
		const own = `${ail}## Release\n\n<!-- ail remove: #R1 -->\n`
		expect(load(tier('local', own), tier('repo', own), acme()).codes).toEqual(['statement-unmatched'])
		const house = tier('plugin', `---\nextends: [acme]\n---\n\n${own}`, 'house')
		expect(load(tier('repo', own), house, acme()).codes).toContain('statement-unmatched')
	})
	it('R257: a nested ID that went with a statement a personal file removed still warns, since none names it (rare case)', () => {
		const made = load(
			repo('## Release\n\n<!-- ail remove: #R1.1 -->\n'),
			tier('user', `${ail}## Release\n\n<!-- ail remove: #{R1, R1.1} -->\n`),
			acme(`${ail}## Release\n\n- **R1** a\n  - **R1.1** b\n${r2}\n`),
		)
		expect(made.codes).toEqual([])
		const unnamed = load(
			repo('## Release\n\n<!-- ail remove: #R1.1 -->\n'),
			tier('user', `${ail}## Release\n\n<!-- ail remove: #R1 -->\n`),
			acme(`${ail}## Release\n\n- **R1** a\n  - **R1.1** b\n${r2}\n`),
		)
		expect(unnamed.codes).toEqual(['statement-lost', 'statement-unmatched'])
	})
})

describe('citing the guide below (statement-override R262 to R266, UC39)', () => {
	const house = tier('plugin', `---\nextends: [acme]\n---\n\n${ail}## House\n\n- **H1** Ours.\n`, 'house')
	const cite = (text: string, target = 'ref:acme/x') =>
		tier('repo', `<!-- ail 1.0; imports.base: ${target} -->\n\n${text}`)
	it('R262: an import and a citation leave the stack as it was', () => {
		const made = load(cite(release('- **AC1** See [base#R1].')), house, acme())
		expect(made.trace.stack).toEqual(['acme', 'house'])
	})
	it('R263: a citation of a file on the list names the statement of the guide, and its short key is gone', () => {
		const made = load(
			over('## Release\n\n- **AC1** See [base#R1], [base#{R1, R3}].\n  <!-- ail depends: base#R1 -->\n'),
			acme(),
		)
		expect(made.raw).toBe(
			`${ail}${guide(r1, r2, r3, '- **AC1** See [#R1], [#{R1, R3}].\n  <!-- ail depends: #R1 -->')}`,
		)
	})
	it('R264: so does one of any other file the guide is built from, in full or by a short key, of a section or the whole', () => {
		const made = load(
			cite(
				'## Release\n\n- **AC1** See [ref:acme/x#release], [ref:house/x#H1], [base#R2].\n  <!-- ail depends: base, ref:other/y -->\n',
			),
			house,
			acme(),
		)
		expect(made.text).toContain('See [#release], [#H1], [#R2].\n  <!-- ail depends: ref:x, ref:other/y -->')
	})
	it('R264: a citation in front matter is written so too', () => {
		const made = load(
			tier(
				'repo',
				'---\nmetadata:\n  ail: "1.0"\n  ail.imports.base: ref:acme/x\n  ail.extends: base\n  ail.depends: base#R1, ref:other/y\n---\n\n## Mine\n\nm\n',
			),
			acme(),
		)
		expect(made.metadata).toEqual({ metadata: { ail: '1.0', 'ail.depends': '#R1, ref:other/y' } })
	})
	it('R264: it has enough of the path to name one place, for the author’s own citations too', () => {
		const made = load(
			tier(
				'repo',
				'<!-- ail 1.0; imports.base: ref:acme/x; imports.house: ref:house/x; extends: base, house -->\n\n## Mine\n\n- **AC1** [base#R1], not [house#R1].\n',
			),
			tier('plugin', `${ail}## B\n\n- **R1** b\n`, 'house'),
			acme(`${ail}## A\n\n- **R1** a\n- **R2** as [#R1]\n`),
		)
		expect(made.text).toContain('[#a/R1], not [#b/R1]')
		expect(made.text).toContain('as [#a/R1]')
		expect(made.codes).toEqual([])
	})
	it('R264: it names the text the agent gets, whichever file wrote it', () => {
		const made = load(over(release('- **R1** Lint.', '- **AC1** After [base#R1].')), acme())
		expect(made.text).toBe(guide('- **R1** Lint.', r2, r3, '- **AC1** After [#R1].'))
	})
	it('R264: a citation of a file outside the guide still names it, in full where the guide lacks its short key', () => {
		const made = load(
			tier(
				'repo',
				'<!-- ail 1.0; imports.gone: ref:gone/x; imports.style: ref:style/words; extends: gone, ref:acme/x -->\n\n## Mine\n\n- **AC1** [gone#R1] and [style#S1].\n',
			),
			acme(),
		)
		expect(made.text).toContain('[ref:gone/x#R1] and [style#S1]')
		expect(made.raw).toContain('<!-- ail 1.0; imports.style: ref:style/words -->')
	})
	it('R265: a citation of a removed statement warns, naming the file that cites it, and stays as written', () => {
		const made = load(
			repo('## Release\n\n<!-- ail remove: #R1 -->\n'),
			acme(ail + guide(r1, `${r3.slice(0, -1)}, see [#R1].`)),
		)
		expect(made.codes).toEqual(['citation-removed'])
		expect(made.messages).toMatch(/^plugin acme: .*\[?#R1.*repo/)
		expect(made.text).toContain('see [#R1]')
	})
	it.each([
		['the author deleted it', '[base#R1]', ail + guide(r2, r3)],
		['`house#A/b` where nothing below holds A (rare case)', '[base#nope/R2]', undefined],
		['it is of the file’s own text', '[#R9]', undefined],
		['it names more than one place', '[base#R1]', `${ail}## A\n\n${r1}\n\n## B\n\n${r1}\n`],
	])('R266: a citation that names no one place warns: %s', (_, citation, base) => {
		const made = load(over(`## Mine\n\n- **AC1** See ${citation}.\n`), acme(base))
		expect(made.codes).toEqual(['citation-unresolved'])
		expect(made.messages).toMatch(/^repo/)
		expect(made.text).toContain(`See ${citation}.`)
	})
	it('a citation of a removed statement that a higher file adds back names that one (rare case)', () => {
		const made = load(
			tier('local', `${ail}${release('- **R1** Back.')}`),
			over('## Release\n\n<!-- ail remove: #R1 -->\n\n- **AC1** See [base#R1].\n'),
			acme(),
		)
		expect(made.codes).toEqual([])
		expect(made.text).toContain('See [#R1].')
	})
	it('a skill’s own default that removes a statement another file cites warns the same (rare case)', () => {
		const made = load(
			tier('default', `---\nextends: [acme]\n---\n\n${ail}## Release\n\n<!-- ail remove: #R1 -->\n`),
			acme(ail + guide(r1, '- **R2** See [#R1].')),
		)
		expect(made.codes).toEqual(['citation-removed'])
	})
})

describe('short keys of one layer only (instruction-model/imports R11, R28)', () => {
	const words = `<!-- ail 1.0; imports.base: ref:style/words -->\n\n${guide('- **R1** Words of [base#S1].', r2)}`
	it('R11, R28: a key for a listed file neither replaces the same key below nor counts for its uses', () => {
		const made = load(over(release('- **AC1** See [base#R1].')), acme(words))
		expect(made.raw).toContain('<!-- ail 1.0; imports.base: ref:style/words -->')
		expect(made.text).toContain('Words of [base#S1]')
		expect(made.text).toContain('See [#R1]')
	})
	it('R11: any other key of the top layer counts for the uses below', () => {
		const made = load(
			over(release('- **AC1** x'), 'imports.style: ref:new/words'),
			acme(words.replaceAll('base', 'style')),
		)
		expect(made.raw).toContain('imports.style: ref:new/words')
		expect(made.text).toContain('Words of [style#S1]')
	})
})

describe('what an override was written over (statement-override R273, R277 to R279, R286, UC41)', () => {
	const pinned = `- **R3** After noon.\n  <!-- ail over: ${print(r3)} -->`
	it.each([
		['reworded', guide(r1, r2, '- **R3** Not on Friday.')],
		['given to another rule', guide(r1, r2, '- **R3** Sign the tag.', '- **R4** No Friday.')],
	])('R273: a statement the author has %s warns', (_, next) => {
		expect(load(repo(release(pinned)), acme()).codes).toEqual([])
		const made = load(repo(release(pinned)), acme(ail + next))
		expect(made.codes).toEqual(['statement-changed'])
		expect(made.text).toContain('After noon')
		expect(load(repo(release('- **R3** After noon.')), acme(ail + next)).codes).toEqual([])
	})
	it('R279: one the author no longer has is added, with one warning; a removal removes nothing', () => {
		const made = load(repo(release(pinned)), acme(ail + guide(r1, r2)))
		expect(made.codes).toEqual(['statement-changed'])
		expect(made.text).toBe(guide(r1, r2, '- **R3** After noon.'))
		const removal = load(
			repo(`## Release\n\n<!-- ail remove: #R3; over: ${print(r3)} -->\n`),
			acme(ail + guide(r1, r2)),
		)
		expect(removal.codes).toEqual(['statement-changed'])
		expect(removal.text).toBe(guide(r1, r2))
	})
	it('R286: a removal is held against its text the same way', () => {
		const text = `## Release\n\n<!-- ail remove: #{R1, R3}; over: ${print(r1)}, ${print(r3)} -->\n`
		expect(load(repo(text), acme()).codes).toEqual([])
		expect(load(repo(text), acme(ail + guide(r1, r2, '- **R3** Any day.'))).codes).toEqual(['statement-changed'])
	})
	it('R278: a personal or managed change causes no warning, and a plugin between them does', () => {
		const personal = tier('user', `${ail}${release('- **R3** Weekdays.')}`)
		expect(load(repo(release(pinned)), personal, acme()).codes).toEqual([])
		expect(load(repo(release(pinned)), personal, acme(ail + guide(r1, '- **R3** Any day.'))).codes).toEqual([
			'statement-changed',
		])
		const house = tier('plugin', `---\nextends: [acme]\n---\n\n${ail}${release('- **R3** Weekdays.')}`, 'house')
		expect(load(repo(release(pinned)), house, acme()).codes).toContain('statement-changed')
		const local = tier('local', `${ail}${release('- **R3** Weekdays.')}`)
		expect(load(tier('managed', `${ail}${release(pinned)}`), local, acme()).codes).toEqual([])
	})
	it('R278: it is the text with its citations as they were written', () => {
		const cites = '- **R3** After [#R1].'
		const base = `${ail}## A\n\n${lines(r1, cites)}`
		const made = load(
			tier('local', `${ail}## A\n\n- **R3** x\n  <!-- ail over: ${print(cites)} -->\n`),
			repo('## B\n\n- **R1** Another.\n'),
			acme(base),
		)
		expect(made.codes).toEqual([])
	})
	it('an ID held twice with different text is what it was written over when either one is (rare case)', () => {
		const twice = `${ail}${release('- **R3** One.', '- **R3** Two.')}`
		for (const text of ['One', 'Two'])
			expect(
				load(repo(release(`- **R3** x\n  <!-- ail over: ${print(`- **R3** ${text}.`)} -->`)), acme(twice)).codes,
			).toEqual([])
		expect(
			load(repo(release(`- **R3** x\n  <!-- ail over: ${print('- **R3** Three.')} -->`)), acme(twice)).codes,
		).toEqual(['statement-changed'])
	})
	it('R277: a statement holds a seal of its own words beside what it was written over', () => {
		const text = `${ail}${release(pinned)}`
		const sealed = sealInstructionStatement(text, 'x.md', 'R3')
		if (sealed.status !== 'rewritten') throw new Error(sealed.status)
		expect(sealed.text).toMatch(/seal: [0-9a-f]{8}/)
		expect(sealed.text).toContain(`over: ${print(r3)}`)
		expect(checkInstructionFile(sealed.text, 'x.md')).toMatchObject({ failing: [], warnings: [] })
		const made = load(tier('repo', sealed.text), acme())
		expect(made.codes).toEqual([])
		expect(made.text).toMatch(/After noon\.\n {2}<!-- ail seal: [0-9a-f]{8} -->/)
	})
})

describe('seals and citations (statement-override R282)', () => {
	const failing = (raw: string) => {
		const checked = checkInstructionFile(raw, 'x.md')
		return checked.optedIn ? checked.failing.map(({ code }) => code) : []
	}
	const sealed = (text: string, id: string) => {
		const made = sealInstructionStatement(text, 'x.md', id)
		if (made.status !== 'rewritten') throw new Error(made.status)
		return made.text
	}
	const own = `<!-- ail 1.0; imports.base: ref:acme/x; extends: base -->\n\n${release('- **AC1** After [base#R1].')}`
	it('R282: a valid seal stays valid when merging changed only a citation', () => {
		const made = load(tier('repo', sealed(own, 'AC1')), acme())
		expect(made.text).toContain('After [#R1].')
		expect(made.text).toMatch(/seal: [0-9a-f]{8}/)
		expect(failing(made.raw)).toEqual([])
	})
	it('R282: a seal of a section does too', () => {
		const base =
			'<!-- ail 1.0; imports.base: ref:acme/x; extends: base -->\n\n## Mine\n\n(decided)\n\nAfter [base#R1].\n'
		const made = sealInstructionSection(base, 'x.md', 'mine', 'me')
		if (made.status !== 'rewritten') throw new Error(made.status)
		const { raw } = load(tier('repo', made.text), acme())
		expect(raw).toMatch(/seal: [0-9a-f]{8}/)
		expect(failing(raw)).toEqual([])
	})
	it('R282: one whose text an override changed is not made valid', () => {
		const made = sealInstructionSection(
			`${ail}## Release\n\n(decided)\n\nIn order.\n\n- **R1** (decided) Test.\n- **R2** (decided) Email.\n`,
			'x.md',
			'release',
			'me',
		)
		if (made.status !== 'rewritten') throw new Error(made.status)
		// A section's seal covers its text with no label, so a replaced statement leaves it whole and added text breaks it.
		expect(failing(load(repo(release('- **R2** (decided) Post.')), acme(made.text)).raw)).toEqual([])
		expect(failing(load(repo(release('Our way.', '', '- **R2** (decided) Post.')), acme(made.text)).raw)).toEqual([
			'broken-seal',
		])
	})
	it('R282: a broken one stays broken', () => {
		const broken = sealed(own, 'AC1').replace('After', 'Long after')
		expect(failing(load(tier('repo', broken), acme()).raw)).toEqual(['broken-seal'])
	})
})

const sectionOf = ({ sections }: ReferenceTrace) => sections.find(({ path }) => path === 'Release')

describe('the trace of a statement (statement-override R283, R284, UC42; resolve R9)', () => {
	it('R283, R284: it says which file each statement came from, and names each one removed, with who removed it', () => {
		const layer = repo('## Release\n\n<!-- ail remove: #R1 -->\n\n- **R2** Post.\n- **AC1** Page.\n')
		const { trace } = load(layer, acme())
		const by = sectionOf(trace)?.contributions.map(({ contribution }) => contribution) ?? []
		expect(by).toEqual([expect.stringMatching(/^plugin acme/), expect.stringMatching(/^repo/)])
		expect(sectionOf(trace)?.statements).toEqual([
			{ id: 'R2', contribution: by[1] },
			{ id: 'R3', contribution: by[0] },
			{ id: 'AC1', contribution: by[1] },
		])
		expect(trace.removedStatements).toEqual([{ path: 'Release', id: 'R1', removedBy: by[1] }])
	})
	it('R283: a file that alone supplies the guide has its statements told too, and one that did not opt in has none', () => {
		expect(sectionOf(load(acme()).trace)?.statements?.map(({ id }) => id)).toEqual(['R1', 'R2', 'R3'])
		expect(sectionOf(load(acme(guide(r1))).trace)).not.toHaveProperty('statements')
	})
	it('R283: a nested statement is told too', () => {
		const { trace } = load(
			repo(release('- **R1.1** types')),
			acme(`${ail}${release('- **R1** Test:', '  - **R1.1** unit')}`),
		)
		const by = sectionOf(trace)?.contributions.map(({ contribution }) => contribution) ?? []
		expect(sectionOf(trace)?.statements).toEqual([
			{ id: 'R1', contribution: by[0] },
			{ id: 'R1.1', contribution: by[1] },
		])
	})
	it('R9: a plugin’s file of another name is reported apart, each with its own outcome', () => {
		const holder = acme()
		writeFileSync(join(holder.dir, 'strict.md'), `${ail}## Strict\n\ns\n`)
		const { trace } = load(tier('repo', '<!-- ail 1.0; extends: ref:acme/strict -->\n'), holder)
		expect(trace.stack).toEqual(['acme/strict'])
		expect(trace.layers.filter(({ plugin }) => plugin === 'acme').map(({ name, outcome }) => [name, outcome])).toEqual([
			['strict', 'used'],
			[undefined, 'not used (not in extends)'],
		])
	})
})
