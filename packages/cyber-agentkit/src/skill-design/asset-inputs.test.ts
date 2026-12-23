import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { type InputOptions, inputHashes, runReferenceOptions } from './input-hashes.js'
import { optedInSkill, tempFolder } from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import type { InputHashes } from './test-result.js'

const criteria = ['C1', 'C2', 'C3']
/** The unresolved edges that are an asset's: the fixture has others of its own. */
const unresolvedAssets = (hashes: InputHashes) =>
	(hashes.unresolvedEdges ?? []).filter((line) => line.includes('asset'))
const read = (folder: string, options: InputOptions): InputHashes =>
	inputHashes(readSkill(folder) as SkillFiles, criteria, options) as InputHashes
const write = (folder: string, path: string, content: string | Uint8Array) => {
	mkdirSync(join(folder, path, '..'), { recursive: true })
	writeFileSync(join(folder, path), content)
}

/** A skill whose `write` scope depends on `target`, with the layers of a run: a managed folder, and the skill's own. */
function setup(target: string, declarations = '') {
	const skill = optedInSkill()
	const file = join(skill.folder, 'references/write.md')
	const text = readFileSync(file, 'utf8')
	const opened = '<!-- ail 1.0; depends: '
	expect(text).toContain(opened)
	writeFileSync(file, text.replace(opened, `<!-- ail 1.0; ${declarations}depends: ${target}, `))
	const managed = tempFolder('ak-managed-')
	const layers = {
		layers: [{ tier: 'managed' as const, dir: join(managed, 'references') }],
		harnesses: [],
	}
	const options = () => runReferenceOptions(layers as never, skill.folder)
	return { folder: skill.folder, managed, run: () => read(skill.folder, options()) }
}

describe('an asset a `depends` names is an input of the cases that depend on it', () => {
	it('E27: stales the scope when the answering file changes, by the name or by a short key', () => {
		for (const [target, declarations] of [
			['asset:template.md', ''],
			['t', 'imports.t: asset:template.md; '],
		] as const) {
			const { folder, run } = setup(target, declarations)
			write(folder, 'assets/template.md', 'one\n')
			const before = run()
			expect(unresolvedAssets(before)).toEqual([])
			expect(before.inputs?.['write']).toHaveProperty('asset template.md')
			write(folder, 'assets/template.md', 'two\n')
			const after = run()
			expect(after.scopes['write']).not.toBe(before.scopes['write'])
		}
	})

	it('E27: hashes the file of the highest tier that holds the exact name', () => {
		const { folder, managed, run } = setup('asset:template.md')
		write(folder, 'assets/template.md', 'skill\n')
		write(folder, 'assets/template.json', '{}\n')
		const before = run()
		write(managed, 'assets/template.json', '{"a":1}\n')
		write(folder, 'assets/template.json', '{"b":1}\n')
		expect(run().scopes).toEqual(before.scopes)
		write(managed, 'assets/template.md', 'managed\n')
		const overridden = run()
		expect(overridden.scopes['write']).not.toBe(before.scopes['write'])
		write(folder, 'assets/template.md', 'skill, edited\n')
		expect(run().scopes).toEqual(overridden.scopes)
	})

	it('E27: counts a binary asset by its bytes', () => {
		const { folder, run } = setup('asset:logo.png')
		write(folder, 'assets/logo.png', new Uint8Array([0, 0xff, 1]))
		const before = run()
		// Bytes that read as the same text when decoded as UTF-8.
		write(folder, 'assets/logo.png', new Uint8Array([0, 0xfe, 1]))
		expect(run().scopes['write']).not.toBe(before.scopes['write'])
	})

	it('E27: reports an asset that is not there, and takes it up when it is', () => {
		const { folder, run } = setup('asset:template.md')
		const before = run()
		expect(unresolvedAssets(before)).toEqual([expect.stringContaining('asset that does not resolve')])
		write(folder, 'assets/template.md', 'one\n')
		const after = run()
		expect(unresolvedAssets(after)).toEqual([])
		expect(after.scopes['write']).not.toBe(before.scopes['write'])
	})

	it('E27: adds nothing for a key no `depends` uses', () => {
		const skill = optedInSkill()
		const before = read(skill.folder, runReferenceOptions({ layers: [], harnesses: [] } as never, skill.folder))
		write(skill.folder, 'assets/template.md', 'one\n')
		const file = join(skill.folder, 'references/write.md')
		writeFileSync(
			file,
			readFileSync(file, 'utf8').replace(
				'<!-- ail 1.0; depends',
				'<!-- ail 1.0; imports.t: asset:template.md; imports.g: asset:gone.md; depends',
			),
		)
		const after = read(skill.folder, runReferenceOptions({ layers: [], harnesses: [] } as never, skill.folder))
		expect(after.scopes).toEqual(before.scopes)
	})
})
