import { mkdirSync, mkdtempSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { skillOwner } from './skill-owner.js'

describe('skillOwner (#559)', () => {
	const base = mkdtempSync(join(tmpdir(), 'skill-owner-'))
	const root = join(base, 'repo')
	const inside = join(root, '.agents/skills/notes')
	const installed = join(root, 'node_modules/some-plugin/skills/notes')
	const elsewhere = join(base, 'cache/plugin/skills/notes')
	for (const folder of [inside, installed, elsewhere]) mkdirSync(folder, { recursive: true })

	it('takes a skill inside the repository as its own', () => {
		expect(skillOwner(root, inside)).toBe('own')
	})

	it("takes a skill outside the repository, or installed under node_modules, as someone else's", () => {
		expect(skillOwner(root, elsewhere)).toBe('theirs')
		expect(skillOwner(root, installed)).toBe('theirs')
	})

	it("follows a link, so a skill linked in from elsewhere is not taken as the repository's", () => {
		const link = join(root, 'skills/linked')
		mkdirSync(join(root, 'skills'), { recursive: true })
		symlinkSync(elsewhere, link)
		expect(skillOwner(root, link)).toBe('theirs')
	})
})
