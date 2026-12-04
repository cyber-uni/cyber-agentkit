import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { rolldown } from 'rolldown'
import { beforeAll, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '..')

// `pnpm test` builds `dist` first, but a bare `vitest run` does not, so build it when it is missing.
beforeAll(() => {
	if (!existsSync(join(root, 'dist', 'index.js'))) {
		execFileSync(resolve(root, 'node_modules/.bin/tsdown'), { cwd: root, stdio: 'ignore' })
	}
}, 60_000)

/** The minified size of a consumer bundle that imports `names` from the package, as a bundler resolves it. */
async function consumerBundleSize(names: string[]): Promise<number> {
	const dir = mkdtempSync(join(tmpdir(), 'agentkit-bundle-'))
	try {
		mkdirSync(join(dir, 'node_modules'))
		symlinkSync(root, join(dir, 'node_modules', 'cyber-agentkit'), 'dir')
		const input = join(dir, 'entry.mjs')
		writeFileSync(input, `import { ${names.join(', ')} } from 'cyber-agentkit'\nconsole.log(${names.join(', ')})\n`)
		const bundle = await rolldown({ input, platform: 'node', external: [/^node:/], logLevel: 'silent' })
		const { output } = await bundle.generate({ format: 'esm', minify: true })
		await bundle.close()
		return output.reduce((size, chunk) => size + (chunk.type === 'chunk' ? chunk.code.length : 0), 0)
	} finally {
		rmSync(dir, { recursive: true, force: true })
	}
}

// The inlined `yaml` sits in its own chunk, which the package's `sideEffects` lets a bundler drop when nothing
// imported uses it (#462). Detection alone bundled to 120 KB when `yaml` shared a chunk with everything else.
it('bundles detection without the inlined yaml', async () => {
	const size = await consumerBundleSize(['detectHarness', 'harnessIds', 'skillsDirectories'])
	expect(size).toBeLessThan(20_000)
}, 60_000)
