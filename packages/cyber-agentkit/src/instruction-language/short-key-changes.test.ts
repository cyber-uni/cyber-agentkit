import { describe, expect, it } from 'vitest'
import { deleteInstructionIdAcross } from './delete-instruction-id.js'
import { formatInstructionFile } from './format-instruction-file.js'
import { proposeInstructionInit } from './init-instruction-file.js'
import { mergeInstructionSectionAcross } from './merge-instruction-section.js'
import { moveInstructionSectionAcross } from './move-instruction-section.js'
import { parseInstructionTree } from './parse-instruction-tree.js'
import { renameInstructionIdAcross } from './rename-instruction-id.js'
import { splitInstructionSectionAcross } from './split-instruction-section.js'
import { traceInstructionIdAcross } from './trace-instruction-id.js'

const home = `<!-- ail 1.0 -->

# Home

## Setup

<!-- c -->

Text.

### Tools

<!-- c -->

Tools.

### More

More.

## Other

<!-- c -->

Text.
`
/** A file that names \`home.md\` by a short key, in front matter and in a comment that lists depends first. */
const users = (depends: string, text: string) => [
	{
		path: 'docs/front.md',
		text: `---\nmetadata:\n  ail: "1.0"\n  ail.imports.ctl: ../home.md\n  ail.depends: "${depends}"\n---\n\n# F\n\n${text}\n`,
	},
	{ path: 'comment.md', text: `<!-- ail 1.0; depends: ${depends}; implements.ctl: ./home.md -->\n\n# C\n\n${text}\n` },
]
const swapped = (files: { path: string; text: string }[], from: string, to: string) =>
	files.map((file) => ({ ...file, text: file.text.replaceAll(from, to) }))

describe('changes to a declaration a use through a short key names (instruction-model/imports R15)', () => {
	it('E22: rename rewrites the address and keeps the short key, in a dependency, a group, and a mention', () => {
		const files = users('ctl#setup, ctl#{setup/tools, other}, ctl', 'See [ctl#setup/tools].')
		expect(renameInstructionIdAcross(home, 'home.md', 'setup', 'install', files)).toMatchObject({
			status: 'rewritten',
			others: files.map((file) => ({
				...file,
				text: file.text.replaceAll('#setup', '#install').replaceAll('{setup/', '{install/'),
			})),
		})
	})

	it('E22: rename rewrites a use of a key a file declares for itself', () => {
		const text = home.replace('<!-- ail 1.0 -->', '<!-- ail 1.0; imports.me: home.md; depends: me#setup/tools -->')
		expect(renameInstructionIdAcross(text, 'home.md', 'setup', 'install')).toMatchObject({
			status: 'rewritten',
			text: text.replace('me#setup/tools', 'me#install/tools').replace('## Setup', '## install'),
		})
	})

	it('E22: move rewrites it', () => {
		const files = users('ctl#setup/tools', 'See [ctl#tools].')
		expect(moveInstructionSectionAcross(home, 'home.md', 'tools', 'other', files)).toMatchObject({
			status: 'rewritten',
			others: swapped(swapped(files, 'ctl#setup/tools', 'ctl#other/tools'), '[ctl#tools]', '[ctl#other/tools]'),
		})
	})

	it('E22: merge rewrites it', () => {
		const files = users('ctl#other', 'See [ctl#other].')
		const merged = mergeInstructionSectionAcross(home, 'home.md', 'setup', 'other', files)
		expect(merged).toMatchObject({ status: 'rewritten', others: swapped(files, 'ctl#other', 'ctl#setup') })
	})

	it('E22: split asks for the part of each use by its text as written, and rewrites it', () => {
		const files = users('ctl#setup', 'See [ctl#setup].')
		const split = (edges: Record<string, string>) =>
			splitInstructionSectionAcross(
				home,
				'home.md',
				'setup',
				{ at: 'More', nextId: 'more', edges: {} },
				files.map((file) => ({ ...file, edges })),
			)
		expect(split({})).toMatchObject({
			status: 'missing-edge',
			uses: Array.from({ length: 4 }, () => ({ target: 'ctl#setup' })),
		})
		const lines = { 'line:1': 'more', 'line:5': 'more', 'line:10': 'setup' }
		expect(split(lines)).toMatchObject({
			status: 'rewritten',
			others: [
				{ text: files[0]?.text.replace('"ctl#setup"', '"ctl#more"') },
				{ text: files[1]?.text.replaceAll('ctl#setup', 'ctl#more') },
			],
		})
	})

	it('E23: delete is refused while a use is left, and names it; trace lists each', () => {
		// only a declaration can be deleted, so `Other` declares a bold ID here
		const labelled = home.replace('## Other', '## **S1** Other')
		const files = users('ctl#S1', 'See [ctl#S1].')
		const refused = deleteInstructionIdAcross(labelled, 'home.md', 'S1', files)
		expect(refused).toMatchObject({ status: 'has-dependents' })
		const traced = traceInstructionIdAcross(labelled, 'home.md', 'S1', files)
		for (const answer of [refused, traced])
			expect('dependents' in answer && answer.dependents).toMatchObject([
				{ file: 'docs/front.md', target: 'ctl#S1', line: 5 },
				{ file: 'docs/front.md', target: 'ctl#S1', line: 10, mention: true },
				{ file: 'comment.md', target: 'ctl#S1', line: 1 },
				{ file: 'comment.md', target: 'ctl#S1', line: 5, mention: true },
			])
	})

	it('E23: a key of the same name in a file that declares it for another target is no use', () => {
		const other = [{ path: 'x.md', text: '<!-- ail 1.0; imports.ctl: y.md; depends: ctl#other -->\n\n# X\n' }]
		expect(traceInstructionIdAcross(home, 'home.md', 'other', other)).toMatchObject({ dependents: [] })
	})
})

describe('format on short keys (instruction-model/imports R22)', () => {
	const formatted = (text: string) => formatInstructionFile(text, 'a.md')
	const rest = '\n\n# T\n\n## A\n\n<!-- c -->\n'

	it('E24: keeps each declaration and each use as written, in both forms', () => {
		const comment =
			'<!-- ail 1.0; depends: ctl#{x, y}, web; imports.ctl: ref:controller; implements.web: https://example.com/a,b?c=1,2#b -->'
		expect(formatted(`${comment}${rest}`)).toMatchObject({ status: 'canonical' })
		const front = `---\nmetadata:\n  ail.imports.ctl:   'ref:controller'\n  ail: "1.0"\n---\n\n# T\n\n## A\n\n<!--   ail depends: ctl#x -->\n`
		expect(formatted(front)).toEqual({ status: 'formatted', text: front.replace('<!--   ail', '<!-- ail') })
		// A part the reader cannot use is never dropped.
		expect(formatted(`<!-- ail 1.0;  imports.a.b: x.md -->${rest}`)).toMatchObject({ status: 'refused' })
	})

	it('E24: never merges a comment with a tool key into the opt-in comment', () => {
		const text = `<!-- ail 1.0; depends: #a -->\n\n<!-- ail sdd.state: draft -->${rest}`
		expect(formatted(text)).toEqual({ status: 'canonical', text })
		// Each is still written in canonical form, in its place, and one with no tool key is merged as before.
		expect(
			formatted(`<!--ail 1.0-->\n<!--  ail sdd.state: draft;sdd.from: x -->\n<!-- ail depends: #a -->${rest}`),
		).toEqual({
			status: 'formatted',
			text: `<!-- ail 1.0; depends: #a -->\n\n<!-- ail sdd.state: draft; sdd.from: x -->${rest}`,
		})
		const before = `Text.\n\n<!-- ail sdd.state: draft -->\n\n<!-- ail 1.0 -->${rest}`
		expect(formatted(before)).toEqual({ status: 'canonical', text: before })
	})
})

describe('init on short keys (instruction-model/imports R20)', () => {
	it('E25: takes a link for the file it names, also when a short key has that name (R1, R2)', () => {
		const proposed = (depends: string) => {
			const text = `---\nmetadata:\n  ail.imports.ctl: other.md\n---\n\n# T\n\n## Part\n\n<!-- ail depends: ${depends} -->\n\nSee [x](ctl) and [y](ctl#a).\n`
			const answer = proposeInstructionInit(text, 'a.md')
			return answer.status === 'proposed' ? answer.proposal.sections.at(-1)?.depends : answer
		}
		for (const depends of ['other.md', 'ctl']) expect(proposed(depends), depends).toEqual(['./ctl', './ctl#a'])
		expect(proposed('./ctl')).toEqual(['./ctl#a'])
	})

	it('E25: proposes a target once, also when two links come to it (R1)', () => {
		const text = '---\nmetadata:\n  ail.imports.ctl: x.md\n---\n\n# A\n\n[c](ctl) [d](./ctl) [e](./ctl#a) [f](ctl#a)\n'
		expect(proposeInstructionInit(text, 'a.md')).toMatchObject({
			proposal: { sections: [{ depends: ['./ctl', './ctl#a'] }] },
		})
	})

	it('E25: proposes no dependency for a link one covers through a short key, and no declaration', () => {
		const text = `---
metadata:
  ail.imports.ctl: ./ctl.md
---

# T

## Whole

<!-- ail depends: ctl -->

See [it](ctl.md) and [a part](ctl.md#a).

## Part

<!-- ail depends: ctl#a -->

See [the part](ctl.md#a), [the file](ctl.md), and [another](x.md).
`
		const proposed = proposeInstructionInit(text, 'a.md')
		expect(proposed).toMatchObject({
			status: 'proposed',
			proposal: {
				// a section with nothing to add is not listed
				sections: [{ id: 'part', depends: ['ctl.md', 'x.md'] }],
			},
		})
		expect('text' in proposed && proposed.text.match(/imports/g)).toHaveLength(1)
	})
})

describe('the syntax tree on short keys (instruction-model/imports R18, R19)', () => {
	it('E26: gives a URL with a comma as one target, with no separator in it (R6)', () => {
		const url = 'https://example.com/a,b?c=1,2'
		const tree = parseInstructionTree(`<!-- ail 1.0; imports.web: ${url}; depends: x.md, web -->\n# T\n`, 'a.md')
		const nodes = [tree?.root, ...(tree?.root.children ?? [])]
		const keys = nodes.flatMap((node) => node?.ail?.annotation?.keys ?? [])
		expect(keys.map(({ commas, items }) => [commas.length, items])).toEqual([
			[0, [url]],
			[1, ['x.md', 'web']],
		])
	})

	it('E26: gives an address on a key for a URL beside the URL, in either place and in a group (R7)', () => {
		const url = 'https://example.com/spec#Key_Terms'
		const text = `---\nmetadata:\n  ail: "1.0"\n  ail.imports.web: ${url}\n  ail.depends: "web#a_b"\n---\n\n# T\n\n<!-- ail depends: web#{c_d, R1..R2}, web -->\n`
		const tree = parseInstructionTree(text, 'a.md')
		const nodes = [tree?.root, ...(tree?.root.children ?? [])]
		const written = [
			...(tree?.root.ail?.frontMatter?.depends?.targets ?? []),
			...nodes.flatMap((node) => node?.ail?.annotation?.keys ?? []).flatMap(({ targets }) => targets ?? []),
		]
		const places = written.map(({ target, standsFor, address, parsed, range }) => [
			target,
			standsFor,
			address,
			parsed,
			text.slice(range.start, range.end),
		])
		expect(places).toEqual([
			['web#a_b', url, 'a_b', { kind: 'url' }, 'web#a_b'],
			['web#c_d', url, 'c_d', { kind: 'url' }, 'c_d'],
			['web#R1', url, 'R1', { kind: 'url' }, 'R1..R2'],
			['web#R2', url, 'R2', { kind: 'url' }, 'R1..R2'],
			['web', url, undefined, { kind: 'url' }, 'web'],
		])
	})

	it('E26: gives a target written with a short key what the key stands for, and each declaration its place', () => {
		const text = `---\nmetadata:\n  ail: "1.0"\n  ail.imports.ctl: ref:controller\n  ail.depends: ctl#a\n---\n\n# T\n\n<!-- ail depends: ctl#{b, c}, x.md -->\n`
		const tree = parseInstructionTree(text, 'a.md')
		const front = tree?.root.ail?.frontMatter
		const [one] = front?.declarations ?? []
		expect(one).toMatchObject({ key: 'ail.imports.ctl', value: { text: 'ref:controller' } })
		expect(text.slice(one?.keyRange.start, one?.keyRange.end)).toBe('ail.imports.ctl')
		expect(text.slice(one?.value?.range.start, one?.value?.range.end)).toBe('ref:controller')
		expect(front?.depends?.targets[0]).toMatchObject({
			target: 'ctl#a',
			standsFor: 'ref:controller#a',
			parsed: { kind: 'reference', name: 'controller' },
		})
		const targets = JSON.stringify(tree?.root)
		for (const id of ['b', 'c']) expect(targets).toContain(`"standsFor":"ref:controller#${id}"`)
		expect(targets.match(/standsFor/g)).toHaveLength(3)
	})
})
