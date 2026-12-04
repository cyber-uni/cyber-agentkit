// Unit tests for notes.mjs, one or more per rule step 2 applies. Run with `node --test`.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

function notes(prs) {
	const file = join(mkdtempSync(join(tmpdir(), 'notes-')), 'prs.json')
	writeFileSync(file, JSON.stringify(prs))
	const run = spawnSync(process.execPath, [new URL('notes.mjs', import.meta.url).pathname, file], { encoding: 'utf8' })
	assert.equal(run.status, 0, run.stderr)
	return run.stdout
}

test('opens with the release notes heading', () => {
	assert.match(notes([]), /^## Release notes\n/)
})

test('leaves out merge commits', () => {
	const out = notes([
		{ number: 1, title: 'Merge pull request #1 from a/b', labels: [] },
		{ number: 2, title: "Merge branch 'main'", labels: [] },
	])
	assert.doesNotMatch(out, /#1\)|#2\)/)
})

test('leaves out pull requests labeled internal', () => {
	assert.doesNotMatch(notes([{ number: 3, title: 'Bump tooling', labels: ['internal'] }]), /#3/)
})

test('puts a feature under Features and the rest under Fixes', () => {
	const out = notes([
		{ number: 4, title: 'Add dark mode', labels: ['feature'] },
		{ number: 5, title: 'Fix the crash', labels: ['bug'] },
	])
	assert.match(out, /### Features\n\n- Add dark mode \(#4\)\n/)
	assert.match(out, /### Fixes\n\n- Fix the crash \(#5\)\n/)
})

test('leaves out a heading with no lines under it', () => {
	const out = notes([{ number: 6, title: 'Fix the crash', labels: [] }])
	assert.doesNotMatch(out, /### Features/)
})
