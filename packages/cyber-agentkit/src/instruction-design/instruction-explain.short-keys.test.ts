import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand } from './instruction.command.js'
import { explainSkill, explainSkillFiles } from './instruction-explain.fixtures.js'
import type { SectionsExplanation } from './instruction-explain.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-explain-'))
	mkdirSync(join(root, '.git'))
})
afterEach(() => {
	rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
})
const write = (name: string, text: string) => {
	mkdirSync(dirname(join(root, name)), { recursive: true })
	writeFileSync(join(root, name), text)
	return join(root, name)
}
async function explain(...args: string[]): Promise<string> {
	stdout.mockClear()
	await cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' })
		.command(createInstructionCommand({ installedPlugins: async () => [] }))
		.parse(['node', 'cyber-agentkit', 'instruction', 'explain', ...args])
	return stdout.mock.calls.map(([chunk]) => String(chunk)).join('')
}
const data = async (...args: string[]) => JSON.parse(await explain(...args, '--format', 'json')) as SectionsExplanation

describe('instruction explain on short keys (instruction-explain R35, R46)', () => {
	it('E40: shows a dependency as written with what the key stands for, and counts it as written out (R46)', async () => {
		write(
			'guide.md',
			'<!-- ail 1.0 -->\n# Guide\n\n## Tone\n<!-- section -->\n\nPlain.\n\nNames the units.\n<!-- ail depends: #tone -->\n',
		)
		const file = (keys: string, ctl: string, web: string) =>
			write(
				'AGENTS.md',
				`<!-- ail 1.0${keys} -->\n# A\n\n## One\n<!-- ail depends: ${ctl}#tone, ${web}, #two -->\n\n## Two\n<!-- ail depends: ${ctl}#gone -->\n\nNames the units.\n<!-- ail depends: #one, #two -->\n`,
			)
		const short = file('; imports.g: guide.md; imports.web: https://example.com/a', 'g', 'web')
		const text = await explain(short)
		expect(text).toContain('    line 5: g#tone (guide.md#tone) -> guide.md#tone\n')
		expect(text).toContain('    line 5: web (https://example.com/a) (a URL, not followed)\n')
		expect(text).toContain('    line 8: g#gone (guide.md#gone): unresolved, ')
		const facts = async (path: string) =>
			(await data(path)).sections.map(({ name, reaches, dependedOnBy, stale }) => [
				name,
				reaches,
				dependedOnBy,
				stale.sections,
			])
		const found = await facts(short)
		expect(found).toEqual(await facts(file('', 'guide.md', 'https://example.com/a')))
		expect(JSON.stringify(found)).toContain('guide.md#tone')
	})

	it('E40: shows an address on a key for a URL beside the URL, never joined to it (R46)', async () => {
		const url = 'https://example.com/spec#Key_Terms'
		const file = write('AGENTS.md', `<!-- ail 1.0; imports.web: ${url}; depends: web#other, web#123 -->\n# A\n`)
		const text = await explain(file)
		expect(text).toContain(`line 1: web#other (\`other\` of ${url}) (a URL, not followed)\n`)
		expect(text).toContain(`line 1: web#123 (${url}): unresolved, `)
		expect(text).not.toMatch(/Key_Terms#/)
		const [read, wrong] = (await data(file)).sections[0]?.reads ?? []
		expect(read).toMatchObject({ target: 'web#other', standsFor: url, address: 'other', leadsTo: url })
		expect(wrong).toMatchObject({ target: 'web#123', standsFor: url, reason: 'invalid-url-address' })
	})

	it('E40: gives each unresolved dependency its own problem, when another on the line names it too (R46)', async () => {
		const file = write('AGENTS.md', '<!-- ail 1.0; imports.k: ref:x@1; depends: k#a, k -->\n# A\n')
		const text = await explain(file)
		expect(text).toContain('line 1: k#a: unresolved, the edge `k#a` does not resolve')
		expect(text).toContain('line 1: k: unresolved, the edge `k` does not resolve')
	})

	it('E40: counts the scopes and cases a use reaches as the target written out does (R46)', async () => {
		const route = (keys: string, target: string) =>
			explainSkill({
				'references/route.md': (explainSkillFiles['references/route.md'] as string)
					.replace('ail 1.0', `ail 1.0${keys}`)
					.replace('../SKILL.md#style', target),
			})
		const style = async (skill: { folder: string }) =>
			(await data(join(skill.folder, 'SKILL.md'), '--section', 'style')).sections[0]
		const short = await style(route('; imports.own: ../SKILL.md', 'own#style'))
		expect(short).toEqual(await style(route('', '../SKILL.md#style')))
		expect(short?.stale.scopes).toContain('route')
	})

	it('E41: shows each declaration as read by the scopes a dependency that uses it belongs to, or by none (R35)', async () => {
		const skill = explainSkill({
			'SKILL.md': (explainSkillFiles['SKILL.md'] as string)
				.replace(
					'  ail: "1.0"\n',
					'  ail: "1.0"\n  ail.imports.notes: references/notes.md\n  ail.imports.idle: references/notes.md\n  ail.imports.shared: https://example.com/a\n',
				)
				.replace('ail.depends: "#commands"', 'ail.depends: "#commands, shared"')
				.replace('depends: references/notes.md', 'depends: notes')
				.replace('id: unused', 'id: unused; depends: idle'),
			'references/route.md':
				'<!-- ail 1.0; imports.mine: notes.md; imports.idle: notes.md; depends: mine -->\n# Route\n',
		})
		const [own] = (await data(join(skill.folder, 'SKILL.md'))).sections
		expect(own?.stale.declarations).toEqual([
			{ key: 'notes', kind: 'import', target: 'references/notes.md', line: 7, scopes: ['root', 'route'] },
			{ key: 'idle', kind: 'import', target: 'references/notes.md', line: 8, scopes: [] },
			{ key: 'shared', kind: 'import', target: 'https://example.com/a', line: 9, scopes: ['root', 'route'] },
		])
		const text = await explain(join(skill.folder, 'references/route.md'))
		expect(text).toContain(
			'    declarations of short keys:\n      line 1: mine (import) notes.md: read by root, route\n      line 1: idle (import) notes.md: read by no scope\n',
		)
	})

	it('E41: reads one a dependency of an entry uses in the scopes that read the entry (R35)', async () => {
		const skill = explainSkill({
			'references/route.md': '<!-- ail 1.0; depends: list.md#items/R1 -->\n# Route\n',
			'references/list.md':
				'<!-- ail 1.0; imports.a: notes.md; imports.b: notes.md -->\n# L\n\n## Items\n<!-- section -->\n\n- **R1** one\n  <!-- ail depends: a -->\n- **R2** two\n  <!-- ail depends: b -->\n\nNames the units.\n<!-- ail depends: #items -->\n',
		})
		const [own] = (await data(join(skill.folder, 'references/list.md'))).sections
		expect(own?.stale.declarations).toMatchObject([
			{ key: 'a', scopes: ['root', 'route'] },
			{ key: 'b', scopes: [] },
		])
	})

	it('E41: reads one in no scope for a skill that does not opt in (R35, skill-design/test R178)', async () => {
		const files = (version: string) =>
			explainSkill({
				'SKILL.md': (explainSkillFiles['SKILL.md'] as string).replace('  ail: "1.0"\n', version),
				'references/route.md': '<!-- ail 1.0; imports.mine: notes.md; depends: mine -->\n# Route\n',
			})
		const scopes = async (version: string) =>
			(await data(join(files(version).folder, 'references/route.md'))).sections[0]?.stale.declarations
		expect(await scopes('')).toMatchObject([{ key: 'mine', scopes: [] }])
		expect(await scopes('  ail: "1.0"\n')).toMatchObject([{ key: 'mine', scopes: ['root', 'route'] }])
	})

	it('E42: says that a file cannot be read when its front matter writes a declaration twice (instruction-model/imports R5)', async () => {
		write('o.md', '---\nmetadata:\n  ail: "1.0"\n  ail.imports.k: a.md\n  ail.imports.k: a.md\n---\n\n# O\n')
		const text = await explain(write('AGENTS.md', '<!-- ail 1.0; depends: o.md#a -->\n# A\n'))
		expect(text).toContain('line 1: o.md#a: unresolved, ')
		expect(text).toContain('a declaration of a short key twice')
		expect(text).not.toContain('did not opt in')
	})

	it('E41: names the scopes of each skill of a plugin that reads the shared reference (R35)', async () => {
		write('plugin/.claude-plugin/plugin.json', JSON.stringify({ name: 'demo', skills: './skills/' }))
		write(
			'plugin/skills/loads/SKILL.md',
			'---\nname: loads\ndescription: Run it.\nmetadata:\n  ail: "1.0"\n  ail.depends: ref:demo.guide\n---\n\n# L\n\n## Done when\n\n- **C1.** It is done.\n',
		)
		write(
			'plugin/skills/loads/evals/evals.yaml',
			'trigger:\n  - { id: fire, prompt: run it, expect: fire }\noutcome:\n  - { id: overview, prompt: run it, criteria: [C1] }\nrubrics:\n  C1:\n    - contains: done\n',
		)
		const file = write(
			'plugin/references/demo.guide.md',
			'<!-- ail 1.0; imports.x: ref:other; imports.y: ref:other; depends: x -->\n# Guide\n',
		)
		const text = await explain(file)
		expect(text).toContain('      line 1: x (import) ref:other: read by root of the skill loads\n')
		expect(text).toContain('      line 1: y (import) ref:other: read by no scope\n')
	})
})
