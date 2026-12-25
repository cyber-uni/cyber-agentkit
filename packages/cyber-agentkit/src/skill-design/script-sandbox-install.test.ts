import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { installSandboxRuntime, scriptSandboxManifest } from './script-sandbox-install.js'

describe('the script sandbox skill test installs (#835)', () => {
	it("is the version the repository's tests use", () => {
		const own = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
		expect(scriptSandboxManifest.dependencies['@anthropic-ai/sandbox-runtime']).toBe(
			own.devDependencies['@anthropic-ai/sandbox-runtime'],
		)
	})

	it('is installed with zod forced to 4.6.6 or later', async () => {
		const folder = mkdtempSync(join(tmpdir(), 'srt-install-'))
		try {
			let forced = ''
			await installSandboxRuntime(folder, async (_command, args, cwd) => {
				expect(args.slice(0, 3)).toEqual(['install', '--prefix', folder])
				forced = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8')).overrides?.zod
				return { ok: true }
			})
			const [major = 0, minor = 0, patch = 0] = /^\^?(\d+)\.(\d+)\.(\d+)$/.exec(forced)?.slice(1).map(Number) ?? []
			expect(major * 1e6 + minor * 1e3 + patch).toBeGreaterThanOrEqual(4_006_006)
		} finally {
			rmSync(folder, { recursive: true, force: true })
		}
	})
})
