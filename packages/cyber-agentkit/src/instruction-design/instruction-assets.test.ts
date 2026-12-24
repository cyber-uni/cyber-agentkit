import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { instructionAssets } from '../index.js'

const folders: string[] = []
afterEach(() => {
	for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true })
})

it('looks for the assets of the folder given, not of the working folder', async () => {
	const root = mkdtempSync(join(tmpdir(), 'instruction-assets-'))
	folders.push(root)
	mkdirSync(join(root, '.git'))
	mkdirSync(join(root, '.agents', 'assets'), { recursive: true })
	writeFileSync(join(root, '.agents', 'assets', 'only-here.md'), 'x\n')

	const file = join(root, 'AGENTS.md')
	expect((await instructionAssets(undefined, root))(file)('only-here.md')).toBe(true)
	expect((await instructionAssets())(file)('only-here.md')).toBe(false)
})
