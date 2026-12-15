import { rmSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { baselineSections, folderSource, gitSource, readDeclaredSections } from './declared-sections.js'
import { committedPlugin, git, manifest, put, tempRoot } from './section-fixture.js'

const roots: string[] = []
const track = (root: string) => {
	roots.push(root)
	return root
}
afterEach(() => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

describe('declared sections', () => {
	const fixture = () => {
		const root = track(tempRoot())
		put(root, 'plugin.json', manifest('plug', 'any/where'))
		put(root, 'any/where/a.md', 'A\n')
		put(root, 'any/where/a.history.md', 'H\n')
		put(root, 'any/where/b/c.md', 'C\n')
		put(root, 'any/where/orphan.history.md', 'x')
		put(root, 'elsewhere/z.md', 'Z\n')
		const read = readDeclaredSections(folderSource(root))
		if ('code' in read) throw new Error(read.problem)
		return read
	}

	it('E1: reads the folder the manifest declares, whatever it is named', () => {
		const read = fixture()
		expect(read.folder).toBe('any/where')
		expect([...read.sections.keys()]).toEqual(['a', 'b/c'])
	})
	it('E2: the namespace is the manifest name', () => {
		expect(fixture().plugin).toBe('plug')
	})
	it('E3: a section has its history beside it, nested ids in nested folders, or an empty history', () => {
		const read = fixture()
		expect(read.sections.get('a')).toEqual({ text: 'A\n', history: 'H\n' })
		expect(read.sections.get('b/c')).toEqual({ text: 'C\n', history: '' })
	})
	it('E4: a history file with no section beside it is not a section', () => {
		expect(fixture().sections.has('orphan')).toBe(false)
	})

	it('E5: tells each manifest problem apart', () => {
		const root = track(tempRoot())
		expect(readDeclaredSections(folderSource(root))).toMatchObject({ code: 'manifest-missing' })
		put(root, 'plugin.json', manifest('plug'))
		expect(readDeclaredSections(folderSource(root))).toMatchObject({ code: 'sections-undeclared' })
		put(root, 'plugin.json', manifest('plug', 'nope'))
		expect(readDeclaredSections(folderSource(root))).toMatchObject({ code: 'sections-folder-missing' })
		put(root, 'plugin.json', manifest('plug', '../out'))
		expect(readDeclaredSections(folderSource(root))).toMatchObject({ code: 'sections-outside-root' })
		put(root, 'plugin.json', manifest('plug', '/abs'))
		expect(readDeclaredSections(folderSource(root))).toMatchObject({ code: 'sections-outside-root' })
	})

	it('E6: reads at a git ref what the ref holds, including a moved folder', () => {
		const root = track(committedPlugin({ 'refs/a.md': 'old\n', 'refs/a.history.md': 'h\n' }))
		put(root, 'plugin.json', manifest('plug', 'moved'))
		put(root, 'moved/a.md', 'new\n')
		const source = gitSource(root, 'base')
		if ('code' in source) throw new Error(source.problem)
		const read = readDeclaredSections(source)
		if ('code' in read) throw new Error(read.problem)
		expect(read.folder).toBe('refs')
		expect(read.sections.get('a')).toEqual({ text: 'old\n', history: 'h\n' })
		git(root, 'checkout', '-q', '--orphan', 'bare')
		git(root, 'rm', '-rqf', '--cached', '.')
		git(root, 'commit', '-q', '--allow-empty', '-m', 'empty')
		const empty = gitSource(root, 'bare')
		if ('code' in empty) throw new Error(empty.problem)
		expect(readDeclaredSections(empty)).toMatchObject({ code: 'manifest-missing' })
	})

	it('E6: baselineSections holds no sections for a missing manifest, no declaration, or a missing folder', () => {
		const root = track(tempRoot())
		const source = folderSource(root)
		expect(baselineSections(source, 'p')).toEqual({ plugin: 'p', folder: '', sections: new Map() })
		put(root, 'plugin.json', manifest('plug'))
		expect(baselineSections(source, 'p')).toMatchObject({ folder: '', sections: new Map() })
		put(root, 'plugin.json', manifest('plug', 'nope'))
		expect(baselineSections(source, 'p')).toMatchObject({ sections: new Map() })
		put(root, 'plugin.json', manifest('plug', '/abs'))
		expect(baselineSections(source, 'p')).toMatchObject({ code: 'sections-outside-root' })
	})

	it('E7: a manifest that does not parse is baseline-unreadable', () => {
		const root = track(tempRoot())
		put(root, 'plugin.json', '{ no')
		expect(baselineSections(folderSource(root), 'p')).toMatchObject({ code: 'baseline-unreadable' })
	})

	it('E7: a ref git cannot resolve is baseline-unreadable', () => {
		const root = track(committedPlugin({ 'refs/a.md': 'x' }))
		expect(gitSource(root, 'no-such-ref')).toMatchObject({ code: 'baseline-unreadable' })
		expect(gitSource(root, '--help')).toMatchObject({ code: 'baseline-unreadable' })
		expect(gitSource(track(tempRoot()), 'base')).toMatchObject({ code: 'baseline-unreadable' })
	})
})
