import { rmSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import {
	baselineSections,
	bodyRuleBroken,
	type DeclaredSections,
	folderSource,
	gitSource,
	readDeclaredSections,
	SourceReadError,
	sectionBody,
} from './declared-sections.js'
import { committedPlugin, git, manifest, put, rawSectionFile, sectionFile, tempRoot } from './section-fixture.js'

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
		put(root, 'any/where/a.md', sectionFile('A\n'))
		put(root, 'any/where/a.history.md', 'H\n')
		put(root, 'any/where/b/c.md', sectionFile('C\n'))
		put(root, 'any/where/orphan.history.md', 'x')
		put(root, 'any/where/README.md', '# Not a section\n')
		put(root, 'any/where/lost.md', '## Lost\n')
		put(root, 'any/where/lost.history.md', 'h')
		put(root, 'elsewhere/z.md', sectionFile('Z\n'))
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
		expect(read.sections.get('a')).toEqual({ text: '# S\nA\n', history: 'H\n', meta: {} })
		expect(read.sections.get('b/c')).toEqual({ text: '# S\nC\n', history: '', meta: {} })
	})
	it('E4: a history file with no section beside it is not a section', () => {
		expect(fixture().sections.has('orphan')).toBe(false)
	})

	it('E9: only a file marked by front matter is a section; its body is the text', () => {
		const read = fixture()
		expect(read.sections.has('README')).toBe(false)
		expect(read.sections.has('lost')).toBe(false)
		expect(read.lostMarkers).toEqual(['lost'])
	})
	it('E9: the marker must be `instruction-section: 1` in front matter, and metadata comes along', () => {
		expect(sectionBody('---\ninstruction-section: 1\ntitle: T\n---\n## A\ntext\n')).toBe('## A\ntext\n')
		expect(sectionBody('---\ninstruction-section: 2\n---\nx')).toBeUndefined()
		expect(sectionBody('---\ntitle: T\n---\nx')).toBeUndefined()
		expect(sectionBody('## A\n---\ninstruction-section: 1\n---\n')).toBeUndefined()
		expect(sectionBody('---\n: : [\n---\nx')).toBeUndefined()
	})

	it('E10: a section body must open with a heading line and hold no id comment', () => {
		expect(bodyRuleBroken('\n\n## A\ntext\n### Sub\nmore\n')).toBeUndefined()
		expect(bodyRuleBroken('# A\n```md\n<!-- ail id: x -->\n```\n<!-- note -->\n')).toBeUndefined()
		expect(bodyRuleBroken('text\n# A\n')).toBe('no-heading')
		expect(bodyRuleBroken('#A\n')).toBe('no-heading')
		expect(bodyRuleBroken('')).toBe('no-heading')
		expect(bodyRuleBroken('# A\n<!-- ail id: x -->\ntext\n')).toBe('id-comment')
	})
	it('E10, R34: an id annotation on a paragraph or list item in the body is an entry id, and is allowed', () => {
		expect(bodyRuleBroken('# A\ntext\n<!-- ail id: x; depends: y -->\n')).toBeUndefined()
		expect(bodyRuleBroken('# A\n\ntext\n<!-- ail id: UC7.1 -->\n')).toBeUndefined()
		expect(bodyRuleBroken('# A\n\n- item\n  <!-- ail id: it -->\n')).toBeUndefined()
		// the section's own comment is still refused, with an entry id beside it
		expect(bodyRuleBroken('# A\n<!-- ail id: x -->\n\ntext\n<!-- ail id: UC7.1 -->\n')).toBe('id-comment')
		// another tool's comment between the heading and the section's own does not hide it
		expect(bodyRuleBroken('# A\n<!-- toc: false -->\n<!-- ail id: x -->\n')).toBe('id-comment')
	})
	it('E10: lists each malformed section, still read as a section', () => {
		const root = tempRoot()
		put(root, 'plugin.json', manifest('plug', 'refs'))
		put(root, 'refs/ok.md', rawSectionFile('# Ok\n'))
		put(root, 'refs/bare.md', rawSectionFile('text\n'))
		put(root, 'refs/ided.md', rawSectionFile('# T\n<!-- ail id: t -->\n'))
		const read = readDeclaredSections(folderSource(root)) as DeclaredSections
		expect(read.malformed).toEqual([
			{ id: 'bare', rule: 'no-heading' },
			{ id: 'ided', rule: 'id-comment' },
		])
		expect([...read.sections.keys()]).toEqual(['bare', 'ided', 'ok'])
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
		const root = track(committedPlugin({ 'refs/a.md': sectionFile('old\n'), 'refs/a.history.md': 'h\n' }))
		put(root, 'plugin.json', manifest('plug', 'moved'))
		put(root, 'moved/a.md', sectionFile('new\n'))
		const source = gitSource(root, 'base')
		if ('code' in source) throw new Error(source.problem)
		const read = readDeclaredSections(source)
		if ('code' in read) throw new Error(read.problem)
		expect(read.folder).toBe('refs')
		expect(read.sections.get('a')).toEqual({ text: '# S\nold\n', history: 'h\n', meta: {} })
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
		expect(baselineSections(source, 'p')).toEqual({
			plugin: 'p',
			folder: '',
			sections: new Map(),
			lostMarkers: [],
			malformed: [],
			invalidIds: [],
			invalidDestinations: [],
		})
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

	it('E7: a git read that fails after the ref resolves is baseline-unreadable, not no sections', () => {
		const root = track(committedPlugin({ 'refs/a.md': sectionFile('x') }))
		const source = gitSource(root, 'base')
		if ('code' in source) throw new Error(source.problem)
		const broken = {
			...source,
			list: () => {
				throw new SourceReadError('boom')
			},
		}
		expect(baselineSections(broken, 'p')).toMatchObject({
			code: 'baseline-unreadable',
			problem: expect.stringMatching(/boom/),
		})
		const unreadable = {
			...source,
			read: () => {
				throw new SourceReadError('corrupt')
			},
		}
		expect(baselineSections(unreadable, 'p')).toMatchObject({ code: 'baseline-unreadable' })
		// a path the ref lacks is absent, not an error
		expect(source.read('nothing/here.md')).toBeUndefined()
		expect(source.list('nothing')).toBeUndefined()
	})

	it('E7: a ref git cannot resolve is baseline-unreadable', () => {
		const root = track(committedPlugin({ 'refs/a.md': sectionFile('x') }))
		expect(gitSource(root, 'no-such-ref')).toMatchObject({ code: 'baseline-unreadable' })
		expect(gitSource(root, '--help')).toMatchObject({ code: 'baseline-unreadable' })
		expect(gitSource(track(tempRoot()), 'base')).toMatchObject({ code: 'baseline-unreadable' })
	})

	it("E10: a later heading at the first heading's level or higher is sibling-heading; deeper ones are allowed (R34)", () => {
		expect(bodyRuleBroken('## A\n\nx\n\n## B\n\ny')).toBe('sibling-heading')
		expect(bodyRuleBroken('## A\n## B\ny')).toBe('sibling-heading')
		expect(bodyRuleBroken('## A\n\nx\n\n# Top')).toBe('sibling-heading')
		expect(bodyRuleBroken('## A\n\nx\n\n### Sub\n\ny')).toBeUndefined()
		expect(bodyRuleBroken('## A\n\n```md\n## B\n```\n')).toBeUndefined()
	})
	it("E10: only the tagged id comment is an id comment; an untagged one is another tool's (R34)", () => {
		expect(bodyRuleBroken('# A\n\n<!-- id: x -->\n')).toBeUndefined()
		expect(bodyRuleBroken('# A\n\n<!-- ail id: x -->\n')).toBe('id-comment')
		expect(bodyRuleBroken('# A\n\n<!-- ail sdd.state: x -->\n')).toBeUndefined()
	})
	it('E10: an id comment inside an inline code span is no id comment (R34)', () => {
		expect(bodyRuleBroken('# A\n\nWrite `<!-- ail id: x -->` in the file.\n')).toBeUndefined()
		expect(bodyRuleBroken('# A\n\nWrite ``<!-- ail id: x -->`` in the file.\n')).toBeUndefined()
		expect(bodyRuleBroken('# A\n\n<!-- ail id: x -->\n`code`\n')).toBe('id-comment')
	})

	it('E11: CRLF and a leading BOM read as the same text, from a folder and from a git ref (R26)', () => {
		const lf = sectionFile('## A\nold\n')
		const crlf = `\uFEFF${lf.replaceAll('\n', '\r\n')}`
		const root = track(
			committedPlugin({ 'refs/a.md': crlf, 'refs/a.history.md': '## Superseded 2026-01-01 \u2014 w\r\n' }),
		)
		const fromFolder = readDeclaredSections(folderSource(root)) as DeclaredSections
		expect(fromFolder.sections.get('a')?.text).toBe('## A\nold\n')
		expect(fromFolder.sections.get('a')?.history).not.toMatch(/\r/)
		const source = gitSource(root, 'base')
		if ('code' in source) throw new Error(source.problem)
		expect(readDeclaredSections(source)).toEqual(fromFolder)
	})

	it('E12: a marked file whose id path retire would refuse is invalidIds, not a section (R39)', () => {
		const root = track(tempRoot())
		put(root, 'plugin.json', manifest('plug', 'refs'))
		put(root, 'refs/my notes.md', sectionFile('x'))
		put(root, 'refs/a:b.md', sectionFile('x'))
		put(root, 'refs/ok/sub.md', sectionFile('x'))
		put(root, 'refs/unmarked file.md', '# plain\n')
		const read = readDeclaredSections(folderSource(root)) as DeclaredSections
		expect(read.invalidIds).toEqual(['a:b', 'my notes'])
		expect([...read.sections.keys()]).toEqual(['ok/sub'])
	})

	it('E13: a git ref is read at its merge base with HEAD, or at the ref when they share none (R38)', () => {
		const root = track(committedPlugin({ 'refs/a.md': sectionFile('0\n') }))
		git(root, 'checkout', '-q', '-b', 'branch')
		put(root, 'refs/a.md', sectionFile('branch\n'))
		git(root, 'commit', '-qam', 'branch')
		git(root, 'checkout', '-q', 'main')
		put(root, 'refs/a.md', sectionFile('main\n'))
		git(root, 'commit', '-qam', 'main moved')
		git(root, 'checkout', '-q', 'branch')
		const source = gitSource(root, 'main')
		if ('code' in source) throw new Error(source.problem)
		expect(source.read('refs/a.md')).toBe(sectionFile('0\n'))
		git(root, 'checkout', '-q', '--orphan', 'unrelated')
		git(root, 'commit', '-q', '--allow-empty', '-m', 'unrelated')
		const none = gitSource(root, 'main')
		if ('code' in none) throw new Error(none.problem)
		expect(none.read('refs/a.md')).toBe(sectionFile('main\n'))
	})

	it('E7: an unknown ref hints that a shallow checkout needs the base fetched', () => {
		const root = track(committedPlugin({ 'refs/a.md': sectionFile('x') }))
		expect(gitSource(root, 'origin/main')).toMatchObject({ problem: expect.stringMatching(/fetch-depth: 0/) })
	})

	it('E14: a section answers its destination, coverage test, and staleness guidance from its front matter, not as wording', () => {
		const root = track(tempRoot())
		put(root, 'plugin.json', manifest('plug', 'refs'))
		put(
			root,
			'refs/a.md',
			sectionFile(
				'Body.\n',
				'destination: global',
				'covered-when: The file names delegation.',
				'stale-when: Models change.',
			),
		)
		put(root, 'refs/b.md', sectionFile('Body.\n', 'destination: elsewhere'))
		put(root, 'refs/c.md', sectionFile('Body.\n'))
		const read = readDeclaredSections(folderSource(root)) as DeclaredSections
		expect(read.sections.get('a')?.meta).toEqual({
			destination: 'global',
			coveredWhen: 'The file names delegation.',
			staleWhen: 'Models change.',
		})
		expect(read.sections.get('a')?.text).not.toMatch(/destination|covered-when/)
		expect(read.sections.get('b')?.meta).toEqual({ invalidDestination: 'elsewhere' })
		expect(read.sections.get('c')?.meta).toEqual({})
	})

	it('E15: the destination is global or repository, optionally with its reason in prose; any other value is reported', () => {
		const root = track(tempRoot())
		put(root, 'plugin.json', manifest('plug', 'refs'))
		put(root, 'refs/a.md', sectionFile('Body.\n', 'destination: global'))
		put(root, 'refs/b.md', sectionFile('Body.\n', 'destination: global, it holds for every repository'))
		put(root, 'refs/c.md', sectionFile('Body.\n', 'destination: "repository: it names this project"'))
		put(root, 'refs/d.md', sectionFile('Body.\n', 'destination: globally'))
		put(root, 'refs/e.md', sectionFile('Body.\n', 'destination: 7'))
		const read = readDeclaredSections(folderSource(root)) as DeclaredSections
		expect(read.sections.get('a')?.meta).toEqual({ destination: 'global' })
		expect(read.sections.get('b')?.meta).toEqual({
			destination: 'global',
			destinationReason: 'it holds for every repository',
		})
		expect(read.sections.get('c')?.meta).toEqual({
			destination: 'repository',
			destinationReason: 'it names this project',
		})
		expect(read.sections.get('d')?.meta).toEqual({ invalidDestination: 'globally' })
		expect(read.sections.get('e')?.meta).toEqual({ invalidDestination: '7' })
		expect(read.invalidDestinations).toEqual([
			{ id: 'd', value: 'globally' },
			{ id: 'e', value: '7' },
		])
		expect([...read.sections.keys()]).toEqual(['a', 'b', 'c', 'd', 'e'])
	})
})
