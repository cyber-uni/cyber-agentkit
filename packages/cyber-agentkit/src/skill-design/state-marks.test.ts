import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { type ExpectedFile, readEvalSet } from './expected-result.js'
import { inputHashes } from './input-hashes.js'
import { optedInSkill, recordExpected } from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import { readExpectedFile } from './skill-test.js'
import { selectionLines, selectStale } from './stale-cases.js'
import { stateMarks, withoutStateRecords } from './state-marks.js'
import type { InputHashes } from './test-result.js'

const criteria = ['C1', 'C2', 'C3']

/** A recorded skill whose `Style` section, which every outcome case reaches, is `before`. */
function recorded(before: (text: string) => string = (text) => text, status: 'pass' | 'fail' = 'pass') {
	const skill = optedInSkill()
	const path = join(skill.folder, 'SKILL.md')
	const edit = (change: (text: string) => string) => writeFileSync(path, change(readFileSync(path, 'utf8')))
	edit(before)
	recordExpected(readSkill(skill.folder) as SkillFiles, (file) => ({
		...file,
		entries: Object.fromEntries(Object.entries(file.entries).map(([id, entry]) => [id, { ...entry, status }])),
	}))
	const evalSet = readEvalSet(skill.folder, criteria) as NonNullable<ReturnType<typeof readEvalSet>>
	const file = readExpectedFile(skill.folder, evalSet) as ExpectedFile
	const select = () =>
		selectStale(evalSet, inputHashes(readSkill(skill.folder) as SkillFiles, criteria) as InputHashes, file)
	return { edit, select, file }
}

const state = (word: string) => (text: string) =>
	text.replace(/(## Style\n(?:<!--[^\n]*-->\n)?)(?:\(\w+\)\n\n|\n)/, `$1(${word})\n\n`)

describe('state marks in the text a scope reads (D14)', () => {
	it('leaves out a state under a heading, with its blank line', () => {
		expect(withoutStateRecords('## A\n(assumed)\n\nText.\n')).toBe(
			withoutStateRecords('## A\n\nText.\n').replace('\n\n', '\n'),
		)
		expect(withoutStateRecords('## A\n<!-- ail depends: x.md -->\n(decided)\n\nText.\n')).toBe(
			'## A\n<!-- ail depends: x.md -->\nText.\n',
		)
	})

	it('leaves out a state after a bold ID, and the from, seal, and plugin records', () => {
		expect(withoutStateRecords('- **R1** (assumed) Do it.')).toBe('- **R1** Do it.')
		expect(withoutStateRecords('<!-- ail from: a.md; seal: 01ab -->\nText.')).toBe('Text.')
		expect(withoutStateRecords('<!-- ail plugin: p:x; depends: y.md -->')).toBe('<!-- ail depends: y.md -->')
	})

	it('keeps a parenthesized word that is no state mark', () => {
		const text = 'He (assumed) it.\n\n(assumed)\n\n**R1** (maybe) x'
		expect(withoutStateRecords(text)).toBe(text)
	})

	it('names each mark by the heading or bold ID it is on', () => {
		expect(stateMarks('## Style\n(decided)\n\n- **R1** (assumed) x').map((mark) => [mark.on, mark.state])).toEqual([
			['Style', 'decided'],
			['R1', 'assumed'],
		])
	})
})

describe('a change of state against a recorded result (D14)', () => {
	it('leaves a passing result current, and reports the state that changed', () => {
		const { edit, select } = recorded(state('assumed'))
		edit(state('approved'))
		const selection = select()
		expect(selection.stale).toEqual([])
		expect(selection.statesChanged).toEqual(['state of SKILL.md#Style: assumed → approved'])
		expect(selectionLines(selection).join('\n')).toContain('state of SKILL.md#Style: assumed → approved')
	})

	it('counts a result recorded without states as having had none', () => {
		const { edit, select } = recorded()
		edit(state('decided'))
		const selection = select()
		expect(selection.stale).toEqual([])
		expect(selection.statesChanged).toEqual(['state of SKILL.md#Style: none → decided'])
	})

	it('makes a failing result stale', () => {
		const { edit, select } = recorded(state('assumed'), 'fail')
		expect(select().stale).toEqual([])
		edit(state('decided'))
		const selection = select()
		expect(selection.stale.length).toBeGreaterThan(0)
		expect(selection.scopes[0]?.inputsChanged).toContain('state of SKILL.md#Style: assumed → decided')
	})

	it('records the states a result ran with', () => {
		const { file } = recorded(state('assumed'))
		expect(Object.values(file.entries).some((entry) => entry.hashes?.states?.['SKILL.md#Style'] === 'assumed')).toBe(
			true,
		)
	})

	it('never counts a from or a seal', () => {
		const { edit, select } = recorded()
		edit((text) => text.replace(/(## Style\n(?:<!--[^\n]*-->\n)?)/, '$1<!-- ail from: docs/a.md; seal: 0a1b2c3d -->\n'))
		expect(select().stale).toEqual([])
	})
})

/** `SKILL.md` declaring two qualifier slots, with one statement under `Style` that holds `mark`. */
const qualified = (mark: string) => (text: string) =>
	text
		.replace('  ail: "0.1"\n', '  ail: "0.1"\n  ail.qualifiers: sdd.grade, sdd.class\n')
		.replace('Keep lines short.\n', `Keep lines short.\n\n- **R1** ${mark} Say less.\n`)
const remark = (from: string, to: string) => (text: string) => text.replace(`**R1** ${from}`, `**R1** ${to}`)

describe('qualifiers beside a state', () => {
	const declaring = '---\nmetadata:\n  ail: "0.1"\n  ail.qualifiers: sdd.grade\n---\n\n'

	it('are left out of a hash, with the declaration, in a file that declares them', () => {
		const plain = '---\nmetadata:\n  ail: "0.1"\n---\n\n- **R1** a\n- **R2** b'
		expect(withoutStateRecords(`${declaring}- **R1** (decided, beta) a\n- **R2** (-, beta) b`)).toBe(plain)
		expect(withoutStateRecords('- **R1** (decided, beta) a', true)).toBe('- **R1** a')
	})

	it('hash as written in a file that declares none, as before', () => {
		const text = '- **R1** (decided, see below) a\n- **R2** (-, x) b'
		expect(withoutStateRecords(text)).toBe(text)
	})

	it('leave a passing result current when only a qualifier changes, is added, or is removed', () => {
		for (const [from, to, change] of [
			['(assumed, beta)', '(assumed, rc)', 'assumed, beta → assumed, rc'],
			['(assumed)', '(assumed, beta)', 'assumed → assumed, beta'],
			['(-, beta)', '(-, rc)', '-, beta → -, rc'],
		] as const) {
			const { edit, select } = recorded(qualified(from))
			edit(remark(from, to))
			const selection = select()
			expect(selection.stale).toEqual([])
			expect(selection.statesChanged).toEqual([`state of SKILL.md#R1: ${change}`])
		}
	})

	it('leave a passing result current when the first qualifier brings its declaration', () => {
		const { edit, select } = recorded((text) =>
			text.replace('Keep lines short.\n', 'Keep lines short.\n\n- **R1** (assumed) Say less.\n'),
		)
		edit((text) =>
			remark('(assumed)', '(assumed, beta)')(text.replace('  ail: "0.1"\n', '$&  ail.qualifiers: sdd.grade\n')),
		)
		expect(select().stale).toEqual([])
	})

	it('make a failing result stale when one changes', () => {
		const { edit, select } = recorded(qualified('(assumed, beta)'), 'fail')
		expect(select().stale).toEqual([])
		edit(remark('(assumed, beta)', '(assumed, rc)'))
		expect(select().stale.length).toBeGreaterThan(0)
	})

	it('leave the words counted', () => {
		const { edit, select } = recorded(qualified('(assumed, beta)'))
		edit((text) => text.replace('Say less.', 'Say more.'))
		expect(select().stale.length).toBeGreaterThan(0)
	})
})
