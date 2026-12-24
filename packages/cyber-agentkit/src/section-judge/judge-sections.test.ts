import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand } from '../instruction-design/instruction.command.js'
import { entry, manifest, put, sectionFile, tempRoot } from '../section-history/section-fixture.js'
import { comparable, JudgeInputError, type JudgeResult, judgeInstructionFile, judgeSections } from './judge-sections.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
const roots: string[] = []
afterEach(() => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})

const OLD = 'Run the tests first. Keep commits small. Never push red.'
const NEW = 'Run the tests first. Keep commits tiny. Never push red.'
const head = '<!-- ail 1.0 -->\n# Project\n\n'
const block = (id: string, heading: string, body: string) =>
	`## ${heading}\n${id.includes(':') ? `<!-- ail plugin: ${id} -->\n` : ''}\n${body}\n\n`

/** A plugin `plug` whose sections are one file each: current wording NEW, retired OLD (when `history`). */
function plugin(files: Record<string, string>): string {
	const root = tempRoot()
	roots.push(root)
	put(root, 'plugin.json', manifest('plug', 'refs'))
	for (const [path, text] of Object.entries(files)) put(root, path, text)
	return root
}
const section = (body: string) => sectionFile(`## Whatever\n${body}\n`)
const withHistory = { 'refs/s.md': section(NEW), 'refs/s.history.md': entry(`## Whatever\n${OLD}`) }

function agents(text: string, name = 'AGENTS.md'): string {
	const folder = tempRoot()
	roots.push(folder)
	const file = join(folder, name)
	writeFileSync(file, text)
	return file
}
const verdict = (judged: JudgeResult, id = 's') => judged.verdicts.find((one) => one.id === id)?.verdict

async function viaCommand(file: string, ...roots: string[]): Promise<JudgeResult> {
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
		createInstructionCommand(),
	)
	const args = roots.flatMap((root) => ['--root', root])
	const code = await app.parse<number | undefined>(['node', 'cyber-agentkit', 'instruction', 'judge', file, ...args])
	expect(typeof code === 'number' ? code : 0).toBe(0)
	const printed = stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
	return JSON.parse(printed.slice(printed.indexOf('{'))).data ?? JSON.parse(printed.slice(printed.indexOf('{')))
}

/** Each check runs through the library function and through the subcommand and must agree. */
async function both(file: string, root: string): Promise<JudgeResult> {
	const library = judgeInstructionFile({ file, roots: [root] })
	stdout.mockClear()
	const command = await viaCommand(file, root)
	expect(command).toEqual(library)
	return library
}

describe('judge plugin sections', () => {
	it('E1: gives each of the six verdicts, one section of each kind', async () => {
		const root = plugin({
			'refs/current.md': section(NEW),
			'refs/current.history.md': entry(`## Whatever\n${OLD}`),
			'refs/outdated.md': section(NEW),
			'refs/outdated.history.md': entry(`## Whatever\n${OLD}`),
			'refs/edited.md': section(NEW),
			'refs/edited.history.md': entry(`## Whatever\n${OLD}`),
			'refs/own.md': section(NEW),
			'refs/own.history.md': entry(`## Whatever\n${OLD}`),
			'refs/tell.md': section(NEW),
			'refs/tell.history.md': entry(`## Whatever\n${OLD}`),
			'refs/missing.md': section(NEW),
		})
		const file = agents(
			head +
				block('plug:current', 'A', `${NEW} Mine too.`) +
				block('plug:outdated', 'B', OLD) +
				block('plug:edited', 'C', `${OLD} Mine too.`) +
				block('plug:own', 'D', 'Something unrelated entirely.') +
				block('plug:tell', 'E', ''),
		)
		const judged = await both(file, root)
		expect(Object.fromEntries(judged.verdicts.map((one) => [one.id, one.verdict]))).toEqual({
			current: 'current',
			outdated: 'outdated',
			edited: 'edited',
			own: "owner's own",
			tell: "can't tell",
			missing: 'missing',
		})
	})

	it('E2: a section with no history is judged as if its history held the current wording alone (Q18)', async () => {
		const root = plugin({
			'refs/a.md': section(NEW),
			'refs/b.md': section(NEW),
			'refs/c.md': section(NEW),
		})
		const file = agents(
			head +
				block('plug:a', 'A', NEW) +
				block('plug:b', 'B', 'Something unrelated entirely.') +
				block('plug:c', 'C', ''),
		)
		const judged = await both(file, root)
		expect(verdict(judged, 'a')).toBe('current')
		expect(verdict(judged, 'b')).toBe("owner's own")
		expect(verdict(judged, 'c')).toBe("can't tell")
	})

	it('E3: carries the collision detail with an edited verdict', () => {
		const root = plugin({
			'refs/s.md': section(NEW),
			'refs/s.history.md': entry(`## Whatever\n${OLD}`),
		})
		const judged = judgeInstructionFile({
			file: agents(head + block('plug:s', 'A', 'Run the tests first. Keep commits modest. Never push red.')),
			roots: [root],
		})
		expect(judged.verdicts[0]).toMatchObject({ verdict: 'edited' })
		expect(judged.verdicts[0]?.collisions?.length).toBeGreaterThan(0)
	})

	it('E4: a reworded heading keeps the verdict, found by id', async () => {
		const root = plugin(withHistory)
		const file = agents(head + block('plug:s', 'How we run tests, reworded', OLD))
		expect(verdict(await both(file, root))).toBe('outdated')
	})

	it('E5: the comparison leaves out the id comment and the subsections that carry their own id', async () => {
		const root = plugin(withHistory)
		const file = agents(`${head}## A\n<!-- ail plugin: plug:s -->\n\n${NEW}\n\n### **S1** Sub\n\nOwner wrote this.\n\n`)
		expect(verdict(await both(file, root))).toBe('current')
	})

	it('E6: a file that does not opt in is reported as such, with no verdicts', async () => {
		const root = plugin(withHistory)
		const file = agents('# Plain\n\n## A\n<!-- ail plugin: plug:s -->\n\ntext\n')
		const judged = await both(file, root)
		expect(judged).toMatchObject({ status: 'not-opted-in', verdicts: [], misplaced: [] })
	})

	it('E23: says that a file whose front matter writes a declaration twice cannot be read, not that it did not opt in', () => {
		const text = '---\nmetadata:\n  ail: "1.0"\n  ail.imports.k: a.md\n  ail.imports.k: [b.md]\n---\n\n# P\n'
		expect(judgeSections({ text, path: 'AGENTS.md', plugins: [] })).toMatchObject({
			status: 'repeated-declaration',
			line: 5,
			message: expect.stringContaining('`ail.imports.k` twice'),
			verdicts: [],
		})
	})

	it('E7: a plugin section held twice, or where the model accepts none, is reported apart and never missing', async () => {
		const root = plugin(withHistory)
		const twice = agents(head + block('plug:s', 'A', OLD) + block('plug:s', 'B', NEW))
		// a claim is read only in an `AGENTS.md` or `CLAUDE.md`
		const elsewhere = agents(head + block('plug:s', 'A', OLD), 'notes.md')
		const cases: [string, string][] = [
			[twice, 'held-twice'],
			[elsewhere, 'not-accepted'],
		]
		for (const [file, kind] of cases) {
			const judged = await both(file, root)
			expect(judged.verdicts, kind).toEqual([])
			expect(
				judged.misplaced.map((one) => [one.key, one.case]),
				kind,
			).toEqual([['plug:s', kind]])
		}
	})

	it('E22: an AGENTS.md that opts in through frontmatter is judged, and a section before a managed region at the end is judged as without it', async () => {
		const root = plugin(withHistory)
		const front = `---\nmetadata:\n  ail: "1.0"\n---\n# P\n\n${block('plug:s', 'A', OLD)}`
		expect(verdict(await both(agents(front), root))).toBe('outdated')
		const region = '<!-- buddy-agent-harness:begin -->\n\nSkills are canonical.\n\n<!-- buddy-agent-harness:end -->\n'
		const judged = await both(agents(head + block('plug:s', 'A', OLD) + region), root)
		expect(verdict(judged)).toBe('outdated')
		expect(judged.verdicts[0]?.found).toBe(OLD)
	})

	it('E8: a section file that is no well-formed section is reported apart, never judged', () => {
		const root = plugin({
			...withHistory,
			'refs/lost.md': '# no marker\n',
			'refs/lost.history.md': entry('x'),
			'refs/bad id.md': sectionFile('x\n'),
			'refs/bad.md': sectionFile('no heading\n').replace('# S\n', ''),
		})
		const judged = judgeInstructionFile({ file: agents(head + block('plug:s', 'A', NEW)), roots: [root] })
		expect(judged.unjudged.map((one) => [one.id, one.code])).toEqual([
			['lost', 'section-marker-lost'],
			['bad id', 'section-id-invalid'],
			['bad', 'section-body-malformed'],
		])
		expect(judged.verdicts.map((one) => one.id)).toEqual(['s'])
	})

	it('E9: judging changes no file, and gives the same result twice', () => {
		const root = plugin(withHistory)
		const file = agents(head + block('plug:s', 'A', OLD))
		const before = readFileSync(file, 'utf8')
		const first = judgeInstructionFile({ file, roots: [root] })
		expect(judgeInstructionFile({ file, roots: [root] })).toEqual(first)
		expect(readFileSync(file, 'utf8')).toBe(before)
		expect(readFileSync(join(root, 'refs/s.md'), 'utf8')).toBe(section(NEW))
	})

	it('E10: an unreadable file or plugin fails with a code; the command exits non-zero', async () => {
		expect(() => judgeInstructionFile({ file: '/no/such/AGENTS.md', roots: ['.'] })).toThrow(JudgeInputError)
		const empty = tempRoot()
		roots.push(empty)
		const file = agents(head)
		expect(() => judgeInstructionFile({ file, roots: [empty] })).toThrow(JudgeInputError)
		const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
			createInstructionCommand(),
		)
		const code = await app
			.parse<number | undefined>(['node', 'cyber-agentkit', 'instruction', 'judge', file, '--root', empty])
			.catch((error: { code?: number }) => error.code ?? 1)
		expect(code).not.toBe(0)
		expect(stderr.mock.calls.map(([chunk]) => String(chunk)).join('')).toMatch(/error: manifest-missing/)
	})

	it('E11: a subsection the owner added with no id counts as owner-added sentences (R36)', async () => {
		const root = plugin({
			...withHistory,
			'refs/own.md': section('Wholly different text here.'),
		})
		const notes = '### Notes\n\nOwner wrote this.'
		const plain = (await both(agents(head + block('plug:s', 'A', `${NEW}\n\n${notes}`)), root)).verdicts
		expect(plain.map((one) => [one.id, one.verdict])).toEqual([
			['own', 'missing'],
			['s', 'current'],
		])
		const old = (await both(agents(head + block('plug:s', 'A', `${OLD}\n\n${notes}`)), root)).verdicts
		expect(old.find((one) => one.id === 's')?.verdict).toBe('edited')
	})

	it("E12: a found text that ties two retired wordings is can't tell", async () => {
		const root = plugin({
			'refs/s.md': section('Fresh start. Brand new.'),
			'refs/s.history.md':
				entry('## Whatever\nAlpha one. Beta two.', '2026-02-01') + entry('## Whatever\nAlpha one. Gamma three.'),
		})
		expect(verdict(await both(agents(head + block('plug:s', 'A', 'Alpha one.')), root))).toBe("can't tell")
	})

	it('E13: a history with entries that do not parse is reported, and the section is judged on the rest', async () => {
		const root = plugin({ 'refs/s.md': section(NEW), 'refs/s.history.md': '## Superseded nonsense\n\nnot a fence\n' })
		const judged = await both(agents(head + block('plug:s', 'A', NEW)), root)
		expect(verdict(judged)).toBe('current')
		expect(judged.invalidHistory.map((one) => one.key)).toEqual(['plug:s'])
		expect(judged.invalidHistory[0]?.message).toMatch(/do(es)? not parse/)
	})

	it('E14: a plugin wording that is only a heading is not judged', async () => {
		const root = plugin({ 'refs/s.md': sectionFile('## Empty\n') })
		const judged = await both(agents(head + block('plug:s', 'A', NEW)), root)
		expect(judged.verdicts).toEqual([])
		expect(judged.unjudged.map((one) => [one.id, one.code])).toEqual([['s', 'section-wording-empty']])
	})

	it('E15: the plugin sections are read from the folder its manifest declares', async () => {
		const root = tempRoot()
		roots.push(root)
		put(root, 'plugin.json', manifest('plug', 'wherever/it/is'))
		put(root, 'wherever/it/is/s.md', section(NEW))
		expect(verdict(await both(agents(head + block('plug:s', 'A', NEW)), root))).toBe('current')
	})

	it("E16: a text sharing no sentence with the plugin's wording is the owner's own, whatever its subsections (G1)", async () => {
		const detail = '### Detail\n\nDetail text one. Detail text two.'
		const root = plugin({ 'refs/s.md': section(`${NEW}\n\n${detail}`) })
		const verdictFor = async (body: string) => verdict(await both(agents(head + block('plug:s', 'A', body)), root))
		expect(await verdictFor(`${NEW}\n\n${detail}`)).toBe('current')
		expect(await verdictFor('### Notes\n\nOwner wrote this.')).toBe("owner's own")
		expect(await verdictFor('Wholly written by the owner.')).toBe("owner's own")
		expect(await verdictFor(`Wholly written by the owner.\n\n${detail.replaceAll('Detail text', 'My text')}`)).toBe(
			"owner's own",
		)
	})

	it("E17: a plugin section's ancestors are walked as the model does, so an owner's duplicate elsewhere is no copy of it (G2)", async () => {
		const root = plugin({
			'refs/s.md': section(NEW),
			'refs/s/sub.md': sectionFile('### Sub\nSub wording here.\n'),
		})
		const file = agents(
			`${head}${block('plug:s', 'A', NEW)}### Sub\n<!-- ail plugin: plug:s/sub -->\n\nSub wording here.\n\n## B\n\n### Sub\n\none\n\n### Sub\n\ntwo\n`,
		)
		const judged = await both(file, root)
		expect(judged.misplaced).toEqual([])
		expect(judged.verdicts.map((one) => [one.key, one.verdict])).toEqual([
			['plug:s', 'current'],
			['plug:s/sub', 'current'],
		])
	})

	it('E18: an outdated or mergeable edited section carries the found text and the merged text, with the owner subsection kept', async () => {
		const root = plugin(withHistory)
		const outdated = (await both(agents(head + block('plug:s', 'A', OLD)), root)).verdicts[0]
		expect(outdated).toMatchObject({ verdict: 'outdated', found: OLD, merged: NEW })
		const edited = (
			await both(agents(head + block('plug:s', 'A', `${OLD} Mine too.\n\n### Notes\n\nOwner wrote this.`)), root)
		).verdicts[0]
		expect(edited?.verdict).toBe('edited')
		expect(edited?.merged).toBe(`${NEW} Mine too.\n\n### Notes\n\nOwner wrote this.`)
		const current = (await both(agents(head + block('plug:s', 'A', NEW)), root)).verdicts[0]
		expect(current?.merged).toBeUndefined()
		const colliding = plugin({
			'refs/s.md': section('One. Two changed by plugin. Three.'),
			'refs/s.history.md': entry('## Whatever\nOne. Two. Three.'),
		})
		const collided = (await both(agents(head + block('plug:s', 'A', 'One. Two changed by owner. Three.')), colliding))
			.verdicts[0]
		expect(collided?.collisions?.length).toBeGreaterThan(0)
		expect(collided?.merged).toBeUndefined()
	})

	it('E19: a global agent instructions file is judged with the same six verdicts as the repository file', async () => {
		const root = plugin(withHistory)
		const global = join(tempRoot(), 'CLAUDE.md')
		roots.push(join(global, '..'))
		writeFileSync(global, head + block('plug:s', 'A', OLD))
		expect(verdict(await both(global, root))).toBe('outdated')
		writeFileSync(global, head)
		expect(verdict(await both(global, root))).toBe('missing')
	})

	it('E20: a section whose id comment follows a blank line under its heading is judged on its text alone', async () => {
		const root = plugin(withHistory)
		const canonical = (body: string) =>
			`<!-- ail 1.0 -->\n\n# Project\n\n## A\n\n<!-- ail plugin: plug:s -->\n\n${body}\n`
		expect((await both(agents(canonical(OLD)), root)).verdicts[0]).toMatchObject({ verdict: 'outdated', found: OLD })
		expect(verdict(await both(agents(canonical(NEW)), root))).toBe('current')
	})

	it("E21: another tool's comment after a blank line under the heading, with no annotation in its run, stays in the text", () => {
		expect(comparable('## A\n\n<!-- toc: false -->\n\nbody\n')).toContain('<!-- toc: false -->')
		expect(comparable('## A\n<!-- ail id: a -->\n\n<!-- toc: false -->\n\nbody\n')).toBe(comparable('## A\n\nbody\n'))
		expect(comparable('## A\r\n\r\n<!-- toc:\r\nfalse -->\r\n\r\nbody\r\n')).toContain('<!-- toc:\nfalse -->')
	})

	it('E21: a run that holds the annotation is left out whole, a comment over several lines and CRLF line ends too', () => {
		const bare = comparable('## A\n\nbody\n')
		expect(comparable('## A\r\n\r\n<!-- note\r\nmore -->\r\n<!-- ail id: a -->\r\n\r\nbody\r\n')).toBe(bare)
		expect(comparable('## A\n<!-- toc: false -->\n\nbody\n')).toBe(bare)
	})

	it('E21: a toc comment after a blank line under an annotated heading is left out of the found text', async () => {
		const root = plugin({ 'refs/s.md': sectionFile(`## Whatever\n\n${NEW}\n`) })
		const file = `<!-- ail 1.0 -->\n\n# Project\n\n## A\n\n<!-- ail plugin: plug:s -->\n\n<!-- toc: false -->\n\n${NEW}\n`
		expect(verdict(await both(agents(file), root))).toBe('current')
	})
})
