import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkLayout } from './layout-checks.js'
import { byId, goodSkillMd, makeSkill, tempFolder } from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'

/** A skill at `<repository>/<at>/release-notes`, in a folder that holds `.git`, with the repository files given. */
function skillAt(at: string, files: Record<string, string>, repository: Record<string, string> = {}): SkillFiles {
	const root = tempFolder('layout-')
	mkdirSync(join(root, '.git'))
	const write = (base: string, all: Record<string, string>) => {
		for (const [path, text] of Object.entries(all)) {
			mkdirSync(dirname(join(base, path)), { recursive: true })
			writeFileSync(join(base, path), text)
		}
	}
	write(root, repository)
	const folder = join(root, at, 'release-notes')
	write(folder, files)
	return readSkill(folder) as SkillFiles
}

describe('checkLayout', () => {
	it('passes a skill in a skills root with only the standard folders', () => {
		const outcomes = checkLayout(
			makeSkill({
				'SKILL.md': goodSkillMd,
				'README.md': 'x',
				'skill.json': '{"distribution":{"install_via":"package_manager","package":{"name":"p"}}}',
				'references/a.md': 'x',
				'scripts/a.mjs': 'x',
				'assets/logo.png': 'x',
				'evals/evals.yaml': 'x',
				'agents/openai.yaml': 'x',
			}),
		)
		expect(outcomes.map(({ id, status }) => `${id} ${status}`)).toEqual([
			'SHP-7 pass',
			'SHP-8 pass',
			'SHP-9 pass',
			'SHP-10 pass',
			'SHP-11 pass',
			'SHP-21 pass',
		])
	})

	it('SHP-7 fails a skill folder that is not directly in a skills folder', () => {
		const skill = skillAt('tools', { 'SKILL.md': goodSkillMd })
		expect(byId(checkLayout(skill))['SHP-7']).toMatchObject({
			status: 'fail',
			message: expect.stringContaining('"tools"'),
		})
	})

	it('SHP-8 fails a shipped skill that points outside its folder', () => {
		const md = `${goodSkillMd}\nSee [guide](../../docs/guide.md), \`docs/guide.md\`, and ../other/SKILL.md; [own](references/a.md).\n`
		const skill = skillAt(
			'skills',
			{ 'SKILL.md': md, 'references/a.md': 'Run ../scripts/a.mjs and read src/index.ts.', 'scripts/a.mjs': 'x' },
			{ 'docs/guide.md': 'x', 'src/index.ts': 'x' },
		)
		const outcome = byId(checkLayout(skill))['SHP-8']
		expect(outcome).toMatchObject({ status: 'fail', file: 'SKILL.md' })
		expect(outcome?.message).toContain('points to ../../docs/guide.md')
		expect(outcome?.message).toContain('points to docs/guide.md')
		expect(outcome?.message).toContain('points to ../other/SKILL.md')
		expect(outcome?.message).toContain('references/a.md points to src/index.ts')
		expect(outcome?.message).not.toContain('../scripts/a.mjs')
		expect(outcome?.message).not.toContain('references/a.md,')
	})

	describe('SHP-8 on declared paths (instruction-model/imports R17)', () => {
		const declares = (target: string) => `<!-- ail 1.0; imports.up: ${target} -->\n\n# A\n`
		const front = (target: string) =>
			goodSkillMd.replace('description:', `metadata:\n  ail: "1.0"\n  ail.imports.up: ${target}\ndescription:`)
		const shp8 = (files: Record<string, string>) =>
			byId(checkLayout(skillAt('skills', files, { 'docs/guide.md': 'x', 'skills/other.md': 'x' })))['SHP-8']

		it('E1: fails one in the front matter of SKILL.md, as any other path outside', () => {
			for (const target of ['../other.md', '../../docs/guide.md', '/etc/guide.md'])
				expect(shp8({ 'SKILL.md': front(target) })).toMatchObject({
					status: 'fail',
					file: 'SKILL.md',
					message: `SKILL.md points to ${target}, outside the skill folder`,
				})
		})

		it('E1: fails one in a file a run loads: linked, named, depended on, or loaded by name, and what that leads to', () => {
			const outside = declares('../../other.md')
			const leads: [string, Record<string, string>][] = [
				[`${goodSkillMd}\nRead [a](references/a.md).\n`, { 'references/a.md': outside }],
				[`${goodSkillMd}\nRead \`references/a.md\`.\n`, { 'references/a.md': outside }],
				[
					`${goodSkillMd}\nRead [b](references/b.md).\n`,
					{ 'references/b.md': '<!-- ail 1.0; imports.x: a.md; depends: x -->\n\n# B\n', 'references/a.md': outside },
				],
				[
					goodSkillMd.replace('description:', 'metadata:\n  references: demo.guide\ndescription:'),
					{ 'references/demo.guide.default.md': outside },
				],
			]
			for (const [md, files] of leads)
				expect(shp8({ 'SKILL.md': md, ...files })?.message).toContain(
					'points to ../../other.md, outside the skill folder',
				)
		})

		it('E3: a dependency or a mention through a key gives what the same one written out gives, in a file no run loads', () => {
			const lines = '\n\n# A\n'
			for (const [target, address, points] of [
				['../../other.md', '', '../../other.md'],
				['../../other.md', '#x', '../../other.md'],
				['docs/guide.md', '', 'docs/guide.md'],
				['a.md', '', undefined],
				['https://example.com/docs/guide.md', '', undefined],
			] as const) {
				const files = (text: string) => ({ 'SKILL.md': goodSkillMd, 'references/a.spec.md': text })
				const written = shp8(files(`<!-- ail 1.0; depends: ${target}${address} -->${lines}`))
				expect(shp8(files(`<!-- ail 1.0; imports.k: ${target}; depends: k${address} -->${lines}`)), target).toEqual(
					written,
				)
				expect(written?.message ?? '').toContain(points ?? '')
				expect(written?.status).toBe(points === undefined ? 'pass' : 'fail')
			}
			const mention = `<!-- ail 1.0; imports.k: ../../other.md -->${lines}\nSee [k#x].\n`
			expect(shp8({ 'SKILL.md': goodSkillMd, 'references/a.spec.md': mention })).toMatchObject({ status: 'fail' })
		})

		it('E2: passes one in a file no run loads, and any path inside, a URL, and a reference', () => {
			expect(shp8({ 'SKILL.md': goodSkillMd, 'references/a.spec.md': declares('../../other.md') })).toMatchObject({
				status: 'pass',
			})
			const loaded = `${goodSkillMd}\nRead [b](references/b.md).\n`
			for (const target of ['a.md', '../SKILL.md', 'https://example.com/x', 'ref:other'])
				expect(shp8({ 'SKILL.md': loaded, 'references/b.md': declares(target) })).toMatchObject({ status: 'pass' })
			// A declaration leads to nothing by itself.
			const keyed = { 'references/b.md': declares('a.spec.md'), 'references/a.spec.md': declares('../../other.md') }
			expect(shp8({ 'SKILL.md': loaded, ...keyed })).toMatchObject({ status: 'pass' })
		})
	})

	it('SHP-8 passes a repository path that does not exist, and a skill in a dot-folder root', () => {
		const md = `${goodSkillMd}\nPut the code in src/index.ts and read ../../docs/guide.md.\n`
		expect(
			byId(checkLayout(skillAt('skills', { 'SKILL.md': `${goodSkillMd}\nWrite src/new.ts.\n` })))['SHP-8'],
		).toMatchObject({
			status: 'pass',
		})
		expect(
			byId(checkLayout(skillAt('.agents/skills', { 'SKILL.md': md }, { 'src/index.ts': 'x' })))['SHP-8'],
		).toMatchObject({
			status: 'pass',
		})
	})

	it.each([
		['{', 'not valid JSON'],
		['[]', 'not an object'],
		['{"distribution":{"install_via":"curl"}}', '"curl", not "package_manager"'],
		['{"distribution":{}}', 'missing, not "package_manager"'],
		['{"distribution":{"install_via":"package_manager"}}', 'no `distribution.package.name`'],
	])('SHP-9 fails skill.json %s', (json, message) => {
		const outcome = byId(checkLayout(makeSkill({ 'SKILL.md': goodSkillMd, 'skill.json': json })))['SHP-9']
		expect(outcome).toMatchObject({ status: 'fail', file: 'skill.json', message: expect.stringContaining(message) })
	})

	it('SHP-9 passes skill.json with no distribution', () => {
		expect(byId(checkLayout(makeSkill({ 'SKILL.md': goodSkillMd, 'skill.json': '{}' })))['SHP-9']).toMatchObject({
			status: 'pass',
		})
	})

	it('SHP-10 fails a non-standard folder and non-YAML files in agents/', () => {
		const outcome = byId(
			checkLayout(
				makeSkill({
					'SKILL.md': goodSkillMd,
					'docs/a.md': 'x',
					'agents/openai.yaml': 'x',
					'agents/reviewer.md': 'x',
					'.github/x.yml': 'x',
				}),
			),
		)['SHP-10']
		expect(outcome).toMatchObject({ status: 'fail', file: 'docs/' })
		expect(outcome?.message).toContain('docs/ is not a standard skill folder')
		expect(outcome?.message).toContain('agents/reviewer.md is in agents/, which holds YAML only')
		expect(outcome?.message).not.toContain('.github')
		expect(outcome?.message).not.toContain('openai.yaml')
	})

	it('SHP-11 fails static resources, and extra Markdown in the root that SKILL.md links', () => {
		const outcome = byId(
			checkLayout(
				makeSkill({
					'SKILL.md': `${goodSkillMd}\nSee [the guide](GUIDE.md) and [the readme](README.md).\n`,
					'README.md': 'See [back](SKILL.md).',
					'logo.png': 'x',
					'config.yaml': 'x',
					'report.template.md': 'x',
					'GUIDE.md': 'x',
					'skill.json': '{}',
				}),
			),
		)['SHP-11']
		expect(outcome).toMatchObject({ status: 'fail' })
		expect(outcome?.message).toContain('GUIDE.md is extra documentation, linked from SKILL.md; move it to references/')
		for (const file of ['logo.png', 'config.yaml', 'report.template.md'])
			expect(outcome?.message).toContain(`${file} is a static resource; move it to assets/`)
		expect(outcome?.message).not.toMatch(/README\.md is|SKILL\.md is|skill\.json/)
	})

	const shp11 = (body: string, files: Record<string, string>) =>
		byId(checkLayout(makeSkill({ 'SKILL.md': `${goodSkillMd}\n${body}\n`, ...files })))['SHP-11']

	it('SHP-11 fails a root file linked from a file that SKILL.md links (#752)', () => {
		const outcome = shp11('[a](references/a.md)', {
			'references/a.md': '[b](b.md#part)',
			'references/b.md': '[notes](../notes.md)',
			'notes.md': 'x',
		})
		expect(outcome).toMatchObject({ status: 'fail', file: 'notes.md' })
		expect(outcome?.message).toBe(
			'notes.md is extra documentation, linked from references/b.md; move it to references/',
		)
	})

	it('SHP-11 passes root Markdown files nothing reachable from SKILL.md links, whatever their names (#752)', () => {
		expect(
			shp11('[a](references/a.md)', {
				'references/a.md': 'x',
				'references/unlinked.md': '[notes](../notes.md)',
				'release-notes.spec.md': '[changes](release-notes.changes.md)',
				'release-notes.changes.md': 'x',
				'release-notes.verdicts.md': 'x',
				'notes.md': 'x',
			}),
		).toMatchObject({ status: 'pass' })
	})

	it('SHP-11 reads links only: a file the text only names is not reached (#752)', () => {
		expect(
			shp11('Notes are in notes.md and `[here](notes.md)`.\n\n```\n[here](notes.md)\n```', { 'notes.md': 'x' }),
		).toMatchObject({ status: 'pass' })
	})

	it('SHP-11 fails the skill spec that SKILL.md links, and says to remove the link (#752)', () => {
		const outcome = shp11('[spec](./release-notes.spec.md)', { 'release-notes.spec.md': 'x' })
		expect(outcome).toMatchObject({ status: 'fail', file: 'release-notes.spec.md' })
		expect(outcome?.message).toBe(
			"release-notes.spec.md is the skill's spec, linked from SKILL.md; it is about the skill's design, not its run time, so an agent that loads it spends tokens on nothing it needs; remove the link",
		)
	})

	it('SHP-11 fails the skill spec linked only from a reached reference (#752)', () => {
		const outcome = shp11('[a](references/a.md)', {
			'references/a.md': '[spec](../release-notes.spec.md)',
			'release-notes.spec.md': 'x',
		})
		expect(outcome?.message).toContain("release-notes.spec.md is the skill's spec, linked from references/a.md;")
		expect(outcome?.message).not.toContain('move it')
	})

	it('SHP-11 reads a link with a stray percent sign as written, and still follows the others (#821)', () => {
		const outcome = shp11('[x](100%.md) [y](50%.md) [a](references/a.md)', {
			'references/a.md': '[notes](../notes.md)',
			'100%.md': 'x',
			'notes.md': 'x',
		})
		expect(outcome?.message).toContain('100%.md is extra documentation, linked from SKILL.md;')
		expect(outcome?.message).toContain('notes.md is extra documentation, linked from references/a.md;')
	})

	it('SHP-11 ends on links that form a cycle, and names each file that links the target (#752)', () => {
		const outcome = shp11('[a](references/a.md) [notes](notes.md)', {
			'references/a.md': '[b](b.md) [self](a.md)',
			'references/b.md': '[a](a.md) [skill](../SKILL.md) [notes](../notes.md)',
			'notes.md': '[a](references/a.md) [self](notes.md)',
		})
		expect(outcome?.message).toBe(
			'notes.md is extra documentation, linked from SKILL.md and references/b.md; move it to references/',
		)
	})
})

describe('checkLayout links with a stray percent sign (#821)', () => {
	const shp8 = (files: Record<string, string>) =>
		byId(checkLayout(skillAt('skills', files, { 'skills/other.md': 'x' })))['SHP-8']

	it('SHP-8 reads the link as written, inside the folder or outside it', () => {
		expect(shp8({ 'SKILL.md': `${goodSkillMd}\nSee [x](100%.md).\n` })).toMatchObject({ status: 'pass' })
		expect(shp8({ 'SKILL.md': `${goodSkillMd}\nSee [x](../100%.md#a).\n` })).toMatchObject({
			status: 'fail',
			message: 'SKILL.md points to ../100%.md, outside the skill folder',
		})
	})

	it('SHP-8 still follows the other links of a file a run loads to a declared path', () => {
		const md = `${goodSkillMd}\nSee [x](100%.md), then [a](references/a.md).\n`
		const a = '<!-- ail 1.0; imports.up: ../../other.md -->\n\n# A\n'
		expect(shp8({ 'SKILL.md': md, 'references/a.md': a })).toMatchObject({ status: 'fail', file: 'references/a.md' })
	})
})
