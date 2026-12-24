import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInstructionCommand } from './instruction.command.js'

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-shared-'))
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

const guide = `<!-- ail 1.0 -->
# Demo guide

Root text.

## Tone
<!-- section -->

Plain tone.

## Other
<!-- section -->

Other text.

Names the units.
<!-- ail depends: #tone, #other -->
`

/** A skill whose \`steps\` depend on the target, with one trigger case and the outcome case \`overview\`. */
function skill(name: string, target: string, evals?: string) {
	write(
		`plugin/skills/${name}/SKILL.md`,
		`---\nname: ${name}\ndescription: Run ${name}.\nmetadata:\n  ail: "1.0"\n  ail.depends: "${target}"\n---\n\n# ${name}\n\n## Done when\n\n- **C1.** It is done.\n`,
	)
	write(
		`plugin/skills/${name}/evals/evals.yaml`,
		evals ??
			`trigger:\n  - { id: fire, prompt: run ${name}, expect: fire }\noutcome:\n  - { id: overview, prompt: run it, criteria: [C1] }\nrubrics:\n  C1:\n    - contains: done\n`,
	)
}

/** A plugin `demo` with the shared reference `demo.guide`: `demo` reads its `tone`, `loads` its root, `apart` nothing. */
function plugin(): string {
	write('plugin/.claude-plugin/plugin.json', JSON.stringify({ name: 'demo', skills: './skills/' }))
	skill('demo', 'ref:demo.guide#tone')
	skill('loads', 'ref:demo.guide')
	skill('apart', '#nothing')
	return write('plugin/references/demo.guide.md', guide)
}

const unsearched =
	"the skills outside the plugin demo that load the file by a reference name or hold it in a case's own files"

describe('instruction explain on a shared reference of a plugin (instruction-explain R42)', () => {
	it('E37: lists, per section, the scopes and cases of each skill of the plugin that read it', async () => {
		const file = plugin()
		expect(await explain(file)).toBe(
			[
				'demo.guide.md: in no skill, a shared reference of the plugin demo',
				'note: what a change would make stale is for an edit that adds, removes, or changes no id, edge, link, router row, or heading',
				`note: the file is a shared reference of the plugin demo, whose skills are searched for scopes and cases that read it: ${unsearched} are not searched, so a change may stale cases of theirs that are not listed`,
				'demo.guide.md (file root)',
				'  reads directly: none',
				'  reaches: none',
				'  depended on by: none',
				'  a change would make stale:',
				'    scopes of the skill loads: root',
				'    cases of the skill loads: overview',
				`    not searched: ${unsearched}`,
				'  stored comparisons of this file it would make stale: none',
				'demo.guide.md#tone (Tone)',
				'  reads directly: none',
				'  reaches: none',
				'  depended on by: none',
				'  a change would make stale:',
				'    scopes of the skill demo: root',
				'    cases of the skill demo: overview',
				`    not searched: ${unsearched}`,
				'  stored comparisons of this file it would make stale: none',
				'demo.guide.md#other (Other)',
				'  reads directly: none',
				'  reaches: none',
				'  depended on by: none',
				`  a change would make stale: no section here, and no case of the plugin demo; not searched: ${unsearched}`,
				'  stored comparisons of this file it would make stale: none',
				'',
			].join('\n'),
		)
		const data = JSON.parse(await explain(file, '--section', 'tone', '--format', 'json'))
		expect(data.searched).toBe('demo')
		expect(data.sections[0].stale.loadedBy).toEqual([
			{
				skill: 'demo',
				scopes: ['root'],
				cases: ['overview'],
				parts: [{ input: 'reference demo.guide#tone', scopes: ['root'] }],
			},
		])
	})

	it('E37: names a skill of the plugin whose evals cannot be read', async () => {
		const file = plugin()
		skill('broken', 'ref:demo.guide#tone', 'outcome: [')
		const shown = await explain(file)
		expect(shown).toMatch(
			/\nnote: the evals of the skill broken cannot be read \(.+\), so no scope or case of it is listed\n/,
		)
		expect(shown).toContain('    cases of the skill demo: overview\n')
	})

	it('E37: says no skill is searched for a file outside any plugin', async () => {
		const shown = await explain(write('elsewhere/references/demo.guide.md', guide))
		expect(shown).toContain('demo.guide.md: in no skill, so no scope or case\n')
		expect(shown).toContain(
			'skills that load it by a reference name, and skills whose cases hold it in their own files, are not searched',
		)
	})
})
