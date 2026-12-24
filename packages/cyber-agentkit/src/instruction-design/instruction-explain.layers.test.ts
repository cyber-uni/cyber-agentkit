import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { cli } from 'clibuilder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { referenceLayers } from '../references/reference-layers.js'
import { runInputOptions, scopeClosures } from '../skill-design/input-hashes.js'
import { readSkill, type SkillFiles } from '../skill-design/skill-files.js'
import { createInstructionCommand } from './instruction.command.js'

// `instruction explain <file>` reads a file by itself (instruction-explain R38), or, when it is one of the layers a named
// reference is composed from, by that reference's opt-in (R41); a run of `skill test` reads a named reference composed
// from real files on disk (instruction-model R33 to R37). These tests put the same file in place as a reference's layer
// and check that both readers agree on whether it opts in.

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
	return explainWith(undefined, ...args)
}

/** The command as a plugin that ships it runs it: `plugin` is the host plugin, whose references are a layer. */
async function explainWith(
	plugin: { name: string; root: string } | undefined,
	...args: string[]
): Promise<{ code: number; out: string }> {
	stdout.mockClear()
	stderr.mockClear()
	const app = cli({ name: 'cyber-agentkit', version: '0.0.0', description: 'x', format: 'text' }).command(
		createInstructionCommand({ installedPlugins: async () => [], plugin }),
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

const comment = '<!-- ail 1.0 -->\n'
const body =
	'# Probe\n\nRoot text.\n\n## Tone\n<!-- section -->\n\nTone text.\n\nNames the units.\n<!-- ail depends: #tone -->\n'
const optedIn = 'metadata:\n  ail: "1.0"'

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
		`---\nname: probe-demo\ndescription: Route a probe demo request. Not for anything else.\n${optedIn}\n  references: probe.ref\n  ail.depends: ref:probe.ref#tone\n---\n\n# Probe demo\n\nLoad \`probe.ref\` with the \`reference\` skill.\n\n## Steps\n<!-- ail depends: ref:probe.ref#tone -->\n\nFollow the tone.\n\n## Done when\n\n- **C1.** The request reaches one command.\n\nNames the units.\n<!-- ail depends: #steps -->\n`,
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
	['metadata.ail', `---\n${optedIn}\n---\n${body}`, true],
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
			expect(run.front).toBe(text.includes('ail: "1.0"'))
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
			expect(run.front).toBe(text.includes('ail: "1.0"'))
		})
})

describe('a layer that adds front matter over a comment-form default (instruction-model R34)', () => {
	it('R34: a description-only plugin layer over a comment-form default makes the run read the reference whole', async () => {
		const { skill } = probePlugin({ default: `${comment}${body}`, plugin: '---\ndescription: d\n---\n' })

		expect(await runReads(skill)).toEqual({ bySections: false, whole: true, front: false })
		const shown = await explain(join(skill.folder, 'SKILL.md'), '--case', 'overview')
		expect(shown.out).toContain('  reference probe.ref [whole]\n')
		// The default file would opt in by itself, but the reference it is a layer of does not (instruction-explain R41).
		expect((await explain(join(skill.folder, 'references', 'probe.ref.default.md'))).code).toBe(1)
	})

	it('R34: with metadata.ail in the composed front matter, the run reads the reference by its sections', async () => {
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

describe('instruction explain on a layer of a composed reference (instruction-explain R41)', () => {
	const errors = () => stderr.mock.calls.map(([chunk]) => String(chunk)).join('')
	const override =
		'---\ndescription: Ours.\n---\n# Probe\n\n## Tone\n<!-- section -->\n\nOur tone.\n\nNames the units.\n<!-- ail depends: #tone -->\n'

	/** A plugin `demo` that ships `demo.guide`, opted in by its front matter, and a repository file that overrides it. */
	function overridden(own: string) {
		const plugin = { name: 'demo', root: join(root, 'plugin') }
		write(join(plugin.root, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'demo' }))
		write(join(plugin.root, 'references', 'demo.guide.md'), `---\n${optedIn}\n---\n${body}`)
		mkdirSync(join(root, 'repo', '.git'), { recursive: true })
		return { plugin, file: write(join(root, 'repo', '.agents', 'references', 'demo.guide.md'), own) }
	}

	it("E36: reads a repository's override with no `metadata` as opted in, and names the plugin layer the opt-in came from", async () => {
		const { plugin, file } = overridden(override)
		const shown = await explainWith(plugin, file)
		expect(shown.code).toBe(0)
		expect(shown.out).toContain(
			'\nnote: the file is a layer of the reference demo.guide, composed, lowest first, from plugin demo, repository; the opt-in comes from the front matter of plugin demo\n',
		)
		expect(shown.out).toContain('\ndemo.guide.md#tone (Tone)\n')
		const data = JSON.parse((await explainWith(plugin, file, '--format', 'json')).out)
		expect(data.composed).toEqual({
			reference: 'demo.guide',
			layers: ['plugin demo', 'repository'],
			version: '1.0',
			optInFrom: 'plugin demo',
		})
		// Only the opt-in is composed: the ranges are those of the file itself.
		expect(override.slice(data.model.sections[1].range.start)).toMatch(/^## Tone/)
	})

	it('E36: reads by itself the only layer of a reference, and a file the reference does not use', async () => {
		const { plugin, file } = overridden(override)
		const only = await explainWith(plugin, join(plugin.root, 'references', 'demo.guide.md'))
		expect(only.code).toBe(0)
		expect(only.out).not.toContain('is a layer of')
		// Without the plugin there is one layer, so the file's own front matter decides.
		expect((await explainWith(undefined, file)).code).toBe(1)
		expect(errors()).toBe(
			`error: not-opted-in: ${file} does not opt in to the instruction language, so it has no model to explain\n`,
		)
	})

	it('E36: takes the opt-in of a skill default a plugin layer leaves out, as the run does', async () => {
		const { skill, files } = probePlugin({ default: `---\n${optedIn}\n---\n${body}`, plugin: override })
		expect((await runReads(skill)).bySections).toBe(true)
		const shown = await explain(files[1] as string)
		expect(shown.code).toBe(0)
		expect(shown.out).toContain(
			'from default of probe-demo, plugin probeplug; the opt-in comes from the front matter of default of probe-demo\n',
		)
	})

	it('E36: says the opt-in comes from the comment form when the composed front matter holds nothing', async () => {
		const { files } = probePlugin({ default: `${comment}${body}`, plugin: body.replace('Root text.\n\n', '') })
		const shown = await explain(files[1] as string)
		expect(shown.code).toBe(0)
		expect(shown.out).toContain('; the opt-in comes from the comment form in the composed text\n')
	})

	it('E36: fails a file whose composed reference does not opt in, naming the layers', async () => {
		const { files } = probePlugin({ default: `${comment}${body}`, plugin: '---\ndescription: d\n---\n' })
		expect((await explain(files[0] as string)).code).toBe(1)
		expect(errors()).toContain(
			'is a layer of the reference probe.ref, composed, lowest first, from default of probe-demo, plugin probeplug, which does not opt in to the instruction language, so it has no model to explain\n',
		)
	})
})
