import { expect, it } from 'vitest'
import { checkInstructionFile } from './check-instruction-file.js'
import * as fixtures from './instruction-fixtures.js'
import { parseInstructionFile } from './parse-instruction-file.js'

const head = '<!-- instruction-lang: 1.0 -->\n# T\n'

it('E1: a file that does not opt in is not opted in', () => {
	expect(checkInstructionFile('# Plain\n\n## A\n<!-- id: a -->\n', 'AGENTS.md')).toEqual({ optedIn: false })
})

it('E2: a duplicate id, an invalid id, and an unresolved edge are failing', () => {
	const duplicate = `${head}## A\n<!-- id: a -->\n## B\n<!-- id: a -->\n`
	const result = checkInstructionFile(duplicate, 'AGENTS.md')
	expect(result).toMatchObject({ optedIn: true, warnings: [] })
	expect(result.optedIn && result.failing.map((p) => p.code)).toEqual(['duplicate-id'])
	const invalid = checkInstructionFile(`${head}## A\n<!-- id: 1a -->\n`, 'AGENTS.md')
	expect(invalid.optedIn && invalid.failing.map((p) => p.code)).toEqual(['invalid-id'])
	const own = checkInstructionFile(`${head}## A\n<!-- id: a; depends: #nope -->\n`, 'AGENTS.md')
	expect(own.optedIn && own.failing.map((p) => p.code)).toEqual(['unresolved-edge'])
	const other = `${head}## A\n<!-- id: a; depends: docs/x.md#y, docs/missing.md -->\n`
	const lookup = (path: string) =>
		path === 'docs/x.md' ? { model: parseInstructionFile(`${head}## Y\n<!-- id: z -->\n`, path) } : undefined
	const through = checkInstructionFile(other, 'AGENTS.md', lookup)
	expect(through.optedIn && through.failing.map((p) => p.message)).toEqual([
		expect.stringContaining('docs/x.md#y'),
		expect.stringContaining('docs/missing.md'),
	])
	const unlooked = checkInstructionFile(other, 'AGENTS.md')
	expect(unlooked.optedIn && unlooked.failing).toEqual([])
})

it('E3: an extra id, reserved syntax, and trailing text are warnings only', () => {
	const result = checkInstructionFile(`${head}## A\n<!-- id: a, b -->\n`, 'AGENTS.md')
	expect(result.optedIn && result.failing).toEqual([])
	expect(result.optedIn && result.warnings.map((p) => p.code)).toEqual(['extra-id'])
	const trailing = checkInstructionFile(`${head}## A\n<!-- id: a --> tail\n`, 'AGENTS.md')
	expect(trailing.optedIn && trailing.warnings.map((p) => p.code)).toEqual(['trailing-text'])
	const reserved = checkInstructionFile(`${head}## A\n<!-- id: a; x-note: 1 -->\n`, 'AGENTS.md')
	expect(reserved.optedIn && reserved.failing).toEqual([])
	expect(reserved.optedIn && reserved.warnings.map((p) => p.code)).toEqual(['reserved-syntax'])
})

it('E4: the result is the same each time and holds no model', () => {
	const text = `${head}## A\n<!-- id: a -->\n## B\n<!-- id: a -->\n`
	const first = checkInstructionFile(text, 'AGENTS.md')
	expect(checkInstructionFile(text, 'AGENTS.md')).toEqual(first)
	expect(Object.keys(first).sort()).toEqual(['failing', 'optedIn', 'warnings'])
})

it('E5: each problem carries its line, its section, and whether it fails or warns', () => {
	const text = `${head}## A\n<!-- id: a -->\n## B\n<!-- id: a, c -->\n`
	const result = checkInstructionFile(text, 'AGENTS.md')
	if (!result.optedIn) throw new Error('not opted in')
	expect(result.failing).toEqual([
		expect.objectContaining({ severity: 'error', code: 'duplicate-id', line: 6, section: 2 }),
	])
	expect(result.warnings).toEqual([
		expect.objectContaining({ severity: 'warning', code: 'extra-id', line: 6, section: 2 }),
	])
})

it('E6: an annotation key the reader does not know is a warning, and does not fail the check', () => {
	const result = checkInstructionFile(`${head}## A\n<!-- id: a; owner: me -->\n`, 'AGENTS.md')
	if (!result.optedIn) throw new Error('not opted in')
	expect(result.failing).toEqual([])
	expect(result.warnings).toEqual([
		expect.objectContaining({ severity: 'warning', code: 'unknown-key', line: 4, section: 1 }),
	])
	const reserved = checkInstructionFile(`${head}## A\n<!-- id: a; x-owner: me -->\n`, 'AGENTS.md')
	expect(reserved.optedIn && reserved.warnings.map((p) => p.code)).toEqual(['reserved-syntax'])
})

it('E7: a core key is never an unknown key; one with no effect is an unplaced-key warning', () => {
	const codes = (text: string) => {
		const result = checkInstructionFile(text, 'AGENTS.md')
		if (!result.optedIn) throw new Error('not opted in')
		expect(result.failing).toEqual([])
		return result.warnings.map((p) => [p.code, p.line])
	}
	expect(codes('<!-- instruction-lang: 1.0; id: top -->\n# T\n')).toEqual([['unplaced-key', 1]])
	expect(codes('<!-- instruction-lang: 1.0 -->\n<!-- id: top -->\n# T\n')).toEqual([['unplaced-key', 2]])
	expect(codes(`${head}## A\n<!-- id: a; instruction-lang: 2.0 -->\n`)).toEqual([['unplaced-key', 4]])
	expect(codes('<!-- instruction-lang: 1.0 -->\n<!-- instruction-lang: 2.0 -->\n# T\n')).toEqual([])
	const message = checkInstructionFile('<!-- instruction-lang: 1.0; id: top -->\n# T\n', 'AGENTS.md')
	expect(message.optedIn && message.warnings[0]?.message).not.toContain('not known')
})

it('E8: the same id under different parents is no problem, and under one parent it is failing', () => {
	const scoped = `${head}## A\n<!-- id: a -->\n### R\n<!-- id: r -->\n## B\n<!-- id: b -->\n### R\n<!-- id: r -->\n`
	expect(checkInstructionFile(scoped, 'AGENTS.md')).toEqual({ optedIn: true, failing: [], warnings: [] })
	const same = `${head}## A\n<!-- id: a -->\n### R\n<!-- id: r -->\n### S\n<!-- id: r -->\n`
	const result = checkInstructionFile(same, 'AGENTS.md')
	expect(result.optedIn && result.failing.map((p) => p.code)).toEqual(['duplicate-id'])
})

it('E9: an edge whose address matches sections under different parents is failing, and lists each full id path', () => {
	const text = `${head}## A\n<!-- id: a -->\n### R\n<!-- id: r; depends: #r, #b/r -->\n## B\n<!-- id: b -->\n### R\n<!-- id: r -->\n`
	const result = checkInstructionFile(text, 'AGENTS.md')
	if (!result.optedIn) throw new Error('not opted in')
	expect(result.failing).toHaveLength(1)
	expect(result.failing[0]).toMatchObject({ code: 'unresolved-edge', severity: 'error' })
	expect(result.failing[0]?.message).toContain('`a/r`, `b/r`')
})

it('E10: in the always-loaded profile a namespace is no problem, and a duplicate shares the namespace and the bare id', () => {
	expect(checkInstructionFile(fixtures.namespacedAgents, 'AGENTS.md')).toEqual({
		optedIn: true,
		failing: [],
		warnings: [],
	})
	const same = `${fixtures.namespacedAgents}\n## X\n<!-- id: buddy-agent-harness:delegation -->\n`
	const result = checkInstructionFile(same, 'AGENTS.md')
	expect(result.optedIn && result.failing.map((p) => p.code)).toEqual(['duplicate-id'])
})

it('E11: a namespace in a frontmatter file fails as an invalid id', () => {
	const skill = `---\nname: s\ndescription: d\nmetadata:\n  instruction-lang: "1.0"\n---\n# S\n\n## A\n<!-- id: plug:a -->\n`
	const result = checkInstructionFile(skill, 'SKILL.md')
	expect(result.optedIn && result.failing.map((p) => p.code)).toEqual(['invalid-id'])
	const reference = checkInstructionFile(fixtures.namespacedAgents, 'references/notes.md')
	expect(reference.optedIn && reference.failing.map((p) => p.code)).toContain('invalid-id')
})

it('E12: a managed region at the end of the file is reported as an info that fails nothing', () => {
	const done = checkInstructionFile(
		`${head}\n## A\n<!-- id: a -->\n\nText.\n\n<!-- x:begin -->\nB.\n<!-- x:end -->\n`,
		'AGENTS.md',
	)
	expect(done).toMatchObject({ optedIn: true, failing: [], warnings: [{ code: 'excluded-region', severity: 'info' }] })
})

it('E13: a failing unresolved edge carries its reason, ambiguous or missing-section', () => {
	const text = `${head}## A\n<!-- id: a -->\n### R\n<!-- id: r; depends: #r, #nothing -->\n## B\n<!-- id: b -->\n### R\n<!-- id: r -->\n`
	const result = checkInstructionFile(text, 'AGENTS.md')
	if (!result.optedIn) throw new Error('not opted in')
	expect(result.failing.map((p) => p.reason).sort()).toEqual(['ambiguous', 'missing-section'])
})
