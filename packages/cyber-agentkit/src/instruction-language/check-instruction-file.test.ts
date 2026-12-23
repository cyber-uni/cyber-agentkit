import { expect, it } from 'vitest'
import { checkInstructionFile, checkInstructionModel } from './check-instruction-file.js'
import * as fixtures from './instruction-fixtures.js'
import { parseInstructionFile } from './parse-instruction-file.js'

const head = '<!-- ail 1.0 -->\n# T\n'

it('E1: a file that does not opt in is not opted in', () => {
	expect(checkInstructionFile('# Plain\n\n## A\n', 'AGENTS.md')).toEqual({ optedIn: false })
})

it('E2: a duplicate id, an invalid id, and an unresolved edge are failing', () => {
	const duplicate = `${head}## A\n<!-- ail id: a -->\n## B\n<!-- ail id: a -->\n`
	const result = checkInstructionFile(duplicate, 'AGENTS.md')
	expect(result).toMatchObject({ optedIn: true, warnings: [] })
	expect(result.optedIn && result.failing.map((p) => p.code)).toEqual(['duplicate-id'])
	const invalid = checkInstructionFile(`${head}## A\n<!-- ail id: 1a -->\n`, 'AGENTS.md')
	expect(invalid.optedIn && invalid.failing.map((p) => p.code)).toEqual(['invalid-id'])
	const own = checkInstructionFile(`${head}## A\n<!-- ail id: a; depends: #nope -->\n`, 'AGENTS.md')
	expect(own.optedIn && own.failing.map((p) => p.code)).toEqual(['unresolved-edge'])
	const other = `${head}## A\n<!-- ail id: a; depends: docs/x.md#y, docs/missing.md -->\n`
	const lookup = (path: string) =>
		path === 'docs/x.md' ? { model: parseInstructionFile(`${head}## Y\n<!-- ail id: z -->\n`, path) } : undefined
	const through = checkInstructionFile(other, 'AGENTS.md', lookup)
	expect(through.optedIn && through.failing.map((p) => p.message)).toEqual([
		expect.stringContaining('docs/x.md#y'),
		expect.stringContaining('docs/missing.md'),
	])
	const unlooked = checkInstructionFile(other, 'AGENTS.md')
	expect(unlooked.optedIn && unlooked.failing).toEqual([])
})

it('E3: an extra id, reserved syntax, and trailing text are warnings only', () => {
	const result = checkInstructionFile(`${head}## A\n<!-- ail id: a, b -->\n`, 'AGENTS.md')
	expect(result.optedIn && result.failing).toEqual([])
	expect(result.optedIn && result.warnings.map((p) => p.code)).toEqual(['extra-id'])
	const trailing = checkInstructionFile(`${head}## A\n<!-- ail id: a --> tail\n`, 'AGENTS.md')
	expect(trailing.optedIn && trailing.warnings.map((p) => p.code)).toEqual(['trailing-text'])
	const reserved = checkInstructionFile(`${head}## A\n<!-- ail id: a; depends: "my file.md" -->\n`, 'AGENTS.md')
	expect(reserved.optedIn && reserved.failing).toEqual([])
	expect(reserved.optedIn && reserved.warnings.map((p) => p.code)).toEqual(['reserved-syntax'])
})

it('E4: the result is the same each time and holds no model', () => {
	const text = `${head}## A\n<!-- ail id: a -->\n## B\n<!-- ail id: a -->\n`
	const first = checkInstructionFile(text, 'AGENTS.md')
	expect(checkInstructionFile(text, 'AGENTS.md')).toEqual(first)
	expect(Object.keys(first).sort()).toEqual(['failing', 'optedIn', 'warnings'])
})

it('E5: each problem carries its line, its section, and whether it fails or warns', () => {
	const text = `${head}## A\n<!-- ail id: a -->\n## B\n<!-- ail id: a, c -->\n`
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
	const result = checkInstructionFile(`${head}## A\n<!-- ail id: a; owner: me -->\n`, 'AGENTS.md')
	if (!result.optedIn) throw new Error('not opted in')
	expect(result.failing).toEqual([])
	expect(result.warnings).toEqual([
		expect.objectContaining({ severity: 'warning', code: 'unknown-key', line: 4, section: 1 }),
	])
	const reserved = checkInstructionFile(`${head}## A\n<!-- ail id: a; depends: "my file.md" -->\n`, 'AGENTS.md')
	expect(reserved.optedIn && reserved.warnings.map((p) => p.code)).toEqual(['reserved-syntax'])
	// the `x-` form is no longer reserved: it is an unknown bare key
	const prefixed = checkInstructionFile(`${head}## A\n<!-- ail id: a; x-owner: me -->\n`, 'AGENTS.md')
	expect(prefixed.optedIn && prefixed.warnings.map((p) => p.code)).toEqual(['unknown-key'])
})

it('E7: a core key is never an unknown key; one with no effect is an unplaced-key warning', () => {
	const codes = (text: string) => {
		const result = checkInstructionFile(text, 'AGENTS.md')
		if (!result.optedIn) throw new Error('not opted in')
		expect(result.failing).toEqual([])
		return result.warnings.map((p) => [p.code, p.line])
	}
	expect(codes('<!-- ail 1.0; id: top -->\n# T\n')).toEqual([['unplaced-key', 1]])
	expect(codes('<!-- ail 1.0 -->\n<!-- ail id: top -->\n# T\n')).toEqual([['unplaced-key', 2]])
	expect(codes('<!-- ail 1.0 -->\n<!-- ail 2.0 -->\n# T\n')).toEqual([])
	const message = checkInstructionFile('<!-- ail 1.0; id: top -->\n# T\n', 'AGENTS.md')
	expect(message.optedIn && message.warnings[0]?.message).not.toContain('not known')
})

it('E8: the same id under different parents is no problem, and under one parent it is failing', () => {
	const scoped = `${head}## A\n<!-- ail id: a -->\n### R\n<!-- ail id: r -->\n## B\n<!-- ail id: b -->\n### R\n<!-- ail id: r -->\n`
	expect(checkInstructionFile(scoped, 'AGENTS.md')).toEqual({ optedIn: true, failing: [], warnings: [] })
	const same = `${head}## A\n<!-- ail id: a -->\n### R\n<!-- ail id: r -->\n### S\n<!-- ail id: r -->\n`
	const result = checkInstructionFile(same, 'AGENTS.md')
	expect(result.optedIn && result.failing.map((p) => p.code)).toEqual(['duplicate-id'])
})

it('E9: an edge whose address matches sections under different parents is failing, and lists each full id path', () => {
	const text = `${head}## A\n<!-- ail id: a -->\n### R\n<!-- ail id: r; depends: #r, #b/r -->\n## B\n<!-- ail id: b -->\n### R\n<!-- ail id: r -->\n`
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
	const same = `${fixtures.namespacedAgents}\n## X\n<!-- ail id: buddy-agent-harness:delegation -->\n`
	const result = checkInstructionFile(same, 'AGENTS.md')
	expect(result.optedIn && result.failing.map((p) => p.code)).toEqual(['duplicate-id'])
})

it('E11: a namespace in a frontmatter file fails as an invalid id', () => {
	const skill = `---\nname: s\ndescription: d\nmetadata:\n  ail: "1.0"\n---\n# S\n\n## A\n<!-- ail id: plug:a -->\n`
	const result = checkInstructionFile(skill, 'SKILL.md')
	expect(result.optedIn && result.failing.map((p) => p.code)).toEqual(['invalid-id'])
	const reference = checkInstructionFile(fixtures.namespacedAgents, 'references/notes.md')
	expect(reference.optedIn && reference.failing.map((p) => p.code)).toContain('invalid-id')
})

it('E12: a managed region at the end of the file is reported as an info that fails nothing', () => {
	const done = checkInstructionFile(
		`${head}\n## A\n<!-- ail id: a -->\n\nText.\n\n<!-- x:begin -->\nB.\n<!-- x:end -->\n`,
		'AGENTS.md',
	)
	expect(done).toMatchObject({ optedIn: true, failing: [], warnings: [{ code: 'excluded-region', severity: 'info' }] })
})

it('E13: a failing unresolved edge carries its reason, ambiguous or missing-section', () => {
	const text = `${head}## A\n<!-- ail id: a -->\n### R\n<!-- ail id: r; depends: #r, #nothing -->\n## B\n<!-- ail id: b -->\n### R\n<!-- ail id: r -->\n`
	const result = checkInstructionFile(text, 'AGENTS.md')
	if (!result.optedIn) throw new Error('not opted in')
	expect(result.failing.map((p) => p.reason).sort()).toEqual(['ambiguous', 'missing-section'])
})

it("E14: a prefixed key is another tool's and never warns; an unknown bare key still does", () => {
	const result = checkInstructionFile(`${head}## A\n<!-- ail id: a; sdd.state: ready; owner: me -->\n`, 'AGENTS.md')
	if (!result.optedIn) throw new Error('not opted in')
	expect(result.failing).toEqual([])
	expect(result.warnings.map((p) => [p.code, p.message.includes('`owner`')])).toEqual([['unknown-key', true]])
	// a prefixed key on an entry or in a comment of its own at the top of the file says nothing either
	const placed = checkInstructionFile(
		'<!-- ail 1.0 -->\n<!-- ail sdd.state: ready -->\n# T\n\nText.\n<!-- ail sdd.x: 1 -->\n',
		'AGENTS.md',
	)
	expect(placed).toEqual({ optedIn: true, failing: [], warnings: [] })
})

it('E15: an entry id declared twice in a section, equal to a nested section id, or with a namespace, fails', () => {
	const codes = (body: string) => {
		const result = checkInstructionFile(`${head}${body}`, 'AGENTS.md')
		if (!result.optedIn) throw new Error('not opted in')
		return result.failing.map((p) => [p.code, p.line])
	}
	expect(codes('## A\n<!-- ail id: a -->\n\nOne.\n<!-- ail id: x -->\n\nTwo.\n<!-- ail id: x -->\n')).toEqual([
		['duplicate-id', 10],
	])
	expect(codes('## A\n<!-- ail id: a -->\n\nOne.\n<!-- ail id: r -->\n\n### R\n<!-- ail id: r -->\n')).toEqual([
		['duplicate-id', 10],
	])
	expect(codes('## A\n<!-- ail id: a -->\n\nOne.\n<!-- ail id: p:x -->\n')).toEqual([['invalid-id', 7]])
	expect(
		codes(
			'## A\n<!-- ail id: a -->\n\nOne.\n<!-- ail id: UC7.1 -->\n\n## B\n<!-- ail id: b -->\n\nTwo.\n<!-- ail id: UC7.1 -->\n',
		),
	).toEqual([])
})

it('E16: an edge from an entry that names nothing, or is ambiguous, fails as a section edge does', () => {
	const text = `${head}## A\n<!-- ail id: a -->\n\nOne.\n<!-- ail depends: #gone -->\n\n## B\n<!-- ail id: b -->\n### R\n<!-- ail id: r -->\n## C\n<!-- ail id: c -->\n### R\n<!-- ail id: r -->\n\n- item\n  <!-- ail depends: #r, #b/r -->\n`
	const result = checkInstructionFile(text, 'AGENTS.md')
	if (!result.optedIn) throw new Error('not opted in')
	expect(result.failing.map((p) => [p.code, p.reason, p.line])).toEqual([
		['unresolved-edge', 'missing-section', 7],
		['unresolved-edge', 'ambiguous', 19],
	])
	// an edge from an entry to a declared entry resolves
	const ok = checkInstructionFile(
		`${head}## A\n<!-- ail id: a -->\n\nOne.\n<!-- ail id: UC1.1; depends: #a/UC1.2 -->\n\nTwo.\n<!-- ail id: UC1.2 -->\n`,
		'AGENTS.md',
	)
	expect(ok).toEqual({ optedIn: true, failing: [], warnings: [] })
})

it('E17: the untagged forms are not read, so such a file is not opted in and nothing warns of them', () => {
	for (const text of [
		'<!-- instruction-lang: 1.0 -->\n# T\n\n## A\n<!-- id: a -->\n',
		'---\nname: x\nmetadata:\n  instruction-lang: "1.0"\n---\n# T\n',
	]) {
		expect(checkInstructionFile(text, 'SKILL.md')).toEqual({ optedIn: false })
	}
})

it('E18: a bare version after a heading or an entry has no effect and warns, without failing', () => {
	const result = checkInstructionFile(`${head}## A\n<!-- ail 2.0; id: a -->\n\nText.\n<!-- ail 3.0 -->\n`, 'AGENTS.md')
	if (!result.optedIn) throw new Error('not opted in')
	expect(result.failing).toEqual([])
	expect(result.warnings.map((p) => [p.code, p.severity, p.line])).toEqual([
		['unplaced-version', 'warning', 4],
		['unplaced-version', 'warning', 7],
	])
})

it('E19: a tagged comment that follows nothing it can describe is a warning with its line, and fails nothing (R21)', () => {
	const text = `${head}## A\n<!-- ail id: a -->\n\nText.\n\n<!-- ail id: lost; depends: #zz -->\n`
	const result = checkInstructionFile(text, 'AGENTS.md')
	if (!result.optedIn) throw new Error('not opted in')
	expect(result.failing).toEqual([])
	expect(result.warnings.map((p) => [p.code, p.severity, p.line])).toEqual([['unplaced-annotation', 'warning', 8]])
	// the one an untagged comment would be is another tool's, and says nothing
	const other = checkInstructionFile(`${head}## A\n<!-- ail id: a -->\n\nText.\n\n<!-- toc: false -->\n`, 'AGENTS.md')
	if (!other.optedIn) throw new Error('not opted in')
	expect(other.warnings).toEqual([])
})

it('E30: carries the reason of an edge and of a mention written with a short key, and of two on one line (instruction-model/imports R19)', () => {
	const dup =
		'<!-- ail 1.0 -->\n# D\n\n## A\n<!-- ail id: a -->\n\n### X\n<!-- ail id: x -->\n\n## B\n<!-- ail id: b -->\n\n### X\n<!-- ail id: x -->\n'
	const text = '<!-- ail 1.0; imports.k: dup.md; depends: k#x, k#none -->\n# T\n\nSee [k#x] and [k#none].\n'
	const checked = checkInstructionFile(text, 't.md', () => ({ model: parseInstructionFile(dup, 'dup.md') }))
	expect(checked.optedIn && checked.failing.map(({ code, reason }) => [code, reason])).toEqual([
		['unresolved-edge', 'ambiguous'],
		['unresolved-edge', 'missing-section'],
		['unresolved-mention', 'ambiguous'],
		['unresolved-mention', 'missing-section'],
	])
})

it('E31: says that another file cannot be read when its front matter writes a declaration twice (instruction-model/imports R5)', () => {
	const checked = checkInstructionFile('<!-- ail 1.0; depends: o.md#a -->\n# T\n', 't.md', () => ({
		model: undefined,
		repeated: true,
	}))
	expect(checked).toMatchObject({
		failing: [{ code: 'unresolved-edge', reason: 'repeated-declaration', message: expect.stringContaining('twice') }],
	})
	expect(JSON.stringify(checked)).not.toContain('opt in')
})

it('E23: two entries that would get the same address fail the check, however the section is addressed (R17, R56)', () => {
	const text = `${head}## A\n<!-- ail id: a -->\n\nOne.\n<!-- ail id: x -->\n\n### Sub\n\nTwo.\n<!-- ail id: x -->\n`
	const result = checkInstructionFile(text, 'AGENTS.md')
	if (!result.optedIn) throw new Error('not opted in')
	expect(result.failing.map((p) => [p.code, p.line])).toEqual([['duplicate-id', 12]])
})

it('E20: a tagged comment before the first heading of a file that opts in through front matter is a warning with its line (R21)', () => {
	const text = '---\nname: s\nmetadata:\n  ail: "1.0"\n---\n<!-- ail depends: missing.md; id: q -->\n# T\n'
	const result = checkInstructionFile(text, 'AGENTS.md')
	if (!result.optedIn) throw new Error('not opted in')
	expect(result.failing).toEqual([])
	expect(result.warnings.map((p) => [p.code, p.severity, p.line])).toEqual([['unplaced-annotation', 'warning', 6]])
})

it('E22: an unknown metadata.ail version is a failing unknown-version (instruction-check R25, #755)', () => {
	const result = checkInstructionFile('---\nmetadata:\n  ail: "2.0"\n---\n# T\n', 'S.md')
	if (!result.optedIn) throw new Error('not opted in')
	expect(result.failing.map((p) => p.code)).toEqual(['unknown-version'])
	expect(result.warnings).toEqual([])
	const quoted = checkInstructionFile('---\nmetadata:\n  ail: "1.0"\n---\n# T\n', 'S.md')
	expect(quoted).toEqual({ optedIn: true, failing: [], warnings: [] })
})

it('E21: checking a model read already answers what checking its text answers (instruction-format R17)', () => {
	const lookup = (path: string) =>
		path === 'docs/x.md' ? { model: parseInstructionFile(`${head}## Y\n<!-- ail id: z -->\n`, path) } : undefined
	for (const text of [
		`${head}## A\n<!-- ail id: a -->\n## B\n<!-- ail id: a; depends: #nope; x-k: v -->\n`,
		`${head}## A\n<!-- ail id: a; depends: docs/x.md#y, docs/missing.md -->\n`,
		`${head}## A\n<!-- ail id: a -->\n`,
	]) {
		const model = parseInstructionFile(text, 'AGENTS.md')
		if (!model) throw new Error('not opted in')
		expect(checkInstructionModel(model, lookup)).toEqual(checkInstructionFile(text, 'AGENTS.md', lookup))
	}
})

it('E29: a `;` inside an annotation value warns malformed-annotation with its line, and keeps the entry and its keys', () => {
	const text = `${head}## A\n<!-- ail id: a; oops -->\n\nFirst paragraph.\n<!-- ail id: b; sdd.from: F1: x; y -->\n`
	const result = checkInstructionFile(text, 'AGENTS.md')
	expect(result.optedIn && result.failing).toEqual([])
	expect(result.optedIn && result.warnings.map((p) => [p.code, p.severity, p.line])).toEqual([
		['malformed-annotation', 'warning', 4],
		['malformed-annotation', 'warning', 7],
	])
	const model = parseInstructionFile(text, 'AGENTS.md')
	expect(model?.sections.map((section) => section.id)).toContain('a')
	expect(model?.keys.map((key) => [key.key, key.values])).toEqual([['sdd.from', ['F1: x']]])
})

it('E24: a reference edge from a section or an entry goes unchecked and is no problem (R29, R18, N4)', () => {
	const text = `${head}## A\n<!-- ail id: a; depends: ref:missing, ref:missing#x -->\n\nText.\n<!-- ail depends: ref:missing -->\n`
	const none = () => undefined
	expect(checkInstructionFile(text, 'AGENTS.md', none)).toEqual({ optedIn: true, failing: [], warnings: [] })
})

it('E25: a tagged comment with no part that can be read is a warning that names its line and parts', () => {
	const head = '<!-- ail 1.0 -->\n# T\n\n'
	const warned = (comment: string) => {
		const result = checkInstructionFile(`${head}${comment}\n\nText.\n`, 'AGENTS.md')
		if (!result.optedIn) throw new Error('not opted in')
		expect(result.failing).toEqual([])
		return result.warnings.map((p) => [p.code, p.line])
	}

	for (const comment of ['<!-- ail a.b.c: x -->', '<!-- ail id -->', '<!-- ail id: -->', '<!-- ail not a key -->'])
		expect(warned(comment), comment).toEqual([['unreadable-annotation', 4]])
	for (const comment of ['<!-- ail -->', '<!-- toc: false -->', '<!-- ailment: x -->'])
		expect(warned(comment), comment).toEqual([])
})

it('E26: a front matter edge that resolves to nothing fails the check, and one that resolves passes (R31)', () => {
	const file = (depends: string) => `---\nmetadata:\n  ail: "1.0"\n  ail.depends: "${depends}"\n---\n# T\n`
	const files = (path: string) => (path === 'there.md' ? { model: undefined } : undefined)
	const gone = checkInstructionFile(file('there.md, gone.md'), 'S.md', files)
	if (!gone.optedIn) throw new Error('not opted in')
	expect(gone.failing.map((p) => [p.code, p.line])).toEqual([['unresolved-edge', 4]])
	expect(checkInstructionFile(file('there.md'), 'S.md', files)).toEqual({ optedIn: true, failing: [], warnings: [] })
})
