import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')
const body = (text: string) => text.replace(/^---\n[\s\S]*?\n---\n/, '')

const shipped = read('references/skill.build.md')
const bundled = read('skills/skill/references/skill.build.default.md')

describe('the skill.build reference (#534)', () => {
	it('bundles the skill default as the plugin copy, so a skill without the command still reads it', () => {
		expect(body(bundled)).toBe(body(shipped))
	})

	it('names no toolchain or command, so the agent works it out from the repository', () => {
		for (const text of [shipped, bundled]) {
			expect(text).not.toMatch(/pnpm|npm |yarn|cargo|make |gradle|mvn|tsc\b|pip |poetry/)
			expect(text).toContain('Work out the toolchain from the repository')
		}
	})

	it('has the agent run the build, not print it, and keeps the repository free of foreign toolchains', () => {
		expect(shipped).toContain('Do not only print it')
		expect(shipped).toContain('a JavaScript-only project adds no TypeScript')
	})

	it('shows the command before its first run', () => {
		expect(shipped).toContain('Show the exact command before its first run')
	})

	it('lets a project add steps in its own copy', () => {
		expect(shipped).toContain('in its own copy of this\nreference')
	})
})

describe('the skill skill loads skill.build (#534)', () => {
	const load = 'load `skill.build` with the `reference` skill of `cyber-agentkit`'
	const flat = (path: string) => read(path).replace(/\s+/g, ' ')

	it('declares it among the references it loads', () => {
		expect(read('skills/skill/SKILL.md')).toMatch(/references: [^\n]*\bskill\.build\b/)
	})

	it.each([
		['create', 'at the end of its build step'],
		['update', 'after a change to code the skill ships'],
		['test', 'before the first run'],
		['check', 'before a check runs code the skill ships'],
	])('%s builds %s', (command) => {
		expect(flat(`skills/skill/references/${command}.md`)).toContain(load.replace(/\s+/g, ' '))
	})
})
