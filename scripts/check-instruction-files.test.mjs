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
	const head = '<!-- ail 0.1 -->\n\n# T\n\n'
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

	const spec = 'specs/a.md'
	const unsourced = `${head}## A\n\n- **R1** (approved) Kept.\n- **E1** (derived) Read.\n`

	it('passes a statement with no `from` that the exemption list names', () => {
		write(spec, unsourced)
		const exemptions = { [spec]: { 'unrecorded-source': ['R1'], 'missing-source': ['E1'] } }
		assert.deepEqual(instructionProblems(root, exemptions), [])
	})

	it('still fails on a statement with no `from` that the list does not name', () => {
		write(spec, `${unsourced}- **R2** (approved) New.\n`)
		const exemptions = { [spec]: { 'unrecorded-source': ['R1'], 'missing-source': ['E1'] } }
		const problems = instructionProblems(root, exemptions)
		assert.equal(problems.length, 1)
		assert.match(problems[0], /^specs\/a\.md:\d+: warning unrecorded-source: `R2`/)
	})

	it('fails on a listed entry that no longer needs it', () => {
		write(spec, `${head}## A\n\n- **R1** (assumed) Kept.\n`)
		const problems = instructionProblems(root, {
			[spec]: { 'unrecorded-source': ['R1'] },
			'specs/gone.md': { 'missing-source': ['E1'] },
		})
		assert.equal(problems.length, 2)
		assert.match(problems[0], /specs\/a\.md: `R1` no longer has unrecorded-source; remove it from the list$/)
		assert.match(problems[1], /specs\/gone\.md: `E1` no longer has missing-source; remove it from the list$/)
	})

	it('names a section with no `from` by its bold label', () => {
		write(spec, `${head}## **UC1** — Do a thing\n\n<!-- ail -->\n\n(derived)\n\nText.\n`)
		assert.deepEqual(instructionProblems(root, { [spec]: { 'missing-source': ['UC1'] } }), [])
	})

	it('takes no other code from the list', () => {
		write(spec, `${head}## A\n\n<!-- ail depends: #gone -->\n\nText.\n`)
		const problems = instructionProblems(root, { [spec]: { 'unresolved-edge': ['A'] } })
		assert.match(problems[0], /error unresolved-edge: /)
	})
	it('leaves out the sample files of evals, and files git ignores', () => {
		const broken = `${head}## A\n\n<!-- ail depends: #gone -->\n\nText.\n`
		write('skills/s/evals/files/one/AGENTS.md', broken)
		write('build/AGENTS.md', broken)
		write('.gitignore', 'build/\n')
		assert.deepEqual(instructionProblems(root), [])
	})
})
