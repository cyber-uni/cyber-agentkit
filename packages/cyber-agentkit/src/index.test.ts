import { afterEach, describe, expect, it, vi } from 'vitest'

import {
	detectHarness,
	type InstructionNoModel,
	type InstructionRepeatedDeclaration,
	renameInstructionIdAcross,
} from './index.js'

describe('detectHarness', () => {
	afterEach(() => {
		vi.unstubAllEnvs()
	})

	it('reads process.env when no environment is passed', () => {
		vi.stubEnv('GROK_AGENT', undefined)
		vi.stubEnv('GROK_HOOK_EVENT', undefined)
		vi.stubEnv('GROK_WORKSPACE_ROOT', undefined)
		vi.stubEnv('CURSOR_AGENT', '1')

		expect(detectHarness().evidence).toContainEqual(
			expect.objectContaining({ harness: 'cursor', signal: 'CURSOR_AGENT' }),
		)
	})
})

describe('the answer for a file whose front matter writes a declaration twice', () => {
	it('has a type a caller can name, one of the reasons a file has no model', () => {
		const text = '---\nmetadata:\n  ail: "1.0"\n  ail.imports.k: a.md\n  ail.imports.k: a.md\n---\n# T\n'
		const answer = renameInstructionIdAcross(text, 'a.md', 'a', 'b', [])
		if (answer.status !== 'repeated-declaration') throw new Error(answer.status)
		const repeated: InstructionRepeatedDeclaration = answer
		const why: InstructionNoModel = repeated
		expect(why).toMatchObject({ status: 'repeated-declaration', path: 'a.md', line: 5 })
	})
})
