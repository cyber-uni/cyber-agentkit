import { traceInstructionId } from 'cyber-agentkit/instruction-language'
import { describe, expect, it } from 'vitest'
import type { Citation, TextRange } from './ail-file.js'
import { createAilIndex } from './ail-index.js'

const rules = `<!-- ail 0.1 -->

# Rules

## **F1** — Reports

- **R1** One.
- **R4** (approved) The report is a CSV file.
  <!-- ail from: owner -->

Once R4 holds, see [#R1].

## Later work

**P1**: Not yet.
`
const guide = `<!-- ail 0.1 -->

# Guide

<!-- ail depends: rules.md#R4 -->

Read [rules.md#F1/R4] and [rules.md#{R1, R4}] first. [rules.md#later-work] can wait.
`

/** The text a range covers, by the lines and characters an editor counts. */
function read(text: string, { start, end }: TextRange) {
	expect(end.line).toBe(start.line)
	return text.split(/\r\n|\r|\n/)[start.line]?.slice(start.character, end.character)
}

/** An index of the files, named from the root. */
function indexOf(files: Record<string, string>) {
	const index = createAilIndex()
	for (const [path, text] of Object.entries(files)) index.update(path, text)
	return index
}

const written = (text: string, found: readonly Citation[]) =>
	found.map(({ kind, range, address }) => [kind, read(text, range), address && read(text, address)])

describe('the ids of a file', () => {
	it('answers each with its words, the shortest address that names it, and where it is written', () => {
		const ids = indexOf({ '/w/rules.md': rules }).idsIn('/w/rules.md') ?? []
		expect(
			ids.map(({ kind, form, address, text, position }) => [kind, form, address, text, read(rules, position)]),
		).toEqual([
			['section', 'anchor', 'rules', 'Rules', 'Rules'],
			['section', 'bold', 'F1', '**F1** — Reports', 'F1'],
			['entry', 'bold', 'R1', 'One.', 'R1'],
			['entry', 'bold', 'R4', 'The report is a CSV file.', 'R4'],
			['section', 'anchor', 'later-work', 'Later work', 'Later work'],
			['entry', 'bold', 'P1', 'Not yet.', 'P1'],
		])
	})

	it('gives a longer address where a short one names two, and none where no address tells them apart', () => {
		const text = '<!-- ail 0.1 -->\n\n## **F1** a\n\n- **R1** x\n\n## **F2** b\n\n- **R1** y\n\n## Twice\n\n## Twice\n'
		const ids = indexOf({ '/w/a.md': text }).idsIn('/w/a.md')
		expect(ids?.map(({ address }) => address)).toEqual(['F1', 'F1/R1', 'F2', 'F2/R1', undefined, undefined])
	})

	it('finds the name in a plugin’s claim, a nested item, and a heading underlined', () => {
		const text =
			'<!-- ail 0.1 -->\n\nTitle\n=====\n\n## Working\n\n<!-- ail plugin: crew:work -->\n\n- x\n  1. **R2**. Nested.\n'
		const ids = indexOf({ '/w/AGENTS.md': text }).idsIn('/w/AGENTS.md') ?? []
		expect(ids.map(({ form, id, position }) => [form, id, read(text, position)])).toEqual([
			['anchor', 'title', 'Title'],
			['plugin', 'work', 'work'],
			['bold', 'R2', 'R2'],
		])
	})

	it('is not there for a file that does not opt in', () => {
		const index = indexOf({ '/w/README.md': rules.replace('<!-- ail 0.1 -->', ''), '/w/rules.md': rules })
		expect(index.files()).toEqual(['/w/rules.md'])
		expect(index.idsIn('/w/README.md')).toBeUndefined()
	})
})

describe('the citations of an id', () => {
	it('answers every mention and `depends` target, its own file first, with positions', () => {
		const index = indexOf({ '/w/guide.md': guide, '/w/rules.md': rules })
		const r4 = index.find('/w/rules.md', 'R4')?.idPath as string
		expect(r4).toBe('rules/F1/R4')
		expect(written(guide, index.citationsOf('/w/rules.md', r4))).toEqual([
			['depends', 'rules.md#R4', 'R4'],
			['mention', 'rules.md#F1/R4', 'F1/R4'],
			['mention', 'R4', 'R4'],
		])
		const r1 = index.citationsOf('/w/rules.md', index.find('/w/rules.md', 'R1')?.idPath as string)
		expect(r1.map(({ file, target }) => [file, target])).toEqual([
			['/w/rules.md', '#R1'],
			['/w/guide.md', 'rules.md#R1'],
		])
		expect(index.citationsOf('/w/rules.md', 'rules/later-work')).toHaveLength(1)
		// What passes through F1 cites R4.
		expect(index.citationsOf('/w/rules.md', 'rules/F1')).toEqual([])
	})

	it('counts a range once for each id it takes in, and does not say where it spells them', () => {
		const text = '<!-- ail 0.1 -->\n\n# T\n\n- **R1** a\n- **R2** b\n- **R3** c\n\nSee [#{R1..R3}].\n'
		const index = indexOf({ '/w/a.md': text })
		for (const id of ['R1', 'R2', 'R3'])
			expect(written(text, index.citationsOf('/w/a.md', `t/${id}`))).toEqual([['mention', 'R1..R3', undefined]])
	})

	it('reads front matter, a short key, `extends`, and a path that leads up', () => {
		const text =
			'---\nmetadata:\n  ail: "0.1"\n  ail.imports.r: ../rules.md\n  ail.depends: [../rules.md#R1, "..\\u002Frules.md#R1"]\n  ail.extends: ../rules.md#R4\n---\n\nSee [r#R4].\n'
		const index = indexOf({ '/w/rules.md': rules, '/w/sub/a.md': text })
		const of = (id: string) =>
			index.citationsOf('/w/rules.md', `rules/F1/${id}`).filter(({ file }) => file !== '/w/rules.md')
		// A value YAML writes otherwise is placed by its line.
		expect(written(text, of('R1'))).toEqual([
			['depends', expect.stringContaining('ail.depends'), undefined],
			['depends', '../rules.md#R1', 'R1'],
		])
		expect(written(text, of('R4'))).toEqual([
			['extends', '../rules.md#R4', 'R4'],
			['mention', 'r#R4', 'R4'],
		])
	})

	it('leaves out what names a whole file, a URL, or a reference', () => {
		const text = '<!-- ail 0.1; depends: rules.md, https://a.b/#R1, ref:house#R1 -->\n\n# T\n'
		expect(indexOf({ '/w/a.md': text }).citationsIn('/w/a.md')).toEqual([])
	})
})

describe('a change', () => {
	it('is in the next answer, in whichever file it was', () => {
		const index = indexOf({ '/w/guide.md': guide, '/w/rules.md': rules })
		const count = (id: string) => index.citationsOf('/w/rules.md', `rules/F1/${id}`).length
		expect([count('R1'), count('R4')]).toEqual([2, 3])
		index.update('/w/guide.md', guide.replace('rules.md#R4 -->', 'rules.md#R1 -->'))
		expect([count('R1'), count('R4')]).toEqual([3, 2])
		index.update('/w/rules.md', rules.replace('**R4**', '**R5**'))
		expect([count('R1'), count('R4'), count('R5')]).toEqual([3, 0, 0])
		index.update('/w/rules.md', rules)
		index.drop('/w/guide.md')
		expect([count('R1'), count('R4')]).toEqual([1, 0])
		expect(index.files()).toEqual(['/w/rules.md'])
	})

	it('keeps a citation of a file that is not there yet, and answers it once the file is', () => {
		const index = indexOf({ '/w/guide.md': guide })
		expect(index.find('/w/rules.md', 'R4')).toBeUndefined()
		expect(index.citationsIn('/w/guide.md')).toHaveLength(5)
		index.update('/w/rules.md', rules)
		expect(index.citationsOf('/w/rules.md', 'rules/F1/R4')).toHaveLength(3)
	})

	it('drops a file that no longer opts in', () => {
		const index = indexOf({ '/w/guide.md': guide, '/w/rules.md': rules })
		index.update('/w/guide.md', '# Guide\n\n[rules.md#R4]\n')
		expect(index.citationsOf('/w/rules.md', 'rules/F1/R4')).toEqual([])
	})
})

it('counts lines and characters as an editor does, with Windows line endings and a byte order mark', () => {
	const windows = (text: string) => `\uFEFF${text.replace(/\n/g, '\r\n')}`
	const index = indexOf({ '/w/guide.md': windows(guide), '/w/rules.md': windows(rules) })
	expect(read(windows(rules), index.find('/w/rules.md', 'R4')?.position as TextRange)).toBe('R4')
	expect(written(windows(guide), index.citationsOf('/w/rules.md', 'rules/F1/R4')).map(([, text]) => text)).toEqual([
		'rules.md#R4',
		'rules.md#F1/R4',
		'R4',
	])
})

it('names what the library names, for every ending of every path', () => {
	const claims = `<!-- ail 0.1 -->

# Guide

## Delegation

- **R1** mine

## Later

<!-- ail plugin: crew:delegation -->

- **R1** theirs

### **F1** Same

## **F1** Same

## Twice

## Twice

# **T1** Second title
`
	const one = claims.replace('\n# **T1** Second title\n', '')
	for (const text of [claims, one, rules]) {
		const index = indexOf({ '/w/AGENTS.md': text })
		const paths = (index.idsIn('/w/AGENTS.md') ?? []).flatMap(({ idPath, anchorPath }) => [
			idPath,
			anchorPath ?? idPath,
		])
		const addresses = paths.flatMap((path) => {
			const parts = [path, path.replace(/^crew:/, '')].map((one) => one.split('/'))
			return parts.flatMap((ids) => ids.map((_, at) => ids.slice(at).join('/')))
		})
		for (const address of [...new Set([...addresses, 'nowhere'])]) {
			const found = traceInstructionId(text, '/w/AGENTS.md', address)
			const expected = found.status === 'found' ? [found.kind, found.idPath] : undefined
			const answer = index.find('/w/AGENTS.md', address)
			expect({ address, names: answer && [answer.kind, answer.idPath] }).toEqual({ address, names: expected })
		}
	}
})
