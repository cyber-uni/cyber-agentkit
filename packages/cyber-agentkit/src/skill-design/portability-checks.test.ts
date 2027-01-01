import { describe, expect, it } from 'vitest'
import { checkPortability, machinePathsIn } from './portability-checks.js'
import { checkSkill } from './skill-check.js'
import { goodSkill } from './skill-design.fixtures.js'

// biome-ignore-start lint/suspicious/noTemplateCurlyInString: these are shell scripts as text
describe('machine-specific paths in scripts (#749)', () => {
	const paths = (text: string) => machinePathsIn(text).map(({ line, path }) => `${line} ${path}`)

	it('finds a home folder, a mounted drive, and a Windows drive', () => {
		expect(
			paths(
				[
					'exe="${CMD:-/mnt/c/Windows/System32/tool.exe}"',
					'cd /home/ann/work',
					"const at = '/Users/ann/Library'",
					'dir = "C:\\\\Users\\\\ann"',
					'$at = "D:\\Tools\\bin"',
					'cp a "/Volumes/Backup/a"',
				].join('\n'),
			),
		).toEqual([
			'1 /mnt/c',
			'2 /home/ann',
			'3 /Users/ann',
			'4 C:\\\\Users\\\\ann',
			'5 D:\\Tools\\bin',
			'6 /Volumes/Backup',
		])
	})

	it('leaves alone a comment, a path from a variable, a pattern, a URL, and a path that only looks like one', () => {
		expect(
			paths(
				[
					'# falls back to /mnt/c/Windows',
					'// /home/ann/work',
					'cd "$HOME/work" "/home/$USER/work" "/home/${USER}"',
					'const home = /^\\/home\\/[^/]+/',
					"fetch('https://example.com/home/docs/')",
					"import x from './mnt/c/x.js'",
					"const text = 'Note:\\nRead it'",
					"const key = 'a:\\n'",
					'ls "$ROOT/mnt/c"',
					'/home/linuxbrew/.linuxbrew/bin/brew shellenv',
					`${'x;'.repeat(600)}'/home/ann'`,
				].join('\n'),
			),
		).toEqual([])
	})

	it('warns for a file under scripts/ alone, and is no part of the report of a skill that has none', () => {
		const script = '#!/bin/sh\n/mnt/c/tools/run.exe\n'
		expect(checkPortability(goodSkill({ 'scripts/run.sh': script }))).toEqual([
			{
				id: 'POR-1',
				status: 'fail',
				file: 'scripts/run.sh',
				message: expect.stringContaining('scripts/run.sh:2 names /mnt/c'),
			},
		])
		for (const file of ['evals/setup/a.sh', 'scripts/run.test.sh', 'scripts/data.json'])
			expect(checkPortability(goodSkill({ [file]: script })), file).toBeUndefined()
		const check = (extra: Record<string, string>) => checkSkill(goodSkill(extra), [], () => ({ outcomes: [] }))
		expect(check({}).aspects.map(({ aspect }) => aspect)).not.toContain('portability')
		const report = check({ 'scripts/run.sh': script })
		expect(report.critical).toBe(check({}).critical)
		expect(report.aspects.find(({ aspect }) => aspect === 'portability')).toMatchObject({
			implementation: 'built in',
			checks: [{ id: 'POR-1', status: 'fail', severity: 'warning' }],
		})
	})
})
// biome-ignore-end lint/suspicious/noTemplateCurlyInString: these are shell scripts as text
