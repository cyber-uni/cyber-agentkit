import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { referenceLayers } from '../references/reference-layers.js'
import { runInputOptions, scopeClosures } from '../skill-design/input-hashes.js'
import { readSkill, type SkillFiles } from '../skill-design/skill-files.js'
import { createInstructionCommand } from './instruction.command.js'

// `instruction explain <file>` reads the file it is given by itself (instruction-explain R38); a run of `skill test`
// reads a named reference composed from real files on disk (instruction-model R33 to R37). These tests put the same
// file in place as a reference's layer and check that both readers agree on whether it opts in.

const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'instruction-layers-'))
	mkdirSync(join(root, '.git'))
})
afterEach(() => {
	rmSync(root, { recursive: true, force: true })
	stdout.mockClear()
	stderr.mockClear()
})
const printed = () => stdout.mock.calls.map(([chunk]) => String(chunk)).join('')

async function explain(...args: string[]): Promise<{ code: number; out: string }> {
	stdout.mockClear()
	stderr.mockClear()
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
		createInstructionCommand({ installedPlugins: async () => [] }),
	)
	let code: number
	try {
		const result = await app.parse<number | undefined>(['node', 'cyber-agentkit', 'instruction', 'explain', ...args])
		code = typeof result === 'number' ? result : 0
	} catch (error) {
		code = (error as { code?: number }).code ?? 1
	}
	return { code, out: printed() }
}

const write = (path: string, text: string) => {
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, text)
	return path
}

const comment = '<!-- instruction-lang: 1.0 -->\n'
const body = '# Probe\n\nRoot text.\n\n## Tone\n<!-- id: tone -->\n\nTone text.\n'
const optedIn = 'metadata:\n  instruction-lang: "1.0"'

/**
 * A plugin `probeplug` holding the skill `probe-demo`, which loads `probe.ref` by name and depends on its `#tone`
 * section; `default` is the skill's default file of the reference and `plugin`, when given, the plugin's own layer.
 */
function probePlugin(layers: { default: string; plugin?: string }): { skill: SkillFiles; files: string[] } {
	const plugin = join(root, 'probeplug')
	write(join(plugin, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'probeplug', skills: './skills/' }))
	const folder = join(plugin, 'skills', 'probe-demo')
	write(
		join(folder, 'SKILL.md'),
		`---\nname: probe-demo\ndescription: Route a probe demo request. Not for anything else.\n${optedIn}\n  references: probe.ref\n  depends: ref:probe.ref#tone\n---\n\n# Probe demo\n\nLoad \`probe.ref\` with the \`reference\` skill.\n\n## Steps\n<!-- id: steps; depends: ref:probe.ref#tone -->\n\nFollow the tone.\n\n## Done when\n\n- **C1.** The request reaches one command.\n`,
	)
	write(
		join(folder, 'evals', 'evals.yaml'),
		'trigger:\n  - { id: fire-route, prompt: route a probe demo request, expect: fire }\noutcome:\n  - { id: overview, prompt: what can you do, criteria: [C1] }\nrubrics:\n  C1:\n    - contains: "command"\n',
	)
	const files = [write(join(folder, 'references', 'probe.ref.default.md'), layers.default)]
	if (layers.plugin !== undefined) files.push(write(join(plugin, 'references', 'probe.ref.md'), layers.plugin))
	return { skill: readSkill(folder) as SkillFiles, files }
}

/** How the root scope of a run reads `probe.ref`: by its sections (`root`), whole, with its front matter as an input. */
async function runReads(skill: SkillFiles) {
	const layers = await referenceLayers({ cwd: root, home: homedir(), platform: process.platform, env: process.env })
	const options = await runInputOptions(layers, skill.folder, { harness: 'claude-code', installed: async () => [] })
	const closures = scopeClosures(skill, options)
	if ('problem' in closures) throw new Error(closures.problem)
	const scope = closures.scopes['root']
	return {
		bySections: scope?.root.includes('reference probe.ref') === true,
		whole: scope?.whole.includes('reference probe.ref') === true,
		front: Object.keys(scope?.inputs ?? {}).includes('reference probe.ref front matter'),
	}
}

/** Each front matter case: its label, the text of the file, and whether it opts in. */
const cases: [label: string, text: string, opts: boolean][] = [
	['no front matter', `${comment}${body}`, true],
	['an empty block', `---\n---\n${comment}${body}`, true],
	['a block holding only a comment', `---\n# c\n---\n${comment}${body}`, true],
	['notice', `---\nnotice: "Generated."\n---\n${comment}${body}`, true],
	['aliases', `---\naliases: [old.ref]\n---\n${comment}${body}`, true],
	['declined', `---\ndeclined: [other]\n---\n${comment}${body}`, true],
	['merge', `---\nmerge: patch\n---\n${comment}${body}`, true],
	['extends', `---\nextends: [probeplug]\n---\n${comment}${body}`, true],
	['sources', `---\nsources: [a.md]\n---\n${comment}${body}`, true],
	['request', `---\nrequest: write the probe\n---\n${comment}${body}`, true],
	['description', `---\ndescription: d\n---\n${comment}${body}`, false],
	['metadata.instruction-lang', `---\n${optedIn}\n---\n${body}`, true],
	['front matter that is not valid YAML', `---\na: [unclosed\n---\n${comment}${body}`, true],
	['a list', `---\n- a\n---\n${comment}${body}`, true],
	['a bare value', `---\nhello\n---\n${comment}${body}`, true],
	['metadata with no value', `---\nmetadata:\n---\n${comment}${body}`, true],
	['metadata that is not a map', `---\nmetadata: x\n---\n${comment}${body}`, true],
	['an empty metadata map', `---\nmetadata: {}\n---\n${comment}${body}`, false],
	['a block closed by ...', `---\ndescription: d\n...\n${comment}${body}`, false],
	['a block closed by ... holding the opt-in', `---\n${optedIn}\n...\n${body}`, true],
	['CRLF, notice', `---\nnotice: n\n---\n${comment}${body}`.replace(/\n/g, '\r\n'), true],
	['CRLF, description', `---\ndescription: d\n---\n${comment}${body}`.replace(/\n/g, '\r\n'), false],
	['CRLF, no front matter', `${comment}${body}`.replace(/\n/g, '\r\n'), true],
	['a byte-order mark, no front matter', `﻿${comment}${body}`, true],
	['a byte-order mark, notice', `﻿---\nnotice: n\n---\n${comment}${body}`, true],
	['a byte-order mark, description', `﻿---\ndescription: d\n---\n${comment}${body}`, false],
]

describe('instruction explain <file> and a run agree on the opt-in of a reference layer (instruction-model R33 to R37, instruction-explain R38)', () => {
	for (const [label, text, opts] of cases)
		it(`R33, R36, R37, R38, only layer: the skill default, with ${label}`, async () => {
			const { skill, files } = probePlugin({ default: text })

			expect((await explain(files[0] as string)).code === 0).toBe(opts)
			const run = await runReads(skill)
			expect(run.bySections).toBe(opts)
			expect(run.whole).toBe(!opts)
			expect(run.front).toBe(text.includes('instruction-lang: "1.0"'))
			const shown = await explain(join(skill.folder, 'SKILL.md'), '--case', 'overview')
			expect(shown.out).toContain(opts ? '  reference probe.ref [root only]\n' : '  reference probe.ref [whole]\n')
		})

	for (const [label, text, opts] of cases)
		it(`R33, R34, R36, R37, R38, top layer: a plugin-tier layer over a comment-form default, with ${label}`, async () => {
			const { skill, files } = probePlugin({ default: `${comment}${body}`, plugin: text })

			expect((await explain(files[1] as string)).code === 0).toBe(opts)
			const run = await runReads(skill)
			expect(run.bySections).toBe(opts)
			expect(run.whole).toBe(!opts)
			expect(run.front).toBe(text.includes('instruction-lang: "1.0"'))
		})
})

describe('a layer that adds front matter over a comment-form default (instruction-model R34)', () => {
	it('R34: a description-only plugin layer over a comment-form default makes the run read the reference whole', async () => {
		const { skill } = probePlugin({ default: `${comment}${body}`, plugin: '---\ndescription: d\n---\n' })

		expect(await runReads(skill)).toEqual({ bySections: false, whole: true, front: false })
		const shown = await explain(join(skill.folder, 'SKILL.md'), '--case', 'overview')
		expect(shown.out).toContain('  reference probe.ref [whole]\n')
		// The default file read by itself still opts in: explain reads the file it is given, not the composed reference.
		expect((await explain(join(skill.folder, 'references', 'probe.ref.default.md'))).code).toBe(0)
	})

	it('R34: with metadata.instruction-lang in the composed front matter, the run reads the reference by its sections', async () => {
		const { skill } = probePlugin({ default: `${comment}${body}`, plugin: `---\ndescription: d\n${optedIn}\n---\n` })

		expect(await runReads(skill)).toEqual({ bySections: true, whole: false, front: true })
		const shown = await explain(join(skill.folder, 'SKILL.md'), '--case', 'overview')
		expect(shown.out).toContain('  reference probe.ref [root only]\n')
		expect(shown.out).toContain('  reference probe.ref front matter [whole]\n')
		expect(shown.out).toContain('  reference probe.ref#tone\n')
	})

	it('R34: a notice-only plugin layer adds no front matter, so the comment form still opts the reference in', async () => {
		const { skill } = probePlugin({ default: `${comment}${body}`, plugin: '---\nnotice: "Generated."\n---\n' })

		expect(await runReads(skill)).toEqual({ bySections: true, whole: false, front: false })
	})
})
