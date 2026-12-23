import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { type InputOptions, inputHashes } from './input-hashes.js'
import {
	optedInSkill,
	optedInSkillFiles,
	runReference,
	scopedSkill,
	voiceGuide,
	voiceSkill,
} from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import type { InputHashes } from './test-result.js'

const criteria = ['C1', 'C2', 'C3']
const read = (skill: { folder: string }, options: InputOptions = {}): InputHashes =>
	inputHashes(readSkill(skill.folder) as SkillFiles, criteria, options) as InputHashes
const edit = (skill: { folder: string }, path: string, from: string, to: string) => {
	const file = join(skill.folder, path)
	const text = readFileSync(file, 'utf8')
	expect(text).toContain(from)
	writeFileSync(file, text.replace(from, to))
}
const version = '  ail: "1.0"\n'

describe('a dependency written with a short key adds what it stands for (skill-design/test R255)', () => {
	const writeMd = optedInSkillFiles['references/write.md'] as string
	const depends = '../SKILL.md#voice, notes.md, shared.md#a, missing.md, extra.md#nope'
	const withDepends = (keys: string, items: string) =>
		optedInSkill({ 'references/write.md': writeMd.replace(`depends: ${depends}`, `${keys}depends: ${items}`) })
	const inputsOf = (skill: SkillFiles, scope = 'write') => read(skill).inputs?.[scope] ?? {}
	// The file that writes the edges holds the text of them, so its own input differs.
	const reached = ({ 'references/write.md': _own, ...inputs }: Record<string, string>) => inputs

	it('E22: adds the same inputs as the target written out, a section, a file, and a missing one included (R255)', () => {
		const keys = 'imports.own: ../SKILL.md; imports.shared: shared.md; imports.gone: missing.md; imports.x: extra.md; '
		const short = withDepends(keys, 'own#voice, notes.md, shared#a, gone, x#nope')
		const named = Object.keys(inputsOf(short)).filter((name) => name.includes('target of the short key'))
		expect(named).toHaveLength(4)
		expect(
			Object.fromEntries(Object.entries(reached(inputsOf(short))).filter(([name]) => !named.includes(name))),
		).toEqual(reached(inputsOf(withDepends('', depends))))
		expect(reached(inputsOf(short))).toHaveProperty('references/shared.md#a')
	})

	it('E22: follows a short key to a named reference and its section (R255)', () => {
		const hashed = (declares: string, items: string) => {
			const skill = voiceSkill(items)
			edit(skill, 'SKILL.md', version, `${version}${declares}`)
			const inputs = read(
				skill,
				runReference('voice.guide', () => voiceGuide),
			).inputs?.['root']
			return Object.fromEntries(Object.entries(inputs ?? {}).filter(([name]) => name.startsWith('reference ')))
		}
		expect(hashed('  ail.imports.voice: ref:voice.guide\n', ', voice#tone')).toEqual(
			hashed('', ', ref:voice.guide#tone'),
		)
	})

	it('E23: names a target that adds no input when written out, so another target makes the scope stale (R255)', () => {
		const pairs = [
			['https://example.com/a', 'https://example.com/b'],
			['asset:one', 'asset:two'],
			['../../outside/a.md', '../../outside/b.md'],
		] as const
		for (const [one, two] of pairs) {
			const first = withDepends(`imports.web: ${one}; `, 'web')
			const second = withDepends(`imports.web: ${two}; `, 'web')
			expect(Object.keys(inputsOf(first)).join('\n')).toContain(one)
			expect(read(first).scopes['write']).not.toBe(read(second).scopes['write'])
			// The declaration alone names nothing.
			expect(read(withDepends(`imports.web: ${one}; `, 'notes.md')).scopes['write']).toBe(
				read(withDepends(`imports.web: ${two}; `, 'notes.md')).scopes['write'],
			)
		}
	})

	it('E24: goes stale when a key is pointed at another target the scope reads already, and no other scope does (R255)', () => {
		const x = '<!-- ail 1.0 -->\n# X\n\n## S\n<!-- ail id: s -->\n\nX.\n'
		const files = (q: string, use: string) => ({
			'references/x.md': x,
			'references/y.md': x.replace('# X', '# Y'),
			'references/write.md': `<!-- ail 1.0; imports.q: ${q}; depends: ${use} -->\n# Write\n\nRead [x](x.md#s) and [y](y.md#s).\n`,
		})
		for (const use of ['q', 'q#s']) {
			const all = (q: string) => read(optedInSkill(files(q, `x.md, y.md, x.md#s, y.md#s, ${use}`))).scopes
			const { write: before, root: _before, ...rest } = all('x.md')
			const { write: after, root: _after, ...others } = all('y.md')
			expect(after, use).not.toBe(before)
			expect(others).toEqual(rest)
		}
	})

	it("E24: goes stale when two keys change places, or two files point a key of one name at each other's target (R255)", () => {
		const pair = (p: string, q: string) =>
			read(withDepends(`imports.p: ${p}; imports.q: ${q}; `, 'p, q')).scopes['write']
		expect(pair('notes.md', 'shared.md')).not.toBe(pair('shared.md', 'notes.md'))
		const files = (one: string, two: string) =>
			read(
				optedInSkill({
					'references/write.md': '<!-- ail 1.0; depends: one.md, two.md -->\n# Write\n',
					'references/one.md': `<!-- ail 1.0; imports.k: ${one}; depends: k -->\n# One\n`,
					'references/two.md': `<!-- ail 1.0; imports.k: ${two}; depends: k -->\n# Two\n`,
				}),
			).scopes['write']
		expect(files('notes.md', 'shared.md')).not.toBe(files('shared.md', 'notes.md'))
	})

	it('E26: names the target of a key, whatever it is, and says why the use reaches nothing (R255)', () => {
		const withScript = (keys: string, items: string) => {
			const skill = withDepends(keys, items)
			mkdirSync(join(skill.folder, 'scripts'), { recursive: true })
			writeFileSync(join(skill.folder, 'scripts/a.mjs'), 'one')
			return skill
		}
		for (const [target, use, names, why] of [
			['a.md#x', 'k', 'a.md#x', 'declaration cannot be used'],
			['https://a.example#b, https://c.example#d', 'k#x', 'https://a.example#b, https://c.example#d', 'cannot be used'],
			['a.md, b.md', 'k#c', 'a.md, b.md', 'declaration cannot be used'],
			['https://example.com/a#b', 'k#c', 'https://example.com/a#b', undefined],
			['https://example.com/a#b', 'k#1', 'https://example.com/a#b', 'an address that a key for a URL does not take'],
			['../assets', 'k', '../assets', undefined],
			['..', 'k', '..', 'names a folder, not a file'],
			['../scripts/a.mjs', 'k', '../scripts/a.mjs', undefined],
			['ref:voice.guide', 'k#tone', 'ref:voice.guide#tone', undefined],
		] as const) {
			const skill = withScript(`imports.k: ${target}; `, use)
			const found = read(skill)
			const notes = (found.unresolvedEdges ?? []).filter((line) => line.includes(`\`${use}\``))
			const names_ = Object.keys(found.inputs?.['write'] ?? {})
			expect(names_, target).toContain(`${names} (target of the short key in \`${use}\`, references/write.md)`)
			if (why !== undefined) expect(notes.join(), target).toContain(why)
			else if (target !== '../assets') expect(notes, target).toEqual([])
			// A script is its tests' to cover, and a reference no resolver answers for is not looked up: neither is an input.
			expect(
				names_.filter((name) => /a\.mjs|voice\.guide/.test(name) && !name.includes('target of')),
				target,
			).toEqual([])
		}
	})

	it('E24: goes stale when the URL a key names changes and when the address on its use does (R255)', () => {
		const hash = (url: string, use: string) => read(withDepends(`imports.web: ${url}; `, use)).scopes['write']
		const before = hash('https://example.com/a#b', 'web#c')
		expect(hash('https://example.com/a#b', 'web#c')).toBe(before)
		expect(hash('https://example.com/a#d', 'web#c')).not.toBe(before)
		expect(hash('https://example.com/a#b', 'web#d')).not.toBe(before)
	})

	it('E23: goes stale when a declaration that cannot be used names another target (R255)', () => {
		const front = (value: string, use = 'k') =>
			`---\nmetadata:\n  ail: "1.0"\n  ail.imports.k: ${value}\n  ail.depends: ${use}\n---\n# Write\n\nText.\n`
		const hash = (value: string, use?: string) =>
			read(optedInSkill({ 'references/write.md': front(value, use) })).scopes['write']
		for (const [one, two] of [
			['a.md, b.md', 'c.md, d.md'],
			['[a.md, b.md]', '[c.md]'],
			['ref:x@1', 'ref:x@2'],
		] as const) {
			expect(hash(one), one).not.toBe(hash(two))
			expect(hash(one, 'notes.md'), one).toBe(hash(two, 'notes.md'))
		}
	})

	it('E26: names the file a reference loaded by name points a key at, which it cannot say where to find (R255)', () => {
		const guide = (target: string) =>
			voiceGuide.replace('metadata:\n', `metadata:\n  ail.imports.k: ${target}\n  ail.depends: k\n`)
		const hashed = (target: string) =>
			read(
				voiceSkill(', ref:voice.guide'),
				runReference('voice.guide', () => guide(target)),
			)
		const found = hashed('a.md')
		expect(found.unresolvedEdges?.join()).toContain('a reference does not say where it lives')
		expect(found.scopes['root']).not.toBe(hashed('b.md').scopes['root'])
	})

	it('E25: notes that a file cannot be read when its front matter writes a declaration twice (instruction-model/imports R5)', () => {
		const twice = '---\nmetadata:\n  ail: "1.0"\n  ail.imports.k: a.md\n  ail.imports.k: a.md\n---\n\n# B\n'
		const skill = optedInSkill({
			'references/write.md': '<!-- ail 1.0; depends: b.md#x -->\n# Write\n',
			'references/b.md': twice,
		})
		const note = read(skill).unresolvedEdges?.find((line) => line.includes('b.md#x'))
		expect(note).toContain('twice')
		expect(note).not.toContain('opt in')
	})

	it('E23: adds none for a skill that does not opt in (R178, R255)', () => {
		const skill = (target: string) =>
			scopedSkill({
				'references/write.md': `<!-- ail 1.0; imports.web: ${target}; depends: web -->\n# Write\n\nText.\n`,
			})
		expect(read(skill('https://example.com/a')).scopes).toEqual(read(skill('https://example.com/b')).scopes)
	})
})
