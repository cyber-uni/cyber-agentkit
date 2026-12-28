import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { referencePlace } from './reference-place.js'

let root = ''
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'reference-place-'))
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

it('tells each tier from the folder a file sits in', () => {
	mkdirSync(join(root, 'acme/.claude-plugin'), { recursive: true })
	writeFileSync(join(root, 'acme/.claude-plugin/plugin.json'), '{ "name": "acme" }')
	const place = (path: string) => referencePlace(join(root, path), join(root, 'home'))
	expect(place('acme/references/guide.md')).toEqual({ name: 'guide', tier: 'plugin', plugin: 'acme' })
	expect(place('acme/skills/x/references/guide.default.md')).toEqual({ name: 'guide', tier: 'default' })
	expect(place('repo/.agents/references/guide.md')).toEqual({ name: 'guide', tier: 'repo' })
	expect(place('home/.agents/references/guide.md')).toEqual({ name: 'guide', tier: 'user' })
	expect(place('repo/.git/cyber-agentkit/references/guide.md')).toEqual({ name: 'guide', tier: 'local' })
	expect(referencePlace('/etc/claude-code/references/guide.md')).toEqual(
		process.platform === 'linux' ? { name: 'guide', tier: 'managed' } : undefined,
	)
	expect(place('acme/skills/x/references/guide.md')).toBeUndefined()
	expect(place('repo/AGENTS.md')).toBeUndefined()
})
