import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { lookupInstructionFile } from './lookup-instruction-file.js'

let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'lookup-instruction-'))
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

it('E1: gives the model of a file an edge names, and nothing for a folder or a path that cannot be read', () => {
	const file = join(root, 'a.md')
	writeFileSync(file, '<!-- ail 1.0 -->\n# T\n## A\n<!-- ail id: a -->\n')
	expect(lookupInstructionFile(file)?.model?.path).toBe(file)
	expect(lookupInstructionFile(file)?.model?.sections.map((one) => one.id)).toContain('a')
	mkdirSync(join(root, 'dir'))
	expect(lookupInstructionFile(join(root, 'dir'))).toBeUndefined()
	expect(lookupInstructionFile(join(root, 'missing.md'))).toBeUndefined()
	const beneath = join(file, 'child.md')
	expect(lookupInstructionFile(beneath)).toBeUndefined()
})
