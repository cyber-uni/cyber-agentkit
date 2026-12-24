import { readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand } from '../instruction-design/instruction.command.js'
import { formatInstructionFile } from '../instruction-language/format-instruction-file.js'
import { entry, manifest, put, sectionFile, tempRoot } from '../section-history/section-fixture.js'
import type { EnhanceResult } from './enhance-files.js'
import { enhanceInstructionFiles } from './enhance-files.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
const folders: string[] = []
afterEach(() => {
	for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})

const OLD = 'Run the tests first. Keep commits small. Never push red.'
const NEW = 'Run the tests first. Keep commits tiny. Never push red.'
const head = '<!-- ail 1.0 -->\n# Project\n\n'
const block = (id: string, heading: string, body: string) =>
	`## ${heading}\n${id.includes(':') ? `<!-- ail plugin: ${id} -->\n` : ''}\n${body}\n\n`
/** A file's text as a rewrite of its last section leaves it: one line break at its end (amend#R91). */
const ending = (text: string) => `${text.trimEnd()}\n`

function fixture(files: Record<string, string>, agents: string, global?: string) {
	const root = tempRoot()
	folders.push(root)
	put(root, 'plugin.json', manifest('plug', 'refs'))
	for (const [path, text] of Object.entries(files)) put(root, path, text)
	const repository = join(root, 'AGENTS.md')
	writeFileSync(repository, agents)
	const globalFile = global === undefined ? undefined : join(root, 'CLAUDE.md')
	if (globalFile) writeFileSync(globalFile, global as string)
	return { root, repository, global: globalFile }
}
const shipped = {
	'refs/s.md': sectionFile(`# Whatever\n${NEW}\n`),
	'refs/s.history.md': entry(`## Whatever\n${OLD}`),
	'refs/t.md': sectionFile('# Other\nTell me.\n'),
}
const read = (path: string) => readFileSync(path, 'utf8')

async function viaCommand(args: string[]): Promise<{ code: number; result: EnhanceResult }> {
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'json' }).command(
		createInstructionCommand(),
	)
	stdout.mockClear()
	const code = await app.parse<number | undefined>(['node', 'cyber-agentkit', 'instruction', 'enhance', ...args])
	const printed = stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
	const parsed = JSON.parse(printed.slice(printed.indexOf('{')))
	return { code: typeof code === 'number' ? code : 0, result: parsed.data ?? parsed }
}

describe('enhance command', () => {
	it('E1: with nothing approved no file changes, and the plan comes back for the owner to choose from', async () => {
		const f = fixture(shipped, head + block('plug:s', 'A', `${OLD} Mine too.`), head)
		const before = [read(f.repository), read(f.global as string)]
		const library = enhanceInstructionFiles({ file: f.repository, global: f.global, roots: [f.root] })
		const { code, result } = await viaCommand([f.repository, '--global', f.global as string, '--root', f.root])
		expect(code).toBe(0)
		expect(result).toEqual(library)
		expect(result.written).toEqual([])
		expect(result.plan.items.map((one) => [one.key, one.action])).toEqual([
			['plug:s', 'offer'],
			['plug:t', 'add'],
		])
		expect([read(f.repository), read(f.global as string)]).toEqual(before)
	})

	it('E2: only an approved section is written; one declined or not named stays as it was', async () => {
		const f = fixture(shipped, head + block('plug:s', 'A', `${OLD} Mine too.`))
		const { code, result } = await viaCommand([f.repository, '--root', f.root, '--approve', 'plug:s'])
		expect(code).toBe(0)
		expect(result.written).toMatchObject([{ key: 'plug:s', file: 'repository' }])
		expect(read(f.repository)).toBe(ending(head + block('plug:s', 'A', `${NEW} Mine too.`)))
		expect(read(f.repository)).not.toContain('plug:t')
	})

	it('E3: a section the owner must choose about is written only with their resolved text', async () => {
		const colliding = {
			'refs/s.md': sectionFile('# W\nOne. Two changed by plugin. Three.\n'),
			'refs/s.history.md': entry('## W\nOne. Two. Three.'),
		}
		const f = fixture(colliding, head + block('plug:s', 'A', 'One. Two changed by owner. Three.'))
		const before = read(f.repository)
		const unresolved = enhanceInstructionFiles({ file: f.repository, roots: [f.root], approve: ['plug:s'] })
		expect(unresolved.written).toEqual([])
		expect(unresolved.refused).toMatchObject([{ key: 'plug:s', code: 'needs-choice' }])
		expect(read(f.repository)).toBe(before)
		const chosen = join(f.root, 'chosen.md')
		writeFileSync(chosen, 'One. Two by both. Three.')
		const { result } = await viaCommand([f.repository, '--root', f.root, '--resolve', `plug:s=${chosen}`])
		expect(result.written).toMatchObject([{ key: 'plug:s' }])
		expect(read(f.repository)).toBe(ending(head + block('plug:s', 'A', 'One. Two by both. Three.')))
	})

	it('E4: a global file that does not opt in is not written, and the owner is told where the section belongs', () => {
		const global = { 'refs/g.md': sectionFile('# G\nBe brief.\n', 'destination: global') }
		const f = fixture(global, head, '# not opted in\n')
		const done = enhanceInstructionFiles({ file: f.repository, global: f.global, roots: [f.root], approve: ['plug:g'] })
		expect(done.plan.global.status).toBe('not-opted-in')
		expect(done.plan.items).toMatchObject([{ key: 'plug:g', action: 'tell-where', file: 'global' }])
		expect(done.written).toEqual([])
		expect(done.refused).toMatchObject([{ key: 'plug:g', code: 'nothing-to-write' }])
		expect(read(f.global as string)).toBe('# not opted in\n')
	})

	it('E5: an approved owner-own section, unknown key, or current section writes nothing', () => {
		const f = fixture(shipped, head + block('plug:s', 'A', 'Wholly mine.'))
		const before = read(f.repository)
		const done = enhanceInstructionFiles({ file: f.repository, roots: [f.root], approve: ['plug:s', 'plug:nope'] })
		expect(done.written).toEqual([])
		expect(done.refused.map((one) => one.code)).toEqual(['nothing-to-write', 'unknown-section'])
		expect(read(f.repository)).toBe(before)
	})

	it('E6: an approved addition for the global file is written there when it opts in', () => {
		const global = { 'refs/g.md': sectionFile('# G\nBe brief.\n', 'destination: global') }
		const f = fixture(global, head, head)
		const done = enhanceInstructionFiles({ file: f.repository, global: f.global, roots: [f.root], approve: ['plug:g'] })
		expect(done.written).toMatchObject([{ key: 'plug:g', file: 'global' }])
		expect(read(f.global as string)).toContain('# G\n\n<!-- ail plugin: plug:g -->\n\nBe brief.')
		expect(read(f.repository)).toBe(head)
		const again = enhanceInstructionFiles({ file: f.repository, global: f.global, roots: [f.root] })
		expect(again.plan.items).toMatchObject([{ key: 'plug:g', action: 'already-global' }])
	})

	it('E7: a file or plugin that cannot be read fails with its code and exits non-zero', async () => {
		const f = fixture(shipped, head)
		const { code } = await viaCommand([join(f.root, 'missing.md'), '--root', f.root]).catch(() => ({ code: 1 }))
		expect(code).not.toBe(0)
		expect(stderr.mock.calls.map(([chunk]) => String(chunk)).join('')).toMatch(/file-unreadable/)
	})

	it('E8: without a named global file a section that belongs there is told where, and no global file is written', () => {
		const global = { 'refs/g.md': sectionFile('# G\nBe brief.\n', 'destination: global') }
		const f = fixture(global, head, head)
		const done = enhanceInstructionFiles({ file: f.repository, roots: [f.root], approve: ['plug:g'] })
		expect(done.plan.global.status).toBe('not-given')
		expect(done.plan.items).toMatchObject([{ key: 'plug:g', action: 'tell-where', file: 'global' }])
		expect(done.written).toEqual([])
		expect(read(join(f.root, 'CLAUDE.md'))).toBe(head)
	})

	it('E3: a resolved text that opens with the section heading is refused, and nothing is written', () => {
		const colliding = {
			'refs/s.md': sectionFile('# W\nOne. Two changed by plugin. Three.\n'),
			'refs/s.history.md': entry('## W\nOne. Two. Three.'),
		}
		const f = fixture(colliding, head + block('plug:s', 'A', 'One. Two changed by owner. Three.'))
		const before = read(f.repository)
		const done = enhanceInstructionFiles({
			file: f.repository,
			roots: [f.root],
			resolve: { 'plug:s': '## A\n\nOne. Two by both. Three.' },
		})
		expect(done.written).toEqual([])
		expect(done.refused).toMatchObject([{ key: 'plug:s', code: 'heading-in-body' }])
		expect(read(f.repository)).toBe(before)
	})

	it('E6: an approved offer for a section the opted-in global file holds is written there, and not to the repository file', () => {
		const global = {
			'refs/g.md': sectionFile(`# G\n${NEW}\n`, 'destination: global'),
			'refs/g.history.md': entry(`## G\n${OLD}`),
		}
		const f = fixture(global, head, head + block('plug:g', 'G', OLD))
		const done = enhanceInstructionFiles({ file: f.repository, global: f.global, roots: [f.root], approve: ['plug:g'] })
		expect(done.plan.items).toMatchObject([{ key: 'plug:g', action: 'offer', file: 'global' }])
		expect(done.written).toMatchObject([{ key: 'plug:g', file: 'global' }])
		expect(read(f.global as string)).toBe(ending(head + block('plug:g', 'G', NEW)))
		expect(read(f.repository)).toBe(head)
	})

	it('E10: an approved offer is refused for a global file that does not opt in, which stays as it was', () => {
		const global = {
			'refs/g.md': sectionFile(`# G\n${NEW}\n`, 'destination: global'),
			'refs/g.history.md': entry(`## G\n${OLD}`),
		}
		const text = `# not opted in\n\n${block('plug:g', 'G', OLD)}`
		const f = fixture(global, head, text)
		const done = enhanceInstructionFiles({ file: f.repository, global: f.global, roots: [f.root], approve: ['plug:g'] })
		expect(done.written).toEqual([])
		expect(done.refused).toMatchObject([{ key: 'plug:g', code: 'nothing-to-write' }])
		expect(read(f.global as string)).toBe(text)
		expect(read(f.repository)).toBe(head)
	})

	it('E9: the owner picks the repository for a section that belongs in a global file that does not opt in, and only then is it written there', () => {
		const global = { 'refs/g.md': sectionFile('# G\nBe brief.\n', 'destination: "global: it is personal"') }
		const f = fixture(global, head, '# not opted in\n')
		const plan = enhanceInstructionFiles({ file: f.repository, global: f.global, roots: [f.root] }).plan
		expect(plan.items).toMatchObject([
			{
				key: 'plug:g',
				action: 'tell-where',
				file: 'global',
				alternative: 'repository',
				destinationReason: 'it is personal',
			},
		])
		const declined = enhanceInstructionFiles({
			file: f.repository,
			global: f.global,
			roots: [f.root],
			approve: ['plug:g'],
		})
		expect(declined.written).toEqual([])
		expect(read(f.repository)).toBe(head)
		const picked = enhanceInstructionFiles({
			file: f.repository,
			global: f.global,
			roots: [f.root],
			to: { 'plug:g': 'repository' },
		})
		expect(picked.written).toMatchObject([{ key: 'plug:g', file: 'repository' }])
		expect(read(f.repository)).toContain('# G\n\n<!-- ail plugin: plug:g -->\n\nBe brief.')
		expect(read(f.global as string)).toBe('# not opted in\n')
	})

	it('E9: the subcommand writes the repository file for --to <key>=repository, and refuses a pick the plan does not offer', async () => {
		const files = { ...shipped, 'refs/g.md': sectionFile('# G\nBe brief.\n', 'destination: global') }
		const f = fixture(files, head, '# not opted in\n')
		const { code, result } = await viaCommand([
			f.repository,
			'--global',
			f.global as string,
			'--root',
			f.root,
			'--to',
			'plug:g=repository',
			'--to',
			'plug:t=repository',
		])
		expect(code).toBe(0)
		expect(result.written).toMatchObject([{ key: 'plug:g', file: 'repository' }])
		expect(result.refused).toMatchObject([{ key: 'plug:t', code: 'not-offered' }])
		expect(read(f.global as string)).toBe('# not opted in\n')
		expect(read(f.repository)).not.toContain('plug:t')
	})

	it('E11: a pick that names the global file, or a section the plan offers no such write for, is refused', () => {
		const global = { 'refs/g.md': sectionFile('# G\nBe brief.\n', 'destination: global') }
		const f = fixture(global, head, '# not opted in\n')
		const done = enhanceInstructionFiles({
			file: f.repository,
			global: f.global,
			roots: [f.root],
			to: { 'plug:g': 'global', 'plug:nope': 'repository' },
		})
		expect(done.written).toEqual([])
		expect(done.refused.map((one) => [one.key, one.code])).toEqual([
			['plug:g', 'not-offered'],
			['plug:nope', 'unknown-section'],
		])
	})

	it('E12: the text the owner resolved to is written for a plugin-written section the plan leaves, never for an owner own section, and an approval alone writes nothing', () => {
		const f = fixture(shipped, head + block('plug:s', 'A', NEW), head)
		const done = enhanceInstructionFiles({
			file: f.repository,
			roots: [f.root],
			approve: ['plug:s'],
		})
		expect(done.refused).toMatchObject([{ key: 'plug:s', code: 'nothing-to-write' }])
		const stale = enhanceInstructionFiles({
			file: f.repository,
			roots: [f.root],
			resolve: { 'plug:s': 'Run the tests first. Keep commits tiny. Never push red. Newest.' },
		})
		expect(stale.written).toMatchObject([{ key: 'plug:s', file: 'repository' }])
		expect(read(f.repository)).toBe(
			ending(head + block('plug:s', 'A', 'Run the tests first. Keep commits tiny. Never push red. Newest.')),
		)
		const own = fixture(shipped, head + block('plug:s', 'A', 'Wholly mine.'))
		const approvedOnly = enhanceInstructionFiles({ file: own.repository, roots: [own.root], approve: ['plug:s'] })
		expect(approvedOnly.refused).toMatchObject([{ code: 'nothing-to-write' }])
		expect(read(own.repository)).toContain('Wholly mine.')
		const newer = enhanceInstructionFiles({ file: own.repository, roots: [own.root], resolve: { 'plug:s': NEW } })
		expect(newer.written).toEqual([])
		expect(newer.refused).toMatchObject([{ code: 'nothing-to-write' }])
		expect(read(own.repository)).toContain('Wholly mine.')
	})

	it('E13: a repository file that is also the global file, as a symlink, is written once and keeps every write', () => {
		const f = fixture(shipped, head + block('plug:s', 'A', OLD) + block('plug:t', 'B', 'Tell me.'))
		const link = join(f.root, 'LINK.md')
		symlinkSync(f.repository, link)
		const done = enhanceInstructionFiles({
			file: f.repository,
			global: link,
			roots: [f.root],
			approve: ['plug:s'],
			resolve: { 'plug:t': 'Tell me twice.' },
		})
		expect(done.written.map((one) => one.key).sort()).toEqual(['plug:s', 'plug:t'])
		const text = read(f.repository)
		expect(text).toContain(NEW)
		expect(text).toContain('Tell me twice.')
	})

	it('E14: the owner approves the opt-in: the marker and the ids are written, a section recognised by its text is judged, and a decline leaves the file byte for byte', () => {
		const original = `# Project\n\n## Whatever\n${OLD}\n\n## Mine\nMy words.\n`
		const f = fixture(shipped, original)
		const declined = enhanceInstructionFiles({ file: f.repository, roots: [f.root], approve: [] })
		expect(declined.plan.adopt).toMatchObject([{ file: 'repository', optIn: true, tag: [{ key: 'plug:s' }] }])
		expect(declined.adopted).toEqual([])
		expect(read(f.repository)).toBe(original)
		const done = enhanceInstructionFiles({ file: f.repository, roots: [f.root], adopt: ['repository'] })
		expect(done.adopted).toEqual([{ file: 'repository', path: f.repository, optedIn: true, tagged: ['plug:s'] }])
		expect(read(f.repository)).toBe(
			`${head.replace('# Project\n\n', '')}\n# Project\n\n## Whatever\n\n<!-- ail plugin: plug:s -->\n\n${OLD}\n\n## Mine\nMy words.\n`,
		)
		expect(formatInstructionFile(read(f.repository), f.repository).status).toBe('canonical')
		expect(done.plan.repository.status).toBe('judged')
		expect(done.plan.items.find((one) => one.key === 'plug:s')).toMatchObject({
			action: 'offer',
			verdict: 'outdated',
			merged: NEW,
		})
	})

	it('E15: a section that matches by heading only is tagged only after its own confirmation, and one not offered is refused', () => {
		const original = '# Project\n\n## Whatever\nMine entirely.\n'
		const f = fixture(shipped, original)
		const without = enhanceInstructionFiles({ file: f.repository, roots: [f.root], adopt: ['repository'] })
		expect(without.adopted).toMatchObject([{ optedIn: true, tagged: [] }])
		expect(read(f.repository)).not.toContain('id:')
		writeFileSync(f.repository, original)
		const confirmed = enhanceInstructionFiles({
			file: f.repository,
			roots: [f.root],
			adopt: ['repository'],
			confirm: [{ file: 'repository', key: 'plug:s' }],
		})
		expect(confirmed.adopted).toMatchObject([{ tagged: ['plug:s'] }])
		expect(read(f.repository)).toContain('## Whatever\n\n<!-- ail plugin: plug:s -->\n\nMine entirely.')
		writeFileSync(f.repository, original)
		const wrong = enhanceInstructionFiles({
			file: f.repository,
			roots: [f.root],
			adopt: ['repository'],
			confirm: [{ file: 'repository', key: 'plug:t' }],
		})
		expect(wrong.refused).toMatchObject([{ key: 'adopt:repository', code: 'unknown-confirmation' }])
		expect(read(f.repository)).toBe(original)
		const stray = enhanceInstructionFiles({
			file: f.repository,
			roots: [f.root],
			confirm: [{ file: 'repository', key: 'plug:s' }],
		})
		expect(stray.refused).toMatchObject([{ code: 'needs-adopt' }])
		expect(read(f.repository)).toBe(original)
	})

	it('E16: the owner opts the global file in with the section added, and nothing is written to it before', () => {
		const global = { 'refs/g.md': sectionFile('# G\nBe brief.\n', 'destination: global') }
		const f = fixture(global, head, '# my global\n')
		const plan = enhanceInstructionFiles({ file: f.repository, global: f.global, roots: [f.root] }).plan
		expect(plan.adopt).toMatchObject([{ file: 'global', optIn: true }])
		const done = enhanceInstructionFiles({
			file: f.repository,
			global: f.global,
			roots: [f.root],
			adopt: ['global'],
			approve: ['plug:g'],
		})
		expect(done.written).toMatchObject([{ key: 'plug:g', file: 'global' }])
		expect(read(f.global as string)).toBe(
			'<!-- ail 1.0 -->\n\n# my global\n\n# G\n\n<!-- ail plugin: plug:g -->\n\nBe brief.\n',
		)
		expect(read(f.repository)).toBe(head)
	})

	it('E17: tagging a file that opts in keeps the section from being added a second time', () => {
		const original = `${head}## Whatever\n${NEW}\n`
		const f = fixture(shipped, original)
		const plan = enhanceInstructionFiles({ file: f.repository, roots: [f.root], approve: ['plug:s'] })
		expect(plan.plan.items.find((one) => one.key === 'plug:s')).toMatchObject({ action: 'tag' })
		expect(plan.refused).toMatchObject([{ key: 'plug:s', code: 'nothing-to-write' }])
		expect(read(f.repository)).toBe(original)
		const done = enhanceInstructionFiles({ file: f.repository, roots: [f.root], adopt: ['repository'] })
		expect(done.adopted).toMatchObject([{ optedIn: false, tagged: ['plug:s'] }])
		expect(done.plan.items.find((one) => one.key === 'plug:s')).toMatchObject({ action: 'nothing', verdict: 'current' })
		expect(read(f.repository).match(/## Whatever/g)).toHaveLength(1)
	})

	it('E18: an opt-in that nothing offers, or that the file cannot take, is refused and writes nothing', () => {
		const f = fixture(shipped, head + block('plug:s', 'A', NEW))
		const none = enhanceInstructionFiles({ file: f.repository, roots: [f.root], adopt: ['repository', 'global'] })
		expect(none.refused).toMatchObject([
			{ key: 'adopt:repository', code: 'nothing-to-adopt' },
			{ key: 'adopt:global', code: 'nothing-to-adopt' },
		])
		const front = `---\nmetadata: { a: 1 }\n---\n## Whatever\n${NEW}\n`
		writeFileSync(f.repository, front)
		const blocked = enhanceInstructionFiles({ file: f.repository, roots: [f.root], adopt: ['repository'] })
		expect(blocked.plan.adopt).toMatchObject([{ blocked: expect.stringContaining('front matter') }])
		expect(blocked.refused).toMatchObject([{ code: 'blocked' }])
		expect(read(f.repository)).toBe(front)
	})

	it('E19: the subcommand takes --adopt and --confirm, and refuses a value that names neither file', async () => {
		const f = fixture(shipped, '# Project\n\n## Whatever\nMine entirely.\n')
		const { code, result } = await viaCommand([
			f.repository,
			'--root',
			f.root,
			'--adopt',
			'repository',
			'--confirm',
			'repository=plug:s',
		])
		expect(code).toBe(0)
		expect(result.adopted).toMatchObject([{ file: 'repository', optedIn: true, tagged: ['plug:s'] }])
		expect(read(f.repository)).toContain('<!-- ail plugin: plug:s -->')
		const bad = await viaCommand([f.repository, '--root', f.root, '--adopt', 'elsewhere']).catch(() => undefined)
		expect(bad?.code ?? 2).not.toBe(0)
	})

	it('E16: an outdated section a global file holds by its id is offered the newer wording once the owner approves the opt-in of that file', () => {
		const files = { ...shipped, 'refs/s.md': sectionFile(`# Whatever\n${NEW}\n`, 'destination: global') }
		const f = fixture(files, head, `# my global\n\n${block('plug:s', 'A', OLD)}`)
		const plain = enhanceInstructionFiles({
			file: f.repository,
			global: f.global,
			roots: [f.root],
			approve: ['plug:s'],
		})
		expect(plain.written).toEqual([])
		const done = enhanceInstructionFiles({
			file: f.repository,
			global: f.global,
			roots: [f.root],
			adopt: ['global'],
			approve: ['plug:s'],
		})
		expect(done.written).toMatchObject([{ key: 'plug:s', file: 'global' }])
		expect(read(f.global as string)).toContain(NEW)
		expect(read(f.repository)).toBe(head)
	})

	it('E20: an AGENTS.md with front matter is opted in through its key and tagged, and the key is part of the front matter only', () => {
		const original = `---\nname: mine\n---\n# Project\n\n## Whatever\n${OLD}\n`
		const f = fixture(shipped, original)
		const done = enhanceInstructionFiles({ file: f.repository, roots: [f.root], adopt: ['repository'] })
		expect(done.adopted).toMatchObject([{ optedIn: true, tagged: ['plug:s'] }])
		expect(read(f.repository)).toBe(
			`---\nname: mine\nmetadata:\n  ail: "1.0"\n---\n# Project\n\n## Whatever\n\n<!-- ail plugin: plug:s -->\n\n${OLD}\n`,
		)
		expect(done.plan.repository.status).toBe('judged')
	})

	it('E21: opting in a file that ends in a managed region and then adding a section leaves the section before it judged current', () => {
		const region = '<!-- buddy-agent-harness:begin -->\n\nSkills are canonical.\n\n<!-- buddy-agent-harness:end -->\n'
		const f = fixture(shipped, `# Project\n\n## Whatever\n${NEW}\n\n${region}`)
		enhanceInstructionFiles({ file: f.repository, roots: [f.root], adopt: ['repository'] })
		const added = enhanceInstructionFiles({ file: f.repository, roots: [f.root], approve: ['plug:t'] })
		expect(added.written).toMatchObject([{ key: 'plug:t', file: 'repository' }])
		const text = read(f.repository)
		expect(text.endsWith(region)).toBe(true)
		expect(text.indexOf('id: plug:t')).toBeLessThan(text.indexOf('buddy-agent-harness:begin'))
		const after = enhanceInstructionFiles({ file: f.repository, roots: [f.root] })
		expect(after.plan.items.find((one) => one.key === 'plug:s')).toMatchObject({
			action: 'nothing',
			verdict: 'current',
		})
	})
})
