import { describe, expect, it } from 'vitest'
import type { InstructionModel } from './instruction-model.js'
import { parseInstructionFile } from './parse-instruction-file.js'
import { findRepeatedDeclaration } from './repeated-declaration.js'
import { resolveInstructionEdges } from './resolve-edges.js'

const files: Record<string, string> = {
	'references/controller.md':
		'<!-- ail 1.0 -->\n# C\n\n## Setup\n<!-- ail id: setup -->\n\n- **R1** one\n- **R2** two\n',
	'references/plain.md': '# Plain\n',
	ctl: 'a file with the name of a short key\n',
}
const lookup = (path: string) => {
	const text = files[path]
	return text === undefined ? undefined : { model: parseInstructionFile(text, path) }
}
/** The model of an opted-in file, in the front matter form and in the comment form, with the edges resolved. */
const forms = (
	keys: Record<string, string>,
	body = '# T\n',
): { front: InstructionModel; comment: InstructionModel } => {
	const front = Object.entries(keys).map(([key, value]) => `  "ail.${key}": ${JSON.stringify(value)}\n`)
	const comment = Object.entries(keys).map(([key, value]) => `; ${key}: ${value}`)
	const read = (text: string) =>
		resolveInstructionEdges(parseInstructionFile(text, 'SKILL.md') as InstructionModel, lookup)
	return {
		front: read(`---\nmetadata:\n  ail: "1.0"\n${front.join('')}---\n${body}`),
		comment: read(`<!-- ail 1.0${comment.join('')} -->\n${body}`),
	}
}
const each = (keys: Record<string, string>, body: string | undefined, check: (model: InstructionModel) => void) => {
	const { front, comment } = forms(keys, body)
	check(front)
	check(comment)
}
const codes = (model: InstructionModel) => model.problems.map(({ code }) => code)
const ctl = { 'imports.ctl': 'references/controller.md' }

describe('a short key stands for its target (instruction-model K17, imports R1, R2, R19)', () => {
	it('E1: in a dependency, bare or with an address, a group, and a range (R1, R19)', () => {
		each(
			ctl,
			'# T\n<!-- ail id: t; depends: ctl, ctl#setup, ctl#{setup, setup/R1}, ctl#{R1..R2} -->\n',
			({ edges, problems }) => {
				expect(problems).toEqual([])
				expect(
					edges.map(({ target, key, standsFor, path, id, status }) => [target, key, standsFor, path, id, status]),
				).toEqual(
					[
						['ctl', undefined],
						['ctl#setup', 'setup'],
						['ctl#setup', 'setup'],
						['ctl#setup/R1', 'setup/R1'],
						['ctl#R1', 'R1'],
						['ctl#R2', 'R2'],
					].map(([target, id]) => [
						target,
						'ctl',
						`references/controller.md${id === undefined ? '' : `#${id}`}`,
						'references/controller.md',
						id,
						'resolved',
					]),
				)
			},
		)
	})

	it('E1: in a mention, and never in the target of a Markdown link (R1, R19)', () => {
		each(ctl, '# T\n\nSee [ctl#R1] and [ctl#{R1..R2}], not [this](ctl#gone).\n', ({ mentions, problems }) => {
			expect(problems).toEqual([])
			expect(mentions?.map(({ target, key, standsFor, status }) => [target, key, standsFor, status])).toEqual(
				['R1', 'R1', 'R2'].map((id) => [`ctl#${id}`, 'ctl', `references/controller.md#${id}`, 'resolved']),
			)
		})
	})

	it('E1: whatever order the comment writes its keys in, and for a reference by name (R1)', () => {
		const model = parseInstructionFile(
			'<!-- ail 1.0; depends: ctl#setup, voice#tone; imports.ctl: references/controller.md; implements.voice: ref:voice.guide@2 -->\n# T\n',
			'SKILL.md',
		)
		expect(model?.edges.map(({ standsFor, path, reference, id }) => [standsFor, path, reference, id])).toEqual([
			['references/controller.md#setup', 'references/controller.md', undefined, 'setup'],
			['ref:voice.guide#tone', 'ref:voice.guide#tone', 'voice.guide', 'tone'],
		])
	})

	it('E2: wins over a file of its name, which `./` still names (R2)', () => {
		each(ctl, '# T\n<!-- ail id: t; depends: ctl, ./ctl -->\n', ({ edges }) => {
			expect(edges.map(({ key, path, status }) => [key, path, status])).toEqual([
				['ctl', 'references/controller.md', 'resolved'],
				[undefined, 'ctl', 'resolved'],
			])
		})
	})

	it('E1: is what precedes a `#` with an address, so `[web#]` is no mention (R1, R7)', () => {
		each({ 'imports.web': 'https://example.com/a' }, '# T\n\nSee [web#] and [web#x].\n', (model) =>
			expect(model.mentions?.map(({ target }) => target)).toEqual(['web#x']),
		)
	})

	it('E31: a use of a key whose declaration cannot be used is reported beside the declaration, and says so (R26)', () => {
		for (const [target, code] of [
			['a.md#x', 'invalid-declaration'],
			['ref:recipe@1', 'import-version'],
		] as const)
			each({ 'imports.k': target }, '# T\n<!-- ail id: t; depends: k -->\n\nSee [k#R1].\n', (model) => {
				expect(codes(model)).toEqual([code, 'unresolved-edge', 'unresolved-mention'])
				for (const { message } of model.problems.slice(1)) expect(message).toContain('`k` cannot be used')
			})
	})

	it('E1: starts from the folder a dependency starts from, in a file read by its path (R23)', () => {
		const model = parseInstructionFile(
			'<!-- ail 1.0; imports.ctl: controller.md; depends: ctl#setup, controller.md#setup -->\n# T\n',
			'references/write.md',
		) as InstructionModel
		const { edges, declarations } = resolveInstructionEdges(model, lookup)
		expect(edges.map(({ path, status }) => [path, status])).toEqual([
			['references/controller.md', 'resolved'],
			['references/controller.md', 'resolved'],
		])
		expect(declarations?.[0]).toMatchObject({ path: 'references/controller.md', status: 'resolved' })
	})

	it('E1: is seen by no other file, and declared by no key elsewhere in the file (R10, R24)', () => {
		const model = resolveInstructionEdges(
			parseInstructionFile(
				'<!-- ail 1.0 -->\n<!-- ail imports.b: references/plain.md -->\n# T\n<!-- ail id: t; imports.ctl: references/controller.md; depends: ctl#setup, b -->\n',
				'SKILL.md',
			) as InstructionModel,
			(path) => (path === 'ctl' || path === 'b' ? undefined : lookup(path)),
		)
		expect(model.declarations).toBeUndefined()
		expect(model.edges.map(({ key, reason }) => [key, reason])).toEqual([
			[undefined, 'missing-file'],
			[undefined, 'missing-file'],
		])
		expect(model.keys.map(({ key, section }) => [key, section])).toEqual([
			['imports.b', undefined],
			['imports.ctl', 0],
		])
	})
})

describe('a declaration (instruction-model K18, imports R3 to R9, R12 to R14, R18)', () => {
	it('E3: is listed with its key, kind, target, and line, and is no dependency (R12, R18)', () => {
		const { front, comment } = forms({
			...ctl,
			'implements.rec': 'ref:scaffold.recipe@1',
			'implements.also': 'ref:scaffold.recipe@1',
			'imports.web': 'https://example.com/a@2',
		})
		const listed = [
			{ key: 'ctl', kind: 'import', target: 'references/controller.md', path: 'references/controller.md' },
			{ key: 'rec', kind: 'implements', target: 'ref:scaffold.recipe@1', reference: 'scaffold.recipe', version: '1' },
			{ key: 'also', kind: 'implements', target: 'ref:scaffold.recipe@1', reference: 'scaffold.recipe', version: '1' },
			{ key: 'web', kind: 'import', target: 'https://example.com/a@2' },
		]
		expect(front.declarations).toMatchObject(listed)
		expect(front.declarations?.map(({ line }) => line)).toEqual([4, 5, 6, 7])
		expect(comment.declarations).toMatchObject(listed)
		for (const model of [front, comment]) {
			expect(model.edges).toEqual([])
			expect(model.keys).toEqual([])
			expect(model.problems).toEqual([])
		}
	})

	it('E3: carries the line it is on in a comment of several lines (R18)', () => {
		const model = parseInstructionFile('<!-- ail 1.0;\n  imports.a: a.md;\n  imports.1b: b.md -->\n# T\n', 'x.md')
		expect(model?.declarations?.map(({ line }) => line)).toEqual([2])
		expect(model?.problems).toMatchObject([{ code: 'invalid-short-key', line: 3 }])
	})

	it('E4: fails for a name that is no short key (R3)', () => {
		for (const name of ['1a', 'a.b', 'a/b', 'a_b', '-a', ''])
			each({ [`imports.${name}`]: 'references/plain.md' }, undefined, (model) => {
				expect([name, codes(model)]).toEqual([name, ['invalid-short-key']])
				expect(model.declarations).toBeUndefined()
			})
		each({ 'imports.a-1': 'references/plain.md' }, undefined, (model) => expect(codes(model)).toEqual([]))
	})

	it('E5: fails for a key declared again, as either kind, and the first counts (R4)', () => {
		each({ ...ctl, 'implements.ctl': 'references/plain.md' }, '# T\n<!-- ail id: t; depends: ctl -->\n', (model) => {
			expect(codes(model)).toEqual(['duplicate-short-key'])
			expect(model.edges[0]?.path).toBe('references/controller.md')
		})
		const twice = parseInstructionFile('<!-- ail 1.0; imports.a: a.md; imports.a: b.md -->\n# T\n', 'x.md')
		expect(twice?.problems).toMatchObject([{ code: 'duplicate-short-key', line: 1 }])
	})

	it('E6: fails unless it names one whole target, and a use of its key then names nothing (R6)', () => {
		const targets = ['a.md, b.md', 'other', 'a.md#x', 'a.md#', 'ref:a#x', 'ref:', 'asset:a#x', 'asset:', 'ref:a@x']
		for (const target of targets) {
			const keys = { 'implements.ctl': target, 'imports.other': 'references/plain.md' }
			each(keys, '# T\n<!-- ail id: t; depends: ctl#x -->\n', (model) => {
				expect([target, codes(model)]).toEqual([target, ['invalid-declaration', 'unresolved-edge']])
				expect(model.edges[0]).toMatchObject({ key: 'ctl', reason: 'unusable-short-key' })
				expect(model.declarations?.map(({ key }) => key)).toEqual(['other'])
			})
		}
		for (const value of ['', '[a.md, b.md]', '1', '{ a: b }', '""']) {
			const text = `---\nmetadata:\n  ail: "1.0"\n  ail.imports.ctl: ${value}\n---\n# T\n`
			expect(parseInstructionFile(text, 'x.md')?.problems).toMatchObject([{ code: 'invalid-declaration', line: 4 }])
		}
		for (const part of ['imports.ctl', 'imports.ctl:'])
			expect(codes(parseInstructionFile(`<!-- ail 1.0; ${part} -->\n# T\n`, 'x.md') as InstructionModel)).toEqual([
				'invalid-declaration',
			])
	})

	const urls = ['https://example.com/spec', 'https://example.com/spec#Key_Terms', 'https://example.com/a#The%20Rule/§2']

	it('E7: takes a name after a key for a URL, and keeps it beside the URL, whatever fragment the URL has (R7, R32)', () => {
		const uses = 'web#other, web#Key_Terms, web#L10-L20, web#a..b, web#{a_b, c.d}, web#{R1..R3}'
		const names = ['other', 'Key_Terms', 'L10-L20', 'a..b', 'a_b', 'c.d', 'R1', 'R2', 'R3']
		const body = `# T\n<!-- ail id: t; depends: web, ${uses} -->\n\nSee [${uses.split(', w').join('], [w')}].\n`
		for (const url of urls)
			each({ 'imports.web': url }, body, (model) => {
				expect(codes(model)).toEqual([])
				const beside = { key: 'web', standsFor: url, path: url, parsed: { kind: 'url' }, status: 'unchecked' }
				expect(model.edges[0]).toMatchObject({ ...beside, target: 'web' })
				expect(model.edges[0]).not.toHaveProperty('address')
				const named = names.map((address) => ({ ...beside, target: `web#${address}`, address }))
				expect(model.edges.slice(1)).toMatchObject(named)
				// A mention of a part of a page is not resolved, and nothing is reported (instruction-model/mentions R11).
				expect(model.mentions).toMatchObject(named)
			})
	})

	it('E7: fails any other address after a key for a URL in a dependency, and says where it goes (R7, R32)', () => {
		const others = ['123', '/guide', '!/guide', ':~:text=a', 'a#b', 'a/b', 'a%20b', '<b>', 'a b', '', '4.2', '{a, 123}']
		for (const url of urls)
			for (const other of [...others, '{R3..R1}', '{a..b}', '{}'])
				for (const kind of ['comment', 'front matter'] as const) {
					const text =
						kind === 'comment'
							? `<!-- ail 1.0; imports.web: ${url}; depends: web#${other} -->\n# T\n`
							: `---\nmetadata:\n  ail: "1.0"\n  ail.imports.web: ${url}\n  ail.depends: "web#${other}"\n---\n# T\n`
					const model = resolveInstructionEdges(parseInstructionFile(text, 'x.md') as InstructionModel)
					expect(codes(model), `${kind} ${other}`).toEqual(['unresolved-edge'])
					expect(model.edges).toMatchObject([{ target: `web#${other}`, standsFor: url, reason: 'invalid-url-address' }])
					expect(model.edges[0]).not.toHaveProperty('address')
					const message = model.problems[0]?.message ?? ''
					expect(message).toContain('in the declared URL, and give that URL a key of its own')
					expect(message.includes('an issue is named by its URL'), other).toBe(other === '123')
				}
	})

	it('E7: reads any other address after a key for a URL in square brackets as plain text (R7)', () => {
		const plain =
			'[web#123], [web#123](https://example.com/issues/123), [web#123](note), [web!123], [web#/guide], [web#a/b], [web#{a, 123}], [web#{a..b}], [web#]'
		for (const url of urls)
			each({ 'imports.web': url }, `# T\n\nSee ${plain}.\n`, (model) => {
				expect(codes(model)).toEqual([])
				expect(model.mentions).toBeUndefined()
			})
	})

	it('E33: takes only the address of a path in square brackets after a key for anything but a URL (R26, R33)', () => {
		const keys = { 'imports.pic': 'asset:logo.png', 'imports.bad': 'https://example.com/a, https://example.com/b' }
		each(keys, '# T\n\nSee [pic#123], [pic#a_b], [pic#a], [bad#123], [bad#Key_Terms], and [bad#setup].\n', (model) => {
			expect(model.mentions?.map(({ target }) => target)).toEqual(['pic#a', 'bad#setup'])
			// `pic` is an asset, which takes no address; `bad` cannot be used.
			expect(codes(model).sort()).toEqual(['invalid-declaration', 'unresolved-mention', 'unresolved-mention'])
		})
	})

	it('E7: takes any URL written in a dependency itself (R7)', () => {
		const text = '<!-- ail 1.0; depends: https://github.com/x/y/issues/123, https://example.com/a#/guide -->\n# T\n'
		const model = parseInstructionFile(text, 'x.md') as InstructionModel
		expect(codes(model)).toEqual([])
		expect(model.edges.map(({ path, status }) => [path, status])).toEqual([
			['https://github.com/x/y/issues/123', 'unchecked'],
			['https://example.com/a#/guide', 'unchecked'],
		])
	})

	it('E6: reads the commas and the `;` of a declared URL (R6, R31)', () => {
		// A comma with no whitespace after it is part of a URL; one before whitespace separates a list (R6).
		each({ 'imports.web': 'https://example.com/a,b?c=1,2' }, '# T\n<!-- ail id: t; depends: web#x -->\n', (model) => {
			expect(codes(model)).toEqual([])
			expect(model.declarations?.[0]?.target).toBe('https://example.com/a,b?c=1,2')
			expect(model.edges[0]?.standsFor).toBe('https://example.com/a,b?c=1,2')
		})
		each({ 'imports.web': 'https://example.com/a, https://example.com/b' }, undefined, (model) =>
			expect(codes(model)).toEqual(['invalid-declaration']),
		)
		// A `;` ends an item of the comment, so a URL that holds one goes in front matter or is written with `%3B` (R31).
		const semicolon = 'https://example.com/a;b'
		const inFront = parseInstructionFile(
			`---\nmetadata:\n  ail: "1.0"\n  ail.imports.web: ${semicolon}\n---\n# T\n`,
			'x.md',
		)
		expect(inFront?.declarations?.[0]?.target).toBe(semicolon)
		const inComment = (url: string) => parseInstructionFile(`<!-- ail 1.0; imports.web: ${url} -->\n# T\n`, 'x.md')
		expect(inComment(semicolon)?.declarations?.[0]?.target).toBe('https://example.com/a')
		expect(inComment(semicolon)?.problems.map(({ code }) => code)).toEqual(['malformed-annotation'])
		expect(inComment('https://example.com/a%3Bb')?.declarations?.[0]?.target).toBe('https://example.com/a%3Bb')
		each({ 'imports.a': 'a.md,b.md' }, undefined, (model) => expect(codes(model)).toEqual(['invalid-declaration']))
	})

	it('E8: fails for a file that is not there, used or not, and checks no URL and no reference (R8)', () => {
		each(
			{ 'imports.a': 'gone.md', 'imports.b': 'https://gone.example', 'imports.c': 'ref:gone' },
			undefined,
			(model) => {
				expect(model.problems).toMatchObject([
					{ code: 'missing-declared-file', message: expect.stringContaining('`gone.md`') },
				])
				expect(model.declarations?.map(({ status }) => status)).toEqual(['unresolved', 'unchecked', 'unchecked'])
			},
		)
		const unchecked = parseInstructionFile('<!-- ail 1.0; imports.a: gone.md -->\n# T\n', 'x.md') as InstructionModel
		expect([unchecked.declarations?.[0]?.status, unchecked.problems]).toEqual(['unchecked', []])
		// Resolved a second time, with the file there, it is a problem no more.
		const again = resolveInstructionEdges(
			resolveInstructionEdges(unchecked, () => undefined),
			() => ({ model: undefined }),
		)
		expect([again.declarations?.[0]?.status, again.problems]).toEqual(['resolved', []])
	})

	it('E9: takes no address after a key for an asset, in a dependency or in square brackets (R9)', () => {
		const body = '# T\n<!-- ail id: t; depends: pic, pic#Fig-2.1 -->\n\nSee [pic#Fig-2.1].\n'
		each({ 'imports.pic': 'asset:logo.png' }, body, (model) => {
			expect(codes(model)).toEqual(['unresolved-edge', 'unresolved-mention'])
			expect(model.declarations?.[0]?.parsed).toEqual({ kind: 'asset', name: 'logo.png' })
			expect([...model.edges, ...(model.mentions ?? [])].map(({ status }) => status)).toEqual([
				'unchecked',
				'unresolved',
				'unresolved',
			])
		})
	})

	it('E10: fails for a version in an import, and keeps the `@` of a path and a URL (R13)', () => {
		each({ 'imports.a': 'ref:scaffold.recipe@1' }, undefined, (model) =>
			expect(codes(model)).toEqual(['import-version']),
		)
		const model = parseInstructionFile(
			'<!-- ail 1.0; imports.a: docs/a@1.md; implements.b: docs/b@2; imports.c: https://x.example/@me -->\n# T\n',
			'x.md',
		)
		expect(model?.problems).toEqual([])
		expect(model?.declarations?.map(({ target, version }) => [target, version])).toEqual([
			['docs/a@1.md', undefined],
			['docs/b@2', undefined],
			['https://x.example/@me', undefined],
		])
	})

	it('E32: takes only a whole number as the version of an implements (R13, R29)', () => {
		each({ 'implements.a': 'ref:scaffold.recipe@12' }, undefined, (model) => {
			expect(codes(model)).toEqual([])
			expect(model.declarations?.[0]?.version).toBe('12')
		})
		for (const version of ['1.2', 'latest', 'v1', '', '-1'])
			each({ 'implements.a': `ref:scaffold.recipe@${version}` }, undefined, (model) => {
				expect(codes(model), version).toEqual(['invalid-declaration'])
				expect(model.declarations, version).toBeUndefined()
			})
	})

	it("E11: lists the reference system's own line as an implements without a key (R14)", () => {
		const read = (line: string) =>
			parseInstructionFile(`---\n${line}\nmetadata:\n  ail: "1.0"\n---\n# T\n`, 'scaffold.recipe.md')
		expect(read('implements: scaffold.recipe@1')?.declarations).toEqual([
			{
				kind: 'implements',
				target: 'ref:scaffold.recipe@1',
				parsed: { kind: 'reference', name: 'scaffold.recipe', invalid: false },
				reference: 'scaffold.recipe',
				version: '1',
				status: 'unchecked',
				line: 2,
			},
		])
		expect(read('"implements": scaffold.recipe@1')?.declarations?.[0]?.line).toBe(2)
		const after = `---\nname: x\n'implements': scaffold.recipe@1\nmetadata:\n  ail: "1.0"\n---\n# T\n`
		expect(parseInstructionFile(after, 'x.md')?.declarations?.[0]?.line).toBe(3)
		// A line of any other form gives no declaration and no problem (R25).
		for (const value of ['scaffold.recipe', 'scaffold.recipe@', 'scaffold.recipe@v1', '"@1"', 'scaffold.recipe@1.2']) {
			const model = read(`implements: ${value}`)
			expect([value, model?.declarations, model?.problems]).toEqual([value, undefined, []])
		}
		// Another tool's record of the same name is its own.
		for (const line of ['implements:\n  - ../spec.md', 'implements: ../spec.md', 'implements:\n  test: ./README.md'])
			expect(read(line)?.declarations).toBeUndefined()
	})

	it("E12: warns of a tool's key in the opt-in comment, and of none in a comment of its own (R16)", () => {
		const read = (text: string) => parseInstructionFile(text, 'x.md') as InstructionModel
		const model = read('<!-- ail 1.0; sdd.state: ready; imports.a: a.md -->\n# T\n')
		expect(model.problems).toMatchObject([
			{ code: 'misplaced-tool-key', message: expect.stringMatching(/`sdd\.state`.*comment of its own/) },
		])
		expect(model.keys.map(({ key }) => key)).toEqual(['sdd.state'])
		expect(read('<!-- ail 1.0 -->\n<!-- ail sdd.state: ready -->\n# T\n<!-- ail sdd.x: y -->\n').problems).toEqual([])
	})

	it('E13: is not looked for in a reference loaded by name, where a use that names a file does not resolve (R23)', () => {
		const text = '<!-- ail 1.0; imports.a: a.md; imports.web: https://x.example; depends: a#x, web#y -->\n# T\n'
		const model = resolveInstructionEdges(
			parseInstructionFile(text, 'ref:voice.guide') as InstructionModel,
			() => undefined,
			() => undefined,
		)
		expect(codes(model)).toEqual(['unresolved-edge'])
		expect(model.edges.map(({ status }) => status)).toEqual(['unresolved', 'unchecked'])
	})
})

describe('front matter that writes one declaration twice (instruction-model R36, imports R5)', () => {
	it('E14: yields no model, even beside an opt-in comment', () => {
		const file = (lines: string) => `---\nmetadata:\n${lines}---\n<!-- ail 1.0 -->\n# T\n`
		for (const lines of [
			'  ail: "1.0"\n  ail.imports.a: a.md\n  ail.imports.a: b.md\n',
			'  ail.implements.a: a.md\n  "ail.implements.a": a.md\n',
			'  ail.imports.a: a.md\nmetadata:\n  ail.imports.a: a.md\n',
		])
			expect(parseInstructionFile(file(lines), 'x.md')).toBeUndefined()
		// Front matter that is unreadable for another reason still counts as none (R36).
		expect(parseInstructionFile(file('  b: 1\n  b: 2\n  ail.imports.a: a.md\n'), 'x.md')?.optIn).toBe('comment')
	})
})

describe('findRepeatedDeclaration', () => {
	const front = (lines: string) => `---\nmetadata:\n  ail: "1.0"\n${lines}---\n\n# T\n`

	it('E15: finds the second of two equal declarations and its line, whatever the line ends (imports R5)', () => {
		const text = front('  ail.imports.ctl: a.md\n  "ail.imports.ctl": b.md\n')
		for (const one of [text, text.replaceAll('\n', '\r\n'), `\uFEFF${text}`])
			expect(findRepeatedDeclaration(one)).toMatchObject({ code: 'repeated-declaration', line: 5 })
	})

	it('E15: finds one whose name is no short key, in quotes, in braces, or empty (imports R3, R5)', () => {
		for (const key of ['ail.imports.my key', 'ail.imports.', 'ail.implements.a:b', 'ail.imports.a,b', 'ail.imports.é'])
			for (const [one, two] of [
				[key, `"${key}"`],
				[`'${key}'`, key],
			]) {
				const message = expect.stringContaining(`\`${key}\` twice`)
				expect(findRepeatedDeclaration(front(`  ${one}: a.md\n  ${two}: b.md\n`)), key).toMatchObject({
					line: 5,
					message,
				})
			}
		const braces = '---\nmetadata: { ail: "1.0", ail.imports.my key: a, "ail.imports.my key": b }\n---\n\n# T\n'
		expect(findRepeatedDeclaration(braces)).toMatchObject({ line: 2 })
		const maps = '---\nmetadata:\n  ail.imports.my key: a\nname: x\nmetadata:\n  ail.imports.my key: a\n---\n\n# T\n'
		expect(findRepeatedDeclaration(maps)).toMatchObject({ line: 6 })
		// Only the `metadata` map declares short keys.
		const elsewhere = '---\nother:\n  ail.imports.k: a\n  ail.imports.k: b\n---\n\n# T\n'
		expect(findRepeatedDeclaration(elsewhere)).toBeUndefined()
	})

	it('E15: finds one whatever the two values are, and none written inside a value (imports R5)', () => {
		const values = [
			' b.md',
			' [a.md, b.md]',
			'\n    - a.md\n    - b.md',
			' { ail.imports.z: 1 }',
			'\n    a: 1\n    b: 2',
			'',
		]
		for (const one of values)
			for (const two of values) {
				const text = front(`  ail.imports.k:${one}\n  ail.imports.k:${two}\n`)
				const line = 5 + (one.match(/\n/g)?.length ?? 0)
				expect(findRepeatedDeclaration(text), text).toMatchObject({ code: 'repeated-declaration', line })
			}
		const flow = '---\nmetadata: { ail.imports.k: [a, b], ail.imports.k: { c: d } }\n---\n\n# T\n'
		expect(findRepeatedDeclaration(flow)).toMatchObject({ line: 2 })
		const maps = '---\nmetadata:\n  ail.imports.k: [a]\nmetadata:\n  ail.imports.k: [b]\n---\n\n# T\n'
		expect(findRepeatedDeclaration(maps)).toMatchObject({ line: 5 })
		// A map that is a value of `metadata` declares no short key.
		const inside = '  other: { ail.imports.k: a, ail.imports.k: b }\n'
		expect(findRepeatedDeclaration(front(inside))).toBeUndefined()
		expect(findRepeatedDeclaration(front(`  other: 1\n${inside}`))).toBeUndefined()
	})

	it('E15: finds none in front matter that reads, or that is unreadable for another reason (imports R4, R5)', () => {
		for (const lines of [
			'  ail.imports.ctl: a.md\n  ail.implements.ctl: a.md\n',
			'  ail.imports.ctl: a.md\n  other: 1\n  other: 2\n',
			'  ail.imports.ctl: [a.md\n',
		])
			expect(findRepeatedDeclaration(front(lines))).toBeUndefined()
	})
})
