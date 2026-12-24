import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'
import { instructionProblems } from './check-instruction-files.mjs'

describe('check-instruction-files', () => {
	let root = ''
	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), 'check-instruction-files-'))
		execFileSync('git', ['init', '-q'], { cwd: root })
	})
	afterEach(() => rmSync(root, { recursive: true, force: true }))
	const write = (name, text) => {
		mkdirSync(dirname(join(root, name)), { recursive: true })
		writeFileSync(join(root, name), text)
	}
	const head = '<!-- ail 1.0 -->\n\n# T\n\n'
	const good = `${head}## A\n\nText.\n`

	it('passes files that opt in and hold no problem, files that do not opt in, and a repository with none', () => {
		assert.deepEqual(instructionProblems(root), [])
		write('AGENTS.md', good)
		assert.deepEqual(instructionProblems(root), [])
		write('README.md', '# Plain\n')
		assert.deepEqual(instructionProblems(root), [])
	})

	it('names the file and line of a broken reference, also one in a hidden folder', () => {
		write('AGENTS.md', good)
		write('.agents/spec/x.md', `${head}## A\n\n<!-- ail depends: ../../AGENTS.md#gone -->\n\nText.\n`)
		const problems = instructionProblems(root)
		assert.equal(problems.length, 1)
		assert.match(problems[0], /^\.agents\/spec\/x\.md:7: error unresolved-edge: /)
	})

	it('names the file and line of a misspelled key', () => {
		write('AGENTS.md', `${head}## A\n\n<!-- ail depnds: #a -->\n\nText.\n`)
		const problems = instructionProblems(root)
		assert.equal(problems.length, 1)
		assert.match(problems[0], /^AGENTS\.md:7: warning unknown-key: .*`depnds`/)
	})

	it('names the file and the first line that is not in canonical form', () => {
		write('AGENTS.md', `${head}## A\n\n<!--ail depends: #a-->\n\nText.\n`)
		const problems = instructionProblems(root)
		assert.equal(problems.length, 1)
		assert.match(problems[0], /^AGENTS\.md: line 7 is not in canonical form; run `/)
	})

	it('fails on a settled statement with no `from`, unless the script names it as unrecorded', () => {
		const spec = 'packages/cyber-agentkit/.agents/spec/instruction-model/mentions/README.md'
		write(spec, `${head}## A\n\n- **UC3.1** (approved) Kept.\n- **R1** (approved) Do it.\n`)
		const problems = instructionProblems(root)
		assert.equal(problems.length, 1)
		assert.match(problems[0], /mentions\/README\.md:8: warning unrecorded-source: /)
	})

	it('leaves out the sample files of evals, and files git ignores', () => {
		const broken = `${head}## A\n\n<!-- ail depends: #gone -->\n\nText.\n`
		write('skills/s/evals/files/one/AGENTS.md', broken)
		write('build/AGENTS.md', broken)
		write('.gitignore', 'build/\n')
		assert.deepEqual(instructionProblems(root), [])
	})
})
