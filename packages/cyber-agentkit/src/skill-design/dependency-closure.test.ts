import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import {
	closureOf,
	edgesIn,
	givenFront,
	outsideText,
	rootRangesOf,
	skillModels,
	stripComments,
} from './dependency-closure.js'
import { inputHashes, reachOf } from './input-hashes.js'
import { optedInSkill, runReference, voiceGuide, voiceSkill } from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import type { InputHashes } from './test-result.js'

describe('dependency closure of a skill that opts in (R227)', () => {
	const evalCriteria = ['C1', 'C2', 'C3']
	const read = (skill: { folder: string }): InputHashes =>
		inputHashes(readSkill(skill.folder) as SkillFiles, evalCriteria) as InputHashes
	const edit = (skill: { folder: string }, path: string, change: (text: string) => string) =>
		writeFileSync(join(skill.folder, path), change(readFileSync(join(skill.folder, path), 'utf8')))
	const changed = (before: InputHashes, after: InputHashes) =>
		Object.keys(after.scopes).filter((scope) => before.scopes[scope] !== after.scopes[scope])
	const names = (inputs: InputHashes, scope: string) => Object.keys(inputs.inputs?.[scope] ?? {})

	it('E1: reaches a section with its whole subtree, the subsection with an id included (R227)', () => {
		const skill = optedInSkill()
		const before = read(skill)
		edit(skill, 'SKILL.md', (text) => text.replace('Use plain words.', 'Use short words.'))
		const after = read(skill)
		expect(
			Object.keys(after.inputs?.['root'] ?? {}).filter(
				(name) => after.inputs?.['root']?.[name] !== before.inputs?.['root']?.[name],
			),
		).toEqual(['SKILL.md#style'])
	})

	it('leaves what a mention names out of the inputs', () => {
		const skill = optedInSkill()
		const before = read(skill)
		edit(skill, 'SKILL.md', (text) => `${text}\nSee [references/unread.md#gone] and [#style].\n`)
		writeFileSync(join(skill.folder, 'references/unread.md'), '<!-- ail 1.0 -->\n# Unread\n')
		const after = read(skill)
		for (const scope of Object.keys(after.scopes)) expect(names(after, scope)).toEqual(names(before, scope))
		expect(after.unresolvedEdges).toEqual(before.unresolvedEdges)
	})

	it('E2: counts a reached file that did not opt in as a whole file (R227)', () => {
		const skill = optedInSkill()
		const before = read(skill)
		expect(names(before, 'write')).toContain('references/notes.md')
		edit(skill, 'references/notes.md', (text) => `${text}More.\n`)
		expect(changed(before, read(skill))).toEqual(['write'])
	})

	it('E2: counts the file of an edge that does not resolve whole, and names the edge (R227)', () => {
		const skill = optedInSkill()
		const out = read(skill)
		expect(out.unresolvedEdges).toEqual([
			expect.stringContaining('`extra.md#nope` names a section its file does not declare'),
			expect.stringContaining('`missing.md` names a file that is not there'),
		])
		expect(names(out, 'write')).toEqual(
			expect.arrayContaining(['references/missing.md (unresolved edge)', 'references/extra.md']),
		)
		// The file whole stands for the section that is not there, so an edit to any of it stales the scope.
		expect(names(out, 'write')).not.toContain('references/extra.md#x')
		edit(skill, 'references/extra.md', (text) => text.replace('Text of x.', 'Text of ex.'))
		expect(changed(out, read(skill))).toEqual(['write'])
		writeFileSync(join(skill.folder, 'references', 'missing.md'), 'now it is there\n')
		expect(changed(out, read(skill))).toContain('write')
	})

	it('E3: ends on a cycle between sections (R227)', () => {
		const skill = optedInSkill({
			'references/write.md': '<!-- ail 1.0; depends: shared.md#a -->\n# Write\n',
		})
		const out = read(skill)
		expect(names(out, 'write').filter((name) => name.startsWith('references/shared.md#'))).toEqual([
			'references/shared.md#a',
			'references/shared.md#b',
		])
	})

	it('E4: follows the edges of an opted-in file it reads whole, which a link reached (R225)', () => {
		const out = read(optedInSkill())
		// `write.md` is reached by the router row's link; its edges reach `SKILL.md#voice` and `shared.md#a`.
		expect(names(out, 'write')).toEqual(expect.arrayContaining(['SKILL.md#voice', 'references/shared.md#a']))
		expect(names(out, 'root')).toContain('references/guide.md')
	})

	it('E5: gives the text outside the ranges a scope reads (R229)', () => {
		const range = (start: number, end: number) => ({ start, end, startLine: 1, endLine: 1 })
		expect(outsideText('0123456789', [range(2, 4), range(6, 8)])).toBe('01\n45\n89')
		expect(outsideText('0123456789', [range(2, 4)], 3)).toBe('456789')
	})

	it('E2: reports an edge that leaves the skill folder or is not a valid target, and adds no input for either (R227)', () => {
		const skill = optedInSkill({
			'references/write.md': '<!-- ail 1.0; depends: ../../x.md, #Bad!Id, notes.md#b#c -->\n# Write\n',
		})
		const out = read(skill)
		expect(out.unresolvedEdges).toEqual([
			expect.stringContaining('`#Bad!Id` is not a file'),
			expect.stringContaining('`../../x.md` names a file outside the skill folder'),
			expect.stringContaining('`notes.md#b#c` is not a file'),
		])
		expect(names(out, 'write').filter((name) => name.includes('x.md') || name.includes('Bad'))).toEqual([])
	})

	it('E2: leaves a built script out of the inputs without reporting it, and says a folder is a folder (R179, R227)', () => {
		const skill = optedInSkill({
			'scripts/run.mjs': 'console.log(1)\n',
			'references/write.md': '<!-- ail 1.0; depends: ../scripts/run.mjs, ../scripts -->\n# Write\n',
		})
		const out = read(skill)
		expect(names(out, 'write')).not.toContain('scripts/run.mjs')
		expect(out.unresolvedEdges).toEqual([expect.stringContaining('`../scripts` names a folder, not a file')])
		expect(names(out, 'write')).not.toContain('scripts (unresolved edge)')
	})
})

describe('reached references of a skill that opts in (R225, R232, R233)', () => {
	const evalCriteria = ['C1', 'C2', 'C3']
	const reference = { text: voiceGuide }
	const read = (skill: { folder: string }): InputHashes =>
		inputHashes(readSkill(skill.folder) as SkillFiles, evalCriteria, {
			...runReference('voice.guide', () => reference.text),
		}) as InputHashes
	const names = (inputs: InputHashes, scope: string) => Object.keys(inputs.inputs?.[scope] ?? {})
	const stale = (before: InputHashes, after: InputHashes) =>
		Object.keys(after.scopes).filter((scope) => before.scopes[scope] !== after.scopes[scope])
	const mine = (inputs: InputHashes) =>
		(inputs.unresolvedEdges ?? []).filter((line) => !line.startsWith('references/write.md'))
	const edit = (change: (text: string) => string) => {
		reference.text = change(reference.text)
	}
	const reset = () => {
		reference.text = voiceGuide
	}

	it('E7: a ref:<name>#<id> edge reaches the section of the reference; an edit inside stales, one outside does not (R232)', () => {
		reset()
		const skill = voiceSkill(', ref:voice.guide#tone')
		const before = read(skill)
		expect(names(before, 'root')).toContain('reference voice.guide#tone')
		expect(names(before, 'root').filter((name) => name === 'reference voice.guide')).toEqual([])
		edit((text) => text.replace('Other text.', 'Other words.'))
		expect(stale(before, read(skill))).toEqual([])
		// The reference's own root text is not read either: only the section the edge names.
		edit((text) => text.replace('Root text of the guide.', 'Root words.'))
		expect(stale(before, read(skill))).toEqual([])
		edit((text) => text.replace('Tone text.', 'Tone words.'))
		// the edge is in the front matter, shared by every instructions file's scope (R226)
		expect(stale(before, read(skill))).toEqual(['root', 'audit', 'write'])
	})

	it('E6: a linked file that opts in counts its unowned text, and a section only when an edge reaches it (R225)', () => {
		const skill = optedInSkill()
		const before = read(skill)
		expect(names(before, 'root')).toContain('references/guide.md')
		expect(names(before, 'root')).not.toContain('references/guide.md#two')
		writeFileSync(
			join(skill.folder, 'references', 'guide.md'),
			readFileSync(join(skill.folder, 'references', 'guide.md'), 'utf8').replace('Second.', 'Other.'),
		)
		expect(stale(before, read(skill))).toEqual([])
	})

	it('E6: a reference loaded by name that opts in counts its root text, and a section only when an edge reaches it (R225)', () => {
		reset()
		const skill = voiceSkill('', true)
		const before = read(skill)
		expect(names(before, 'root')).toContain('reference voice.guide')
		expect(names(before, 'root')).not.toContain('reference voice.guide#tone')
		edit((text) => text.replace('Tone text.', 'Tone words.'))
		expect(stale(before, read(skill))).toEqual([])
		edit((text) => text.replace('Root text of the guide.', 'Root words.'))
		expect(stale(before, read(skill))).toEqual(['root', 'audit', 'write'])
	})

	it('E6: a reference that does not opt in counts whole, as the content a run resolves (R225)', () => {
		reset()
		const skill = voiceSkill('', true)
		edit(() => '# Voice\n\n## Tone\n\nTone text.\n')
		const before = read(skill)
		edit((text) => text.replace('Tone text.', 'Tone words.'))
		expect(stale(before, read(skill))).toEqual(['root', 'audit', 'write'])
	})

	it('E6: a reference that does not opt in reads on into the files it links and the references it loads (R178, #673)', () => {
		reset()
		const skill = voiceSkill('', true)
		const folder = mkdtempSync(join(tmpdir(), 'closure-reach-'))
		try {
			const put = (path: string, text: string) => writeFileSync(join(folder, path), text)
			put('notes.md', 'Notes one. Load `voice.extra` with the `reference` skill.')
			put('extra.md', 'Extra one.')
			edit(() => '# Voice\n\nRead [the notes](notes.md).\n')
			const options = () => ({
				...runReference('voice.guide', () => reference.text),
				resolve: (name: string) =>
					name === 'voice.guide'
						? runReference('voice.guide', () => reference.text).resolve?.(name)
						: name === 'voice.extra'
							? 'Extra text one.'
							: undefined,
				folderOf: () => folder,
			})
			const hashed = () => inputHashes(readSkill(skill.folder) as SkillFiles, evalCriteria, options()) as InputHashes
			const before = hashed()
			expect(names(before, 'root')).toContain('reference voice.guide -> notes.md')
			expect(names(before, 'root')).toContain('reference voice.extra')
			put('notes.md', 'Notes two. Load `voice.extra` with the `reference` skill.')
			expect(stale(before, hashed())).toEqual(['root', 'audit', 'write'])
			put('notes.md', 'Notes one. Load `voice.extra` with the `reference` skill.')
			expect(stale(before, hashed())).toEqual([])
			// A reference loaded by name in the linked file is an input too: with no such name, the load is gone.
			put('notes.md', 'Notes one.')
			expect(names(hashed(), 'root')).not.toContain('reference voice.extra')
		} finally {
			rmSync(folder, { recursive: true, force: true })
		}
	})

	it('E8: reports a ref: edge whose name does not resolve and one whose id the reference does not declare (R227, R232)', () => {
		reset()
		const out = read(voiceSkill(', ref:nope, ref:voice.guide#gone'))
		expect(mine(out)).toEqual([
			expect.stringContaining('`ref:nope` names a reference that does not resolve'),
			expect.stringContaining('`ref:voice.guide#gone` names a section its reference does not declare'),
		])
		// The name still counts as an unresolved named reference does, and the reference whole for the id it lacks.
		expect(names(out, 'root')).toContain('reference nope')
		expect(names(out, 'root')).toContain('reference voice.guide')
	})

	it('E9: reads the description of a reached file or reference for no scope but the trigger scope (R233)', () => {
		reset()
		const skill = voiceSkill('', true)
		const front = (description: string) =>
			`---\nname: guide\ndescription: ${description}\nmetadata:\n  ail: "1.0"\n---\n\n# Guide\n\n## One\n<!-- ail depends: #one -->\n\nFirst.\n`
		writeFileSync(join(skill.folder, 'references', 'guide.md'), front('The first words.'))
		const before = read(skill)
		writeFileSync(join(skill.folder, 'references', 'guide.md'), front('The second words.'))
		edit((text) => text.replace('How the voice reads.', 'How the voice sounds.'))
		expect(stale(before, read(skill))).toEqual([])
		// A file that does not opt in counts whole, and still leaves its description out.
		writeFileSync(join(skill.folder, 'references', 'notes.md'), '---\ndescription: One.\n---\n# Notes\n')
		const plain = read(skill)
		writeFileSync(join(skill.folder, 'references', 'notes.md'), '---\ndescription: Two.\n---\n# Notes\n')
		expect(stale(plain, read(skill))).toEqual([])
		writeFileSync(join(skill.folder, 'references', 'notes.md'), '---\ndescription: Two.\n---\n# Notes changed\n')
		expect(stale(plain, read(skill))).toEqual(['write'])
		// Another front matter key still counts.
		edit((text) => text.replace('name: voice.guide', 'name: voice.guide2'))
		expect(stale(before, read(skill))).toEqual(['root', 'audit', 'write'])
	})

	it('E10: an edge from a reference to a file is reported, since a reference does not say where it lives (R232)', () => {
		reset()
		const skill = voiceSkill('', true)
		edit((text) =>
			text.replace('# Voice guide', '# Voice guide\n<!-- ail depends: sibling.md, #tone, ref:voice.guide#other -->'),
		)
		const out = read(skill)
		expect(mine(out)).toHaveLength(1)
		expect(mine(out)[0]).toContain('names a file, and a reference does not say where it lives')
		expect(names(out, 'root')).toEqual(
			expect.arrayContaining(['reference voice.guide#tone', 'reference voice.guide#other']),
		)
	})

	it('E11: counts the text of a reached reference that no scope reads as outside, and the description as neither (R229)', () => {
		reset()
		const skill = voiceSkill(', ref:voice.guide#tone', true)
		const before = read(skill)
		edit((text) => text.replace('Other text.', 'Other words.'))
		const after = read(skill)
		expect(stale(before, after)).toEqual([])
		expect(after.outside?.['root']).not.toBe(before.outside?.['root'])
		edit((text) => text.replace('How the voice reads.', 'How the voice sounds.'))
		expect(read(skill).outside).toEqual(after.outside)
	})

	it('E9: keeps the description of a reference that does not opt in, which may be YAML (R233)', () => {
		reset()
		const skill = voiceSkill('', true)
		// A data file answers whole, with its front matter in its content (reference K28).
		edit(() => '---\ndescription: keep this terse\nrules: a\n---\nmore: b\n')
		const whole = () =>
			inputHashes(readSkill(skill.folder) as SkillFiles, evalCriteria, {
				resolve: (name) => (name === 'voice.guide' ? reference.text : undefined),
			}) as InputHashes
		const before = whole()
		edit((text) => text.replace('keep this terse', 'say more'))
		expect(stale(before, whole())).toEqual(['root', 'audit', 'write'])
	})

	it('E12: does not report a ref: edge when no resolver ran, and reports it when one did (R232)', () => {
		reset()
		const skill = voiceSkill(', ref:voice.guide#tone, ref:nope')
		const none = inputHashes(readSkill(skill.folder) as SkillFiles, evalCriteria) as InputHashes
		expect(none.unresolvedEdges?.some((line) => line.includes('ref:'))).toBe(false)
		expect(names(none, 'root').filter((name) => name.startsWith('reference '))).toEqual([])
		expect(mine(read(skill))).toHaveLength(1)
	})
})

describe('a named reference reads its opt-in from its composed front matter (R235, R236)', () => {
	const evalCriteria = ['C1', 'C2', 'C3']
	const comment = '<!-- ail 1.0 -->\n# Voice\n\nRoot text.\n\n## Tone\n<!-- ail depends: #tone -->\n\nTone text.\n'
	const hashed = (skill: { folder: string }, content: string, metadata: Record<string, unknown>) =>
		inputHashes(readSkill(skill.folder) as SkillFiles, evalCriteria, {
			resolve: (name) => (name === 'voice.guide' ? content : undefined),
			metadataOf: (name) => (name === 'voice.guide' ? metadata : undefined),
		}) as InputHashes
	const inputsOf = (inputs: InputHashes) => Object.keys(inputs.inputs?.['root'] ?? {})
	const stale = (before: InputHashes, after: InputHashes) =>
		Object.keys(after.scopes).filter((scope) => before.scopes[scope] !== after.scopes[scope])

	it('E18: opts in through `metadata.ail` of the composed front matter, which the resolved text does not hold', () => {
		const skill = voiceSkill('', true)
		const body = comment.replace('<!-- ail 1.0 -->\n', '')
		const models = skillModels(skill, (name) => (name === 'voice.guide' ? body : undefined), {
			metadataOf: () => ({ metadata: { ail: '1.0' } }),
		})
		expect(models.model('ref:voice.guide')?.optIn).toBe('frontmatter')
		const before = hashed(skill, body, { metadata: { ail: '1.0' } })
		expect(inputsOf(before)).toContain('reference voice.guide')
		expect(inputsOf(before)).toContain('reference voice.guide front matter')
	})

	it('E18: the comment form does not opt in a reference that has front matter, so it counts whole with no front matter input', () => {
		const skill = voiceSkill('', true)
		const models = skillModels(skill, () => comment, { metadataOf: () => ({ description: 'How it reads.' }) })
		expect(models.model('ref:voice.guide')).toBeUndefined()
		const before = hashed(skill, comment, { description: 'How it reads.' })
		expect(inputsOf(before).filter((name) => name.endsWith('guide front matter'))).toEqual([])
		expect(
			stale(before, hashed(skill, comment.replace('Tone text.', 'Tone words.'), { description: 'How it reads.' })),
		).toEqual(['root', 'audit', 'write'])
	})

	it('E18: a reference with no front matter opts in with the comment form, as before', () => {
		const skill = voiceSkill('', true)
		const models = skillModels(skill, () => comment, { metadataOf: () => ({}) })
		expect(models.model('ref:voice.guide')?.optIn).toBe('comment')
		expect(inputsOf(hashed(skill, comment, {})).filter((name) => name.endsWith('guide front matter'))).toEqual([])
	})

	it('E18: a reference whose composed front matter holds only record keys opts in with the comment form (R237)', () => {
		const skill = voiceSkill('', true)
		for (const front of [{ notice: 'x' }, { sources: ['a'], request: 'r' }, { aliases: ['a'] }, { declined: true }]) {
			const models = skillModels(skill, () => comment, { metadataOf: () => front })
			expect(models.model('ref:voice.guide')?.optIn).toBe('comment')
			expect(inputsOf(hashed(skill, comment, front)).filter((name) => name.endsWith('guide front matter'))).toEqual([])
		}
	})

	it('E18: a lower comment-form layer under an upper layer with a description is not opted in, unless composed metadata sets it (instruction-model R34)', () => {
		const skill = voiceSkill('', true)
		const upper = { description: 'How it reads.', notice: 'x' }
		expect(skillModels(skill, () => comment, { metadataOf: () => upper }).model('ref:voice.guide')).toBeUndefined()
		const declared = { ...upper, metadata: { ail: '1.0' } }
		expect(skillModels(skill, () => comment, { metadataOf: () => declared }).model('ref:voice.guide')?.optIn).toBe(
			'frontmatter',
		)
	})

	it('E18: the file read by itself and the run read each front matter case alike (instruction-model R33, K11)', () => {
		const body = comment.replace('<!-- ail 1.0 -->\n', '')
		const cases: {
			name: string
			own: string
			composed: Record<string, unknown>
			opted: 'comment' | 'frontmatter' | undefined
		}[] = [
			{ name: 'none', own: '', composed: {}, opted: 'comment' },
			{ name: 'empty block', own: '\u0000', composed: {}, opted: 'comment' },
			{
				name: 'record keys only',
				own: 'notice: x\nmerge: replace',
				composed: { notice: 'x', merge: 'replace' },
				opted: 'comment',
			},
			{ name: 'description', own: 'description: d', composed: { description: 'd' }, opted: undefined },
			{
				name: 'metadata.ail',
				own: 'metadata:\n  ail: "1.0"',
				composed: { metadata: { ail: '1.0' } },
				opted: 'frontmatter',
			},
		]
		for (const item of cases) {
			const text = `${item.own === '' ? '' : item.own === '\u0000' ? '---\n---\n' : `---\n${item.own}\n---\n`}${item.name === 'metadata.ail' ? '' : '<!-- ail 1.0 -->\n'}${body}`
			const file = parseInstructionFile(text, 'ref:voice.guide')
			const run = parseInstructionFile(
				item.name === 'metadata.ail' ? body : `<!-- ail 1.0 -->\n${body}`,
				'ref:voice.guide',
				givenFront(item.composed),
			)
			expect(file?.optIn, item.name).toBe(item.opted)
			expect(run?.optIn, item.name).toBe(item.opted)
			expect(
				run?.sections.map((section) => section.id),
				item.name,
			).toEqual(file?.sections.map((section) => section.id))
		}
	})

	it('E19: the composed front matter but the description is an input of an opted-in reference, whatever its key order', () => {
		const skill = voiceSkill('', true)
		const body = comment.replace('<!-- ail 1.0 -->\n', '')
		const front = { description: 'One.', metadata: { ail: '1.0', owner: 'a' } }
		const before = hashed(skill, body, front)
		expect(stale(before, hashed(skill, body, { ...front, description: 'Two.' }))).toEqual([])
		expect(stale(before, hashed(skill, body, { metadata: { owner: 'a', ail: '1.0' }, description: 'One.' }))).toEqual(
			[],
		)
		expect(stale(before, hashed(skill, body, { ...front, metadata: { ...front.metadata, owner: 'b' } }))).toEqual([
			'root',
			'audit',
			'write',
		])
	})

	it('E19: an edge to one section of an opted-in reference adds the front matter too', () => {
		const skill = voiceSkill(', ref:voice.guide#tone')
		const body = comment.replace('<!-- ail 1.0 -->\n', '')
		const out = hashed(skill, body, { metadata: { ail: '1.0' } })
		expect(inputsOf(out)).toEqual(
			expect.arrayContaining(['reference voice.guide#tone', 'reference voice.guide front matter']),
		)
	})
})

describe('stripComments', () => {
	it('removes each HTML comment, across lines', () => {
		expect(stripComments('a<!-- x -->b<!--\ny\n-->c')).toBe('abc')
	})

	it('keeps an unclosed comment and what follows it', () => {
		expect(stripComments('a<!-- x -->b<!-- open')).toBe('ab<!-- open')
	})

	it('does not end a comment on the `-->` that shares its opening dashes', () => {
		expect(stripComments('a<!-->b-->c')).toBe('ac')
	})
})

describe('scoped section ids in the closure (R227, R232, R234)', () => {
	const evalCriteria = ['C1', 'C2', 'C3']
	const scoped = `<!-- ail 1.0 -->
# Scoped

## Commit
<!-- ail depends: #commit -->

### References
<!-- ail depends: #commit/references -->

Commit refs.

## Skills
<!-- ail depends: #skills -->

### References
<!-- ail depends: #skills/references -->

Skill refs.
`
	const read = (skill: { folder: string }, resolve?: (name: string) => string | undefined): InputHashes =>
		inputHashes(readSkill(skill.folder) as SkillFiles, evalCriteria, resolve ? { resolve } : {}) as InputHashes
	const names = (inputs: InputHashes, scope: string) => Object.keys(inputs.inputs?.[scope] ?? {})
	const withEdges = (depends: string) =>
		optedInSkill({
			'references/scoped.md': scoped,
			'references/write.md': `<!-- ail 1.0; depends: ${depends} -->\n# Write\n`,
		})

	it('E13: a section is named by its full id path, and the other of the same id is not reached (R234)', () => {
		const skill = withEdges('scoped.md#skills/references')
		const out = read(skill)
		expect(names(out, 'write')).toContain('references/scoped.md#skills/references')
		expect(names(out, 'write').filter((name) => name.startsWith('references/scoped.md'))).toEqual([
			'references/scoped.md#skills/references',
		])
		expect(out.unresolvedEdges ?? []).toEqual([])
		const before = out
		writeFileSync(join(skill.folder, 'references/scoped.md'), scoped.replace('Commit refs.', 'Commit words.'))
		const after = read(skill)
		expect(Object.keys(after.scopes).filter((scope) => before.scopes[scope] !== after.scopes[scope])).toEqual([])
		writeFileSync(join(skill.folder, 'references/scoped.md'), scoped.replace('Skill refs.', 'Skill words.'))
		expect(read(skill).scopes['write']).not.toBe(before.scopes['write'])
	})

	it('E15: a trailing part names the section by its full id path too, and an ambiguous address is an edge that did not resolve (R227)', () => {
		const out = read(withEdges('scoped.md#commit/references'))
		expect(names(out, 'write')).toContain('references/scoped.md#commit/references')
		const bare = read(withEdges('scoped.md#references'))
		expect(bare.unresolvedEdges).toEqual([
			expect.stringContaining(
				'`scoped.md#references` names more than one section of its file: `scoped/commit/references`, `scoped/skills/references`',
			),
		])
		// the file whole stands for it
		expect(names(bare, 'write')).toContain('references/scoped.md')
		expect(names(bare, 'write').some((name) => name.startsWith('references/scoped.md#'))).toBe(false)
	})

	it('E14: ref:<name>#<address> names a section of a reference by its id path, and an ambiguous one is reported (R232)', () => {
		const resolve = (name: string) => (name === 'scoped.guide' ? scoped : undefined)
		const named = read(withEdges('ref:scoped.guide#skills/references'), resolve)
		expect(names(named, 'write')).toContain('reference scoped.guide#skills/references')
		const bare = read(withEdges('ref:scoped.guide#references'), resolve)
		expect(bare.unresolvedEdges).toEqual([
			expect.stringContaining(
				'names more than one section of its reference: `scoped/commit/references`, `scoped/skills/references`',
			),
		])
		expect(names(bare, 'write')).toContain('reference scoped.guide')
	})

	it('E16: a skill whose ids are unique keeps its input names and its walk (R25)', () => {
		const out = read(optedInSkill())
		expect(names(out, 'root')).toContain('SKILL.md#style')
		expect(names(out, 'write')).toEqual(expect.arrayContaining(['SKILL.md#voice', 'references/shared.md#a']))
	})

	it('E16: a nested section under a parent with an id gains the path in its input name (R234)', () => {
		const out = read(optedInSkill({ 'references/write.md': '<!-- ail 1.0; depends: ../SKILL.md#T1 -->\n# Write\n' }))
		expect(names(out, 'write')).toContain('SKILL.md#style/T1')
		expect(names(out, 'write')).not.toContain('SKILL.md#T1')
	})
})

describe('the text each reached item covers (instruction-explain R28)', () => {
	it('E17: gives each slice, whole file, and missing file the text of its file it covers', () => {
		const skill = readSkill(optedInSkill().folder) as SkillFiles
		const models = skillModels(skill)
		const model = models.model('SKILL.md') as NonNullable<ReturnType<typeof models.model>>
		const text = models.text('SKILL.md') as string
		const ranges = rootRangesOf(model, text)
		const reach = (texts: { text: string; from: string }[]) => reachOf(skill, texts, new Set(), true)
		const root = closureOf(
			models,
			[{ text: ranges.map((range) => text.slice(range.start, range.end)).join('\n'), from: '.' }],
			edgesIn(model, ranges),
			reach,
		)
		const covers = (closure: typeof root, name: string) =>
			[...closure.wholes, ...closure.slices, ...closure.linked, ...closure.missing].find((item) => item.name === name)
				?.covers
		expect(covers(root, 'SKILL.md#style')).toEqual([
			{ file: 'SKILL.md', spans: [{ start: text.indexOf('## Style'), end: text.indexOf('## Voice') }] },
		])
		const guide = models.text('references/guide.md') as string
		const guideSpans = covers(root, 'references/guide.md')?.[0]?.spans ?? []
		expect(guideSpans.length).toBeGreaterThan(0)
		expect(guideSpans.every((span) => span.end <= guide.indexOf('## One'))).toBe(true)
		const write = closureOf(models, [{ text: '[write](references/write.md)', from: '.' }], [], reach, {
			whole: ['references/write.md'],
		})
		const shared = models.text('references/shared.md') as string
		expect(covers(write, 'references/write.md')).toEqual([{ file: 'references/write.md' }])
		expect(covers(write, 'references/notes.md')).toEqual([{ file: 'references/notes.md' }])
		expect(covers(write, 'references/shared.md#a')).toEqual([
			{ file: 'references/shared.md', spans: [{ start: shared.indexOf('## A'), end: shared.indexOf('## B') }] },
		])
		expect(covers(write, 'references/missing.md (unresolved edge)')).toEqual([])
	})
})

describe("an entry's edges add no input to a scope that reads its section (skill-design/test R239)", () => {
	const evalCriteria = ['C1', 'C2', 'C3']
	const files = (annotation: string) => ({
		'references/other.md': '<!-- ail 1.0 -->\n# Other\n\n## Part\n<!-- ail depends: #part -->\n\nPart text.\n',
		'references/write.md': `<!-- ail 1.0; depends: other.md#part -->\n# Write\n\nIntro.${annotation}\n\n## Own\n<!-- ail depends: #own -->\n\nOwn text.${annotation}\n`,
	})
	const read = (annotation: string) =>
		inputHashes(readSkill(optedInSkill(files(annotation)).folder) as SkillFiles, evalCriteria, {}) as InputHashes

	it('E20: an entry that depends on a file or a section reaches nothing, and the inputs are those of the sections', () => {
		const plain = read('')
		const entries = read('\n<!-- ail id: UC1.1; depends: references/other.md, other.md#part, #own -->')
		for (const scope of Object.keys(plain.inputs ?? {})) {
			expect(Object.keys(entries.inputs?.[scope] ?? {}).sort()).toEqual(Object.keys(plain.inputs?.[scope] ?? {}).sort())
		}
		expect(entries.unresolvedEdges ?? []).toEqual(plain.unresolvedEdges ?? [])
		// an entry edge that names nothing is no unresolved edge of the run either
		const lost = read('\n<!-- ail depends: gone.md, #nope -->')
		expect(lost.unresolvedEdges ?? []).toEqual(plain.unresolvedEdges ?? [])
	})

	it('E21: an edge to an entry hashes that entry alone, with what is nested in it and what its own edges reach', () => {
		const hashes = (own: string, nested: string, other: string) => {
			const skill = optedInSkill({
				'references/other.md': `<!-- ail 1.0 -->\n# Other\n\n## Route\n<!-- ail depends: #route -->\n\n- **R3** ${own}\n  - ${nested}\n  <!-- ail depends: #far -->\n- **R4** ${other}\n\n## Far\n<!-- ail depends: #far -->\n\nFar text.\n`,
				'references/write.md': '<!-- ail 1.0; depends: other.md#route/R3 -->\n# Write\n\nIntro.\n',
			})
			const found = inputHashes(readSkill(skill.folder) as SkillFiles, evalCriteria, {}) as InputHashes
			expect(found.unresolvedEdges ?? []).toEqual([])
			return Object.values(found.inputs ?? {}).find((list) => 'references/write.md' in list)
		}
		const first = hashes('one', 'nested', 'four')
		const names = Object.keys(first ?? {}).filter((name) => name.startsWith('references/other.md'))
		expect(names.sort()).toEqual(['references/other.md#far', 'references/other.md#route/R3'])
		expect(hashes('one', 'nested', 'reworded')).toEqual(first)
		expect(hashes('reworded', 'nested', 'four')).not.toEqual(first)
		expect(hashes('one', 'reworded', 'four')).not.toEqual(first)
	})
})
