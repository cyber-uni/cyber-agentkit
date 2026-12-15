import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { compareResultsFolder } from './instruction-compare.js'
import { comparisonName, readWording, sectionOf, slug, textHash } from './wording.js'

const agents = [
	'# AGENTS.md',
	'',
	'## Commit Discipline',
	'',
	'Commit each unit.',
	'',
	'### Staging',
	'',
	'Stage only your files.',
	'',
	'```md',
	'## Not a heading',
	'```',
	'',
	'## Project overview',
	'',
	'A toolkit.',
	'',
].join('\n')

function folder(): string {
	const dir = mkdtempSync(join(tmpdir(), 'wording-'))
	writeFileSync(join(dir, 'AGENTS.md'), agents)
	writeFileSync(join(dir, 'draft.md'), 'Commit when done.\n')
	return dir
}

describe('sectionOf', () => {
	it('takes the section from its heading to the next heading at its level or above, keeping its subsections', () => {
		expect(sectionOf(agents, 'Commit Discipline')).toEqual({
			section: 'Commit Discipline',
			text: '## Commit Discipline\n\nCommit each unit.\n\n### Staging\n\nStage only your files.\n\n```md\n## Not a heading\n```\n',
		})
	})

	it('matches a heading by its anchor or in another case', () => {
		expect(sectionOf(agents, 'commit-discipline')).toMatchObject({ section: 'Commit Discipline' })
		expect(sectionOf(agents, 'PROJECT OVERVIEW')).toMatchObject({ text: '## Project overview\n\nA toolkit.\n' })
	})

	it('ignores a heading inside a fenced code block', () => {
		expect(sectionOf(agents, 'Not a heading')).toMatchObject({ problem: 'missing' })
	})

	it('reports a heading that appears twice as ambiguous', () => {
		expect(sectionOf('## A\n\nx\n\n## A\n\ny\n', 'A')).toMatchObject({ problem: 'ambiguous' })
	})
})

describe('readWording', () => {
	it('reads a whole file', () => {
		const dir = folder()
		expect(readWording('draft.md', dir)).toMatchObject({ source: 'draft.md', text: 'Commit when done.\n' })
		expect(readWording('draft.md', dir)).not.toHaveProperty('section')
	})

	it('reads one section of a file', () => {
		const dir = folder()
		expect(readWording('AGENTS.md#Project overview', dir)).toMatchObject({
			path: join(dir, 'AGENTS.md'),
			section: 'Project overview',
			text: '## Project overview\n\nA toolkit.\n',
		})
	})

	it('names a missing file, and a missing section with the headings the file has', () => {
		const dir = folder()
		expect(readWording('NOPE.md', dir)).toEqual({ code: 'wording-missing', problem: 'no file NOPE.md' })
		expect(readWording('AGENTS.md#Delegation', dir)).toEqual({
			code: 'section-missing',
			problem:
				'AGENTS.md has no heading Delegation; its headings are AGENTS.md, Commit Discipline, Staging, Project overview',
		})
	})
})

describe('comparisonName', () => {
	it('is the section anchor, else the file name', () => {
		const dir = folder()
		const section = readWording('AGENTS.md#Commit Discipline', dir)
		const whole = readWording('draft.md', dir)
		if ('problem' in section || 'problem' in whole) throw new Error('unread')
		expect(comparisonName(section)).toBe('commit-discipline')
		expect(comparisonName(whole)).toBe('draft')
		expect(slug('Hello, World!')).toBe('hello-world')
	})
})

const scoped = [
	'<!-- instruction-lang: 1.0 -->',
	'# AGENTS.md',
	'',
	'## Commit Discipline',
	'<!-- id: commits -->',
	'',
	'Commit each unit.',
	'',
	'### Refs',
	'<!-- id: refs -->',
	'',
	'Commit refs.',
	'',
	'## Skills',
	'<!-- id: skills -->',
	'',
	'### Refs',
	'<!-- id: refs -->',
	'',
	'Skill refs.',
	'',
	'## Staging',
	'',
	'Stage only yours.',
	'',
].join('\n')

function opted(text = scoped): string {
	const dir = mkdtempSync(join(tmpdir(), 'wording-'))
	writeFileSync(join(dir, 'AGENTS.md'), text)
	writeFileSync(join(dir, 'plain.md'), '# Plain\n\n## Other\n\nx\n')
	writeFileSync(join(dir, 'a#b.md'), 'whole\n')
	return dir
}
const read = (name: string, dir: string) => {
	const wording = readWording(name, dir)
	if ('problem' in wording) throw new Error(wording.problem)
	return wording
}

describe('naming a wording by section address', () => {
	it('E1: reads the section that declares the id, and the same one after its heading is reworded', () => {
		const dir = opted()
		const before = read('AGENTS.md#commits', dir)
		expect(before).toMatchObject({ section: 'Commit Discipline', id: 'commits' })
		const reworded = opted(scoped.replace('## Commit Discipline', '## How we commit'))
		const after = read('AGENTS.md#commits', reworded)
		expect(after).toMatchObject({ section: 'How we commit', id: 'commits' })
		expect(after.text).toContain('Commit each unit.')
	})

	it('E2: falls back to a heading when no address matches, and an address match wins over a heading', () => {
		const dir = opted()
		expect(read('AGENTS.md#Staging', dir)).toMatchObject({ section: 'Staging' })
		expect(read('AGENTS.md#Staging', dir)).not.toHaveProperty('id')
		const both = opted(scoped.replace('## Staging', '## skills\n\nOther skills.\n\n## Staging'))
		expect(read('AGENTS.md#skills', both)).toMatchObject({ id: 'skills', section: 'Skills' })
	})

	it('E3: an address under different parents fails, listing each full id path', () => {
		expect(readWording('AGENTS.md#refs', opted())).toEqual({
			code: 'section-ambiguous',
			problem:
				'the address refs matches more than one section of AGENTS.md: commits/refs, skills/refs; use a longer id path',
		})
		expect(read('AGENTS.md#skills/refs', opted())).toMatchObject({
			id: 'refs',
			text: expect.stringContaining('Skill refs.'),
		})
	})

	it('E12: the ambiguous-address problem names the address trimmed', () => {
		expect(readWording('AGENTS.md# refs ', opted())).toMatchObject({
			problem: expect.stringContaining('the address refs matches'),
		})
	})

	it('E4: a name that is itself a file is the whole file, even when its path holds #', () => {
		expect(read('a#b.md', opted())).toMatchObject({ text: 'whole\n' })
		expect(read('a#b.md', opted())).not.toHaveProperty('section')
	})

	it('E5: a file that does not opt in is looked up by heading text or anchor, ignoring case', () => {
		const dir = opted()
		expect(read('plain.md#OTHER', dir)).toMatchObject({ section: 'Other' })
		expect(readWording('plain.md#other', dir)).not.toHaveProperty('id')
	})

	it('E6: a wording read by id holds its subsections', () => {
		expect(read('AGENTS.md#commits', opted()).text).toContain('Commit refs.')
	})

	it('E7: nothing matching fails as section-missing, apart from section-ambiguous', () => {
		expect(readWording('AGENTS.md#nothing', opted())).toMatchObject({ code: 'section-missing' })
	})

	it('E8: a wording read by id is named by the id, and keeps it when its heading is reworded', () => {
		const name = (dir: string) => comparisonName(read('AGENTS.md#commits', dir))
		expect(name(opted())).toBe('commits')
		expect(name(opted(scoped.replace('## Commit Discipline', '## How we commit')))).toBe('commits')
	})

	it('E8: a wording read by id is named by its full id path, so equal ids under different parents differ', () => {
		const dir = opted()
		expect(comparisonName(read('AGENTS.md#commits/refs', dir))).toBe('commits/refs')
		expect(comparisonName(read('AGENTS.md#skills/refs', dir))).toBe('skills/refs')
		expect(comparisonName(read('AGENTS.md#commits/refs', dir))).not.toBe(
			comparisonName(read('AGENTS.md#skills/refs', dir)),
		)
	})

	it('E8: a namespaced section is named under a top folder @<plugin>, with no segment holding a colon', () => {
		const text =
			'<!-- instruction-lang: 1.0 -->\n# A\n\n## D\n<!-- id: plug:delegation -->\n\nOne.\n\n### Rules\n<!-- id: rules -->\n\nTwo.\n\n## D\n<!-- id: delegation -->\n\nOwn.\n'
		const dir = folder()
		writeFileSync(join(dir, 'AGENTS.md'), text)
		expect(comparisonName(read('AGENTS.md#plug:delegation', dir))).toBe('@plug/delegation')
		expect(comparisonName(read('AGENTS.md#plug:delegation/rules', dir))).toBe('@plug/delegation/rules')
		expect(comparisonName(read('AGENTS.md#delegation', dir))).toBe('delegation')
		expect(comparisonName(read('AGENTS.md#plug:delegation', dir))).not.toContain(':')
	})

	it('E8: the results folder of a namespaced section is results/@<plugin>/<bare path>/', () => {
		const text =
			'<!-- instruction-lang: 1.0 -->\n# A\n\n## D\n<!-- id: plug:delegation -->\n\nOne.\n\n### Rules\n<!-- id: rules -->\n\nTwo.\n'
		const dir = folder()
		writeFileSync(join(dir, 'AGENTS.md'), text)
		const name = comparisonName(read('AGENTS.md#plug:delegation/rules', dir))
		expect(compareResultsFolder(dir, name)).toBe(
			join(dir, '.agents', 'instruction-design', 'results', '@plug', 'delegation', 'rules'),
		)
	})

	it('E8: a plugin name with a dot, an underscore, or a leading digit is one folder @<plugin>, with no colon', () => {
		const dir = folder()
		for (const space of ['acme.tools', 'my_plugin', '2fa']) {
			writeFileSync(
				join(dir, 'AGENTS.md'),
				`<!-- instruction-lang: 1.0 -->\n# A\n\n## D\n<!-- id: ${space}:delegation -->\n\nOne.\n`,
			)
			const name = comparisonName(read(`AGENTS.md#${space}:delegation`, dir))
			expect(name).toBe(`@${space}/delegation`)
			expect(name.split('/')[0]).not.toContain(':')
		}
	})

	it('E3: an address that differs only by namespace is told to add the namespace', () => {
		const text = '<!-- instruction-lang: 1.0 -->\n# A\n\n## D\n<!-- id: a:d -->\n\n## D\n<!-- id: b:d -->\n'
		const dir = folder()
		writeFileSync(join(dir, 'AGENTS.md'), text)
		expect(readWording('AGENTS.md#d', dir)).toMatchObject({
			code: 'section-ambiguous',
			problem: expect.stringContaining('a:d, b:d; use a longer id path, or add the namespace'),
		})
	})

	it('E11: the same section read by id and by heading gives the same text and hash', () => {
		const dir = opted()
		const byId = read('AGENTS.md#commits', dir)
		const byHeading = read('AGENTS.md#Commit Discipline', dir)
		expect(byId.text).toBe(byHeading.text)
		expect(textHash(byId.text)).toBe(textHash(byHeading.text))
	})

	it('E9: a wording read by heading is named by its anchor, a whole file by its name', () => {
		expect(comparisonName(read('AGENTS.md#Staging', opted()))).toBe('staging')
		expect(comparisonName(read('plain.md', opted()))).toBe('plain')
	})
})
