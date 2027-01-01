import { describe, expect, it } from 'vitest'
import { annotateInstructionId } from './annotate-instruction-id.js'
import { checkInstructionFile } from './check-instruction-file.js'
import { formatInstructionFile } from './format-instruction-file.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { findStatementState, sealInstructionSection } from './statement-records.js'
import { fingerprint, statementStates } from './states.js'

const path = 'AGENTS.md'
const file = (...blocks: string[]) => `<!-- ail 0.1 -->\n\n# T\n\n${blocks.join('\n\n')}\n`
const model = (text: string) => parseInstructionFile(text, path)!
const section = (text: string, id: string) => model(text).sections.find((one) => one.id === id)
const entry = (text: string, id: string) => model(text).entries?.find((one) => one.id === id)
const found = (text: string) => {
	const answer = checkInstructionFile(text, path)
	if (!answer.optedIn) throw new Error('not opted in')
	return {
		failing: answer.failing.map((one) => one.code),
		warnings: answer.warnings.map((one) => one.code),
		problems: [...answer.failing, ...answer.warnings],
	}
}
const clean = { failing: [], warnings: [] }

describe('the words and the places of a state (D14)', () => {
	it('knows seven states, heaviest first', () => {
		expect(statementStates).toEqual(['approved', 'decided', 'accepted', 'tentative', 'derived', 'borrowed', 'assumed'])
	})

	it('reads a state right after the bold ID of a list item or a paragraph', () => {
		const text = file('- **R1** (assumed) a\n- **R2**: (tentative) b', '**R3** (assumed) Text.')
		expect(model(text).entries?.map((one) => [one.id, one.state])).toEqual([
			['R1', 'assumed'],
			['R2', 'tentative'],
			['R3', 'assumed'],
		])
		expect(found(text)).toMatchObject(clean)
		// further into the statement it is ordinary text
		expect(entry(file('**R1** It is (assumed) so.'), 'R1')?.state).toBeUndefined()
	})

	it('reads a state alone on the line under a heading, after the comment', () => {
		const text = file('## A\n\n<!-- ail from: me -->\n\n(tentative)\n\nText.', '## B\n\n(assumed)')
		expect(section(text, 'a')?.state).toBe('tentative')
		expect(section(text, 'b')?.state).toBe('assumed')
		expect(found(text)).toMatchObject(clean)
		// the formatter keeps this order
		expect(formatInstructionFile(text, path).status).toBe('canonical')
	})

	it('does not count a state in the heading, further down the section, or another word', () => {
		for (const block of ['## A (assumed)', '## A\n\n(optional)', '## A\n\n(see below)', '## A\n\n(Assumed)']) {
			const text = file(block)
			expect(model(text).sections[1]?.state, block).toBeUndefined()
			expect(found(text), block).toMatchObject(clean)
		}
		const later = file('## A\n\nText.\n\n(assumed)')
		expect(section(later, 'a')?.state).toBeUndefined()
		expect(found(later).failing).toEqual(['state-without-id'])
	})

	it('warns of a state right after the bold ID of a heading, says where it goes, and does not count it', () => {
		for (const heading of ['**UC1** (assumed) — Title', '**UC1**: (assumed) Title', '**UC1** (assumed)']) {
			const text = file(`### ${heading}`)
			expect(section(text, 'UC1')?.state, heading).toBeUndefined()
			const answer = found(text)
			expect(answer, heading).toMatchObject({ failing: [], warnings: ['state-in-heading'] })
			expect(answer.problems[0], heading).toMatchObject({ line: 5, section: 1 })
			expect(answer.problems[0]?.message, heading).toContain('alone on its own line under the heading')
		}
		// a state line under the heading still counts, and the one in the heading is still reported
		const both = file('### **UC1** (assumed) — Title\n\n(tentative)')
		expect(section(both, 'UC1')?.state).toBe('tentative')
		expect(found(both).warnings).toEqual(['state-in-heading'])
	})

	it('reports no other words in a heading, and nothing once the state is moved under it', () => {
		for (const block of [
			'### **UC1** (optional) — Title',
			'### **UC1** Title (assumed)',
			'### UC1 (assumed) — Title',
			'### **UC1** (assumed, beta) — Title',
			'### **UC1** — Title\n\n(assumed)',
		])
			expect(found(file(block)), block).toMatchObject(clean)
	})

	it('warns of a state with qualifiers in a heading, in a file that declares qualifiers', () => {
		const text =
			'---\nmetadata:\n  ail: "0.1"\n  ail.qualifiers: sdd.grade\n---\n\n### **UC1** (assumed, beta) — Title\n'
		expect(found(text)).toMatchObject({ failing: [], warnings: ['state-in-heading'] })
	})

	it('warns of a state that text follows on the next line, and does not count it', () => {
		const text = file('## A\n\n(assumed)\nText.')
		expect(section(text, 'a')?.state).toBeUndefined()
		expect(found(text)).toMatchObject({ failing: [], warnings: ['joined-state'] })
	})

	it('fails a state on text with no id', () => {
		for (const block of ['(assumed) Text.', '- (assumed) item', '## 1.\n\n(assumed)']) {
			const answer = found(file(block))
			expect(answer.failing, block).toEqual(['state-without-id'])
		}
	})
})

describe('which text a state covers: the bold ID decides (D14)', () => {
	it('fails each bold ID under a section with a state that has none, and lists every place', () => {
		const text = file(
			'## A\n\n(assumed)',
			'- **R1** one',
			'### Plain',
			'**R2** two',
			'### **S1** Sub',
			'- **R3** (assumed) three',
		)
		const answer = found(text)
		expect(answer.failing).toEqual(['missing-state', 'missing-state', 'missing-state'])
		expect(answer.problems.map((one) => one.message.split(' ')[0])).toEqual(['`R1`', '`R2`', 'the'])
	})

	it('makes no claim for text with no state above it and none of its own', () => {
		const text = file('## A', '- **R1** one', '### **S1** Sub', 'Text.')
		expect(found(text)).toMatchObject(clean)
		expect(entry(text, 'R1')?.state).toBeUndefined()
	})
})

describe('the record of who or what a state came from (D14)', () => {
	const statement = (state: string, from = '') => file(`**R1** (${state}) a${from && `\n<!-- ail from: ${from} -->`}`)

	it('fails derived and borrowed with no `from`, warns of a settled one, and asks nothing of the others', () => {
		for (const state of ['derived', 'borrowed'])
			expect(found(statement(state)), state).toMatchObject({ failing: ['missing-source'], warnings: [] })
		for (const state of ['approved', 'decided', 'accepted'])
			expect(found(statement(state)), state).toMatchObject({ failing: [], warnings: ['unrecorded-source'] })
		for (const state of ['tentative', 'assumed']) expect(found(statement(state)), state).toMatchObject(clean)
		for (const state of statementStates) expect(found(statement(state, 'x')), state).toMatchObject(clean)
		expect(entry(statement('derived', 'package.json'), 'R1')?.from).toBe('package.json')
	})

	it('holds a section to the same rule', () => {
		expect(found(file('## A\n\n(derived)')).failing).toEqual(['missing-source'])
		expect(found(file('## A\n\n<!-- ail from: x -->\n\n(derived)'))).toMatchObject(clean)
	})
})

describe('the seal of a settled section (D14)', () => {
	const body = (state = 'approved', text = 'Keep it small.', after = '') =>
		file(`## A\n\n<!-- ail from: me -->\n\n(${state})\n\n${text}\n\n### Plain\n\nMore.${after}`)
	const sealed = (text: string) => {
		const answer = sealInstructionSection(text, path, 'a')
		if (answer.status !== 'rewritten') throw new Error(answer.status)
		return answer.text
	}
	const seal = () => /seal: (\w+)/.exec(sealed(body()))![1]!
	const under = (text: string) => text.replace('<!-- ail from: me -->', `<!-- ail seal: ${seal()}; from: me -->`)

	it('warns of a settled section with no seal, and asks none of another state or of a statement', () => {
		for (const state of ['approved', 'decided', 'accepted'])
			expect(found(body(state)), state).toMatchObject({ failing: [], warnings: ['unsealed-section'] })
		for (const state of ['tentative', 'assumed']) expect(found(body(state)), state).toMatchObject(clean)
		expect(found(file('**R1** (approved) a\n<!-- ail from: me -->'))).toMatchObject(clean)
	})

	it('is eight hex digits of the title and the text with no bold ID, through plain subsections', () => {
		expect(fingerprint('')).toBe('811c9dc5')
		expect(section(body(), 'a')?.covered).toBe(fingerprint('## A\nKeep it small.\n### Plain\nMore.'))
		const written = sealed(body())
		expect(section(written, 'a')?.seal).toBe(seal())
		expect(found(written)).toMatchObject(clean)
		expect(sealInstructionSection(written, path, 'a').status).toBe('unchanged')
	})

	it('fails once the covered text changes or grows, until the section is sealed again', () => {
		for (const changed of [
			body('approved', 'Keep it large.'),
			body('approved', 'Keep it small.\n\nAnd new.'),
			body().replace('## A', '## A!'),
			body().replace('More.', 'Less.'),
		]) {
			expect(found(under(changed)).failing).toEqual(['broken-seal'])
			expect(found(sealed(under(changed)))).toMatchObject(clean)
		}
	})

	it('holds through changes of state, layout, comments, and text that has its own bold ID', () => {
		for (const same of [
			body('decided'),
			body('approved', 'Keep   it small.\n\n\n<!-- note -->'),
			body('approved', 'Keep it small.', '\n\n- **R1** (assumed) own'),
			body('approved', 'Keep it small.', '\n\n### **S1** Own\n\n(assumed)\n\nOwn text.'),
		])
			expect(found(under(same))).toMatchObject(clean)
	})

	it('is refused for a section with no settled state, and answers what else stops it', () => {
		expect(sealInstructionSection(body('tentative'), path, 'a')).toEqual({ status: 'not-settled' })
		expect(sealInstructionSection(file('## A'), path, 'a')).toEqual({ status: 'not-settled' })
		expect(sealInstructionSection(body(), path, 'zz')).toEqual({ status: 'not-found' })
		expect(sealInstructionSection('# T\n', path, 'a').status).toBe('not-opted-in')
	})
})

describe('writing the records (D14)', () => {
	const write = (text: string, address: string, key: string, items: string[]) =>
		annotateInstructionId(text, path, address, key, items)

	it('sets the `from` of a section or a statement', () => {
		const text = file('## A\n\n(derived)', '- **R1** (borrowed) one')
		for (const address of ['a', 'R1']) {
			const answer = write(text, address, 'from', ['package.json'])
			expect(answer.status, address).toBe('rewritten')
			if (answer.status === 'rewritten')
				expect(findStatementState(answer.text, path, address)).toMatchObject({ from: 'package.json' })
		}
	})

	it('claims a section for a plugin', () => {
		const answer = write(file('## A'), 'a', 'plugin', ['p:a'])
		expect(answer.status).toBe('rewritten')
		if (answer.status === 'rewritten') expect(model(answer.text).sections[1]?.idPath).toBe('p:a')
	})
})

describe('looking up where a statement came from (D14)', () => {
	const text = file(
		'## A\n\n<!-- ail from: owner 2026-12-23 -->\n\n(tentative)',
		'### Plain',
		'- **R1** (derived) one\n  <!-- ail from: package.json -->\n- **R2** two',
		'### **S1** Own',
		'## B\n\n### Plain',
	)
	const source = (address: string) => findStatementState(text, path, address)

	it('answers the own state and `from`', () => {
		expect(source('R1')).toEqual({
			status: 'found',
			kind: 'entry',
			idPath: 't/a/plain/R1',
			state: 'derived',
			from: 'package.json',
		})
		expect(source('a')).toMatchObject({ kind: 'section', state: 'tentative', from: 'owner 2026-12-23' })
	})

	it('takes the state above for a section named by its anchor, and never for a bold ID', () => {
		expect(source('a/plain')).toEqual({
			status: 'found',
			kind: 'section',
			idPath: 't/a/plain',
			state: 'tentative',
			from: 'owner 2026-12-23',
			inheritedFrom: 't/a',
		})
		for (const address of ['R2', 'S1']) expect(source(address)).not.toHaveProperty('state')
		expect(source('b/plain')).not.toHaveProperty('state')
	})

	it('answers what else stops it', () => {
		expect(source('zz')).toEqual({ status: 'not-found' })
		expect(source('plain')).toMatchObject({ status: 'ambiguous' })
		expect(findStatementState('# T\n', path, 'a').status).toBe('not-opted-in')
	})
})

describe('a subsection with a state of its own (D14)', () => {
	it('is left out of what the section above seals', () => {
		const text = file('## A\n\n(approved)\n\nKept.\n\n### Plain\n\n(assumed)\n\nIts own.')
		expect(section(text, 'a')?.covered).toBe(fingerprint('## A\nKept.'))
	})
})

describe('a record that lists questions in braces (D14)', () => {
	it('is written as given', () => {
		const text = '<!-- ail 0.1 -->\n\n# T\n\n- **N1** (approved) x\n  <!-- ail sdd.decided-by: c -->\n'
		const answer = annotateInstructionId(text, 'x.md', 'N1', 'from', ['cyber-agentkit#744 {Q6, O10}'])
		expect(answer).toMatchObject({
			status: 'rewritten',
			text: expect.stringContaining('from: cyber-agentkit#744 {Q6, O10}'),
		})
	})
})
