import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { beforeAll, expect, it } from 'vitest'

// `pnpm test` builds `dist` first, but a bare `vitest run` does not, so build it when it is missing.
beforeAll(() => {
	const root = resolve(import.meta.dirname, '..')
	if (!existsSync(join(root, 'dist', 'index.d.ts'))) {
		execFileSync(resolve(root, 'node_modules/.bin/tsdown'), { cwd: root, stdio: 'ignore' })
	}
}, 60_000)

function typeCheck(declarations: string) {
	const dir = mkdtempSync(join(tmpdir(), 'agent-harness-types-'))
	try {
		writeFileSync(
			join(dir, 'tsconfig.json'),
			JSON.stringify({
				compilerOptions: {
					types: [],
					strict: true,
					noEmit: true,
					target: 'ES2022',
					module: 'NodeNext',
					moduleResolution: 'NodeNext',
				},
				files: [resolve(import.meta.dirname, '../dist', declarations)],
			}),
		)
		const tsc = resolve(import.meta.dirname, '../node_modules/.bin/tsc')
		execFileSync(tsc, ['-p', join(dir, 'tsconfig.json')], { encoding: 'utf8' })
	} finally {
		rmSync(dir, { recursive: true, force: true })
	}
}

it('exports the root, ./commands, ./content-hash, ./exec, ./instruction-language, and ./worktrees, and keeps command-output internal', () => {
	const manifest = JSON.parse(readFileSync(resolve(import.meta.dirname, '../package.json'), 'utf8'))
	expect(Object.keys(manifest.exports)).toEqual([
		'.',
		'./commands',
		'./content-hash',
		'./exec',
		'./instruction-language',
		'./worktrees',
		'./package.json',
	])
})

// TypeScript 6 defaults `types` to `[]`, so a consumer without `@types/node` in its types must
// still be able to load the published declarations.
it.each([
	'index.d.ts',
	'commands.d.ts',
	'content-hash.d.ts',
	'exec.d.ts',
	'instruction-language.d.ts',
	'worktrees.d.ts',
])('the published %s type-checks without @types/node', (declarations) => {
	expect(() => typeCheck(declarations)).not.toThrow()
})

// A skill bundles this entry into the script it ships, so it takes in nothing but Node's own.
it('the content-hash bundle imports only Node modules', () => {
	const js = readFileSync(resolve(import.meta.dirname, '../dist/content-hash.js'), 'utf8')
	const imports = [...js.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((match) => match[1])
	expect(imports.sort()).toEqual(['node:crypto', 'node:fs', 'node:path'])
	expect(js).not.toMatch(/^export \* /m)
})

it('the instruction-language bundle does not include the rest of the package', () => {
	const js = readFileSync(resolve(import.meta.dirname, '../dist/instruction-language.js'), 'utf8')
	expect(js).toContain('parseInstructionFile')
	expect(js).toContain('isIdentifier')
	expect(js).toContain('parseInstructionTree')
	expect(js).toContain('traceInstructionId')
	expect(js).toContain('traceInstructionIdAcross')
	expect(js).toContain('renameInstructionId')
	expect(js).toContain('renameInstructionIdAcross')
	expect(js).toContain('proposeInstructionInit')
	expect(js).toContain('deleteInstructionId')
	expect(js).toContain('deleteInstructionIdAcross')
	expect(js).toContain('mergeInstructionSection')
	expect(js).toContain('mergeInstructionSectionAcross')
	expect(js).toContain('moveInstructionSection')
	expect(js).toContain('moveInstructionSectionAcross')
	expect(js).toContain('splitInstructionSection')
	expect(js).toContain('splitInstructionSectionAcross')
	expect(js).not.toMatch(/detectHarness/)
	expect(js).not.toMatch(/function acquire\b/)
	expect(js).not.toMatch(/clibuilder/)
})
