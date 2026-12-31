import { describe, expect, it } from 'vitest'
import { ailTokens, colored, tokenize, tokenizePlain } from './tokenize.js'

const tag: [string, string] = ['ail', 'keyword.control.tag']
const key = (text: string): [string, string] => [text, 'support.type.property-name']
const target = (text: string): [string, string] => [text, 'string.unquoted.target']
const address = (text: string): [string, string] => [text, 'entity.name.type.address']
const prefix = (text: string): [string, string] => [text, 'storage.type.prefix']
const url = (text: string): [string, string] => [text, 'markup.underline.link.url']
const id = (text: string): [string, string] => [text, 'entity.name.type.identifier']
const state = (text: string): [string, string] => [text, 'constant.language.state']
const version = (text: string): [string, string] => [text, 'constant.numeric.version']
const shortKey = (text: string): [string, string] => [text, 'variable.other.short-key']

describe('comments', () => {
	it('colors the opt-in comment and its version', () => {
		expect(colored('<!-- ail 0.1 -->\n# AGENTS.md')).toEqual([tag, version('0.1')])
	})

	it('colors a comment on one line, with several keys', () => {
		expect(colored('<!-- ail 0.1; depends: references/api.md, #setup -->')).toEqual([
			tag,
			version('0.1'),
			key('depends'),
			target('references/api.md'),
			address('setup'),
		])
	})

	it('colors a comment over several lines, and ends it at its close', () => {
		const source = '<!-- ail depends: a.md,\n  b.md;\n  sdd.from: R5\n-->\nplain text'
		expect(colored(source)).toEqual([
			tag,
			key('depends'),
			target('a.md'),
			target('b.md'),
			key('sdd.from'),
			['R5', 'string.unquoted.value'],
		])
		expect(tokenize(source).at(-1)?.scopes).toEqual(['text.html.markdown', 'meta.paragraph.markdown'])
	})

	it('colors a comment whose tag is on a later line', () => {
		expect(colored('<!--\n\n  ail depends: a.md\n-->')).toEqual([tag, key('depends'), target('a.md')])
	})

	it('colors a comment at the end of a list item and in a quote', () => {
		const expected = [tag, key('depends'), address('x')]
		expect(colored('- item\n  <!-- ail depends: #x -->')).toEqual(expected)
		expect(colored('> <!-- ail depends: #x -->')).toEqual(expected)
		expect(colored('a paragraph\n<!-- ail depends: #x -->')).toEqual(expected)
	})

	it('reads no key after the close', () => {
		expect(colored('<!-- ail depends: #x --> note: y')).toEqual([tag, key('depends'), address('x')])
	})

	it('colors a record as a value, not as a target', () => {
		expect(colored('<!-- ail seal: 3f9a1c; from: owner 2026-12-23 -->')).toEqual([
			tag,
			key('seal'),
			['3f9a1c', 'string.unquoted.value'],
			key('from'),
			['owner', 'string.unquoted.value'],
			['2026-12-23', 'string.unquoted.value'],
		])
	})

	it('colors the tool keys a seal names as part of its value', () => {
		expect(colored('<!-- ail seal: 3f9a1c sdd.grade; sdd.grade: beta -->')).toEqual([
			tag,
			key('seal'),
			['3f9a1c', 'string.unquoted.value'],
			['sdd.grade', 'string.unquoted.value'],
			key('sdd.grade'),
			['beta', 'string.unquoted.value'],
		])
	})
})

describe('targets', () => {
	const depends = (items: string) => colored(`<!-- ail depends: ${items} -->`).slice(2)

	it.each([
		['a path', 'src/client.ts', [target('src/client.ts')]],
		['a path with an address', 'spec.md#R4', [target('spec.md'), address('R4')]],
		['an id path', '#skills/references', [address('skills/references')]],
		['a claimed section', '#buddy-agent-harness:delegation', [address('buddy-agent-harness:delegation')]],
		['a URL', 'https://example.com/a#b', [url('https://example.com/a#b')]],
		['two URLs', 'https://a.dev,https://b.dev', [url('https://a.dev'), url('https://b.dev')]],
		['a reference', 'ref:plugin-dependencies#setup', [prefix('ref:'), target('plugin-dependencies'), address('setup')]],
		['an asset', 'asset:issue-template.md', [prefix('asset:'), target('issue-template.md')]],
		['a short key', 'ctl#setup', [target('ctl'), address('setup')]],
		['a group', 'spec.md#{R1, R4}', [target('spec.md'), address('R1'), address('R4')]],
		[
			'a range',
			'spec.md#{R1..R4, UC2}',
			[target('spec.md'), address('R1'), ['..', 'keyword.operator.range'], address('R4'), address('UC2')],
		],
	])('colors %s', (_, items, expected) => {
		expect(depends(items)).toEqual(expected)
	})

	it.each(['imports', 'implements'])('colors a short key of %s in the opt-in comment', (word) => {
		expect(colored(`<!-- ail 0.1; ${word}.ctl: references/controller.md -->`)).toEqual([
			tag,
			version('0.1'),
			key(word),
			shortKey('ctl'),
			target('references/controller.md'),
		])
	})

	it('keeps a comma in the URL a short key names, and reads a reference version', () => {
		expect(colored('<!-- ail 0.1; imports.map: https://example.com/?at=1,2 -->').at(-1)).toEqual(
			url('https://example.com/?at=1,2'),
		)
		expect(colored('<!-- ail 0.1; implements.recipe: ref:scaffold.recipe@1 -->').slice(-3)).toEqual([
			prefix('ref:'),
			target('scaffold.recipe'),
			version('1'),
		])
	})
})

describe('bold ids', () => {
	it.each([
		['a list item', '- **R1** text'],
		['a nested list item', '  - **R1**: text'],
		['a deeply nested list item', '- a\n  - b\n    - c\n      - **R1**: text'],
		['an ordered item', '12. **R1**. text'],
		['a task item', '- [x] **R1** text'],
		['a paragraph', '**R1** text'],
		['a heading', '## **R1** Testing'],
		['a quote', '> **R1** text'],
		['the end of a line', '**R1**'],
		['before an em dash', '**R1**— text'],
	])('colors the id of %s', (_, source) => {
		expect(colored(source)).toEqual([id('R1')])
	})

	it('keeps the bold scope', () => {
		const token = tokenize('- **UC7.1** text').find((one) => one.text === 'UC7.1')
		expect(token?.scopes).toContain('markup.bold.markdown')
	})

	it.each(['**R1**, text', 'see **R1** above', '**Note** text', '| **R1** | pass |', '**r1** text', '**R1**x'])(
		'leaves %j uncolored',
		(source) => {
			expect(ailTokens(source)).toEqual([])
		},
	)
})

describe('states', () => {
	it.each(['approved', 'decided', 'accepted', 'tentative', 'derived', 'borrowed', 'assumed'])(
		'colors %s after a bold id and alone on a line',
		(word) => {
			expect(colored(`- **R2** (${word}) Name files.`)).toEqual([id('R2'), state(word)])
			expect(colored(`## Testing\n\n(${word})\n\nKeep it small.`)).toEqual([state(word)])
		},
	)

	it('colors a state and the qualifiers beside it, or a `-` with qualifiers', () => {
		const qualifiers = (text: string): [string, string] => [text, 'variable.parameter.qualifier']
		expect(colored('- **R1** (decided, beta, must) Keep it.')).toEqual([
			id('R1'),
			state('decided'),
			qualifiers(', beta, must'),
		])
		expect(colored('- **R2** (-, beta) Keep it.').at(-1)).toEqual(qualifiers(', beta'))
	})

	it('colors a state after the id and its period', () => {
		expect(colored('**R7**. (assumed) Keep one.')).toEqual([id('R7'), state('assumed')])
	})

	it.each(['(optional)', '(approved) by the team', 'it was (approved) then', '- (approved)', '## Testing (approved)'])(
		'leaves %j uncolored',
		(source) => {
			expect(ailTokens(source)).toEqual([])
		},
	)
})

describe('mentions', () => {
	const mention = (text: string) =>
		tokenize(text)
			.filter((token) => token.scopes.includes('constant.other.reference.mention.ail'))
			.map((token) => token.text)
			.join('')

	it.each([
		'#R4',
		'spec.md#R4',
		'api.md#auth',
		'spec.md#{UC1, UC3..UC5}',
		'ref:recipe#setup',
		'ctl#R4',
		'#buddy-agent-harness:delegation',
		'spec#Key_Terms',
	])('colors [%s]', (item) => {
		expect(mention(`A move follows [${item}] here.`)).toBe(item)
		expect(mention(`[${item}]`)).toBe(item)
	})

	it('colors a mention in a list item, a table row, and a quote', () => {
		for (const source of ['- follows [#R4]', '| Criterion |\n| --- |\n| [spec.md#R4] |', '> follows [#R4]'])
			expect(mention(source), source).toContain('#R4')
	})

	it('colors a mention that a colon follows, unless it starts the line', () => {
		expect(mention('See [#R4]: it holds.')).toBe('#R4')
		expect(ailTokens('[#R4]: holds')).toEqual([])
	})

	it.each([
		'an issue [cyber-agentkit#222] number',
		'a link [#R4](note)',
		'a [title #R4](https://example.com)',
		'escaped \\[#R4] text',
		'no address [spec.md] here',
		'a space [spec .md#R4] here',
		'## heading [x]',
	])('leaves %j uncolored', (source) => {
		expect(ailTokens(source)).toEqual([])
	})
})

describe('front matter', () => {
	const file = (...lines: string[]) => ['---', 'name: x', 'metadata:', ...lines, '---', '# Title'].join('\n')

	it('colors the version', () => {
		expect(colored(file('  ail: "0.1"'))).toEqual([key('ail'), version('0.1')])
	})

	it('colors the edges of the file', () => {
		expect(colored(file('  ail: "0.1"', '  ail.depends: "ctl#setup, ref:a, b.md"  # why'))).toEqual([
			key('ail'),
			version('0.1'),
			key('ail'),
			key('depends'),
			target('ctl'),
			address('setup'),
			prefix('ref:'),
			target('a'),
			target('b.md'),
		])
	})

	it('colors the short keys', () => {
		expect(
			colored(file('  ail.imports.ctl: references/controller.md', "  ail.implements.recipe: 'ref:scaffold.recipe@1'")),
		).toEqual([
			key('ail'),
			key('imports'),
			shortKey('ctl'),
			target('references/controller.md'),
			key('ail'),
			key('implements'),
			shortKey('recipe'),
			prefix('ref:'),
			target('scaffold.recipe'),
			version('1'),
		])
	})

	it('leaves the Markdown after the front matter to the other rules', () => {
		expect(colored(file('  ail: "0.1"') + '\n\n- **R1** text')).toContainEqual(id('R1'))
	})

	it.each([
		'  other: "1.0"',
		'ail: "0.1"',
		'  ailment: x',
		'description: "[#R4] and **R1** and <!-- ail 0.1 -->"',
		'  # ail: "0.1"',
	])('leaves %j uncolored', (line) => {
		expect(ailTokens(file(line))).toEqual([])
	})
})

describe('what stays uncolored', () => {
	it.each([
		['a comment without the tag', '<!-- toc: false -->'],
		['a comment whose first word only starts with ail', '<!-- ailment: x -->'],
		['a tag further down in another comment', '<!--\n  a note\n  ail depends: a.md\n-->'],
		['an ordinary comment that quotes ids', '<!-- see [#R4] and **R1** -->'],
		['inline code', 'write `<!-- ail 0.1 -->`, `**R1**`, or `[#R4]`'],
		['a fenced block', '```markdown\n<!-- ail 0.1 -->\n- **R1** (approved) [#R4]\n(approved)\n```'],
		['a tilde fence', '~~~\n<!-- ail 0.1 -->\n~~~'],
		['a fence in a list item', '- item\n\n  ```\n  [#R4]\n  ```'],
		['an indented code block', 'text\n\n    <!-- ail 0.1 -->\n    [#R4]'],
		['bare and backticked ids', 'R1 and `R1` and - `UC2` and #R4'],
		['issue numbers', '[name#123] and name#123'],
	])('%s', (_, source) => {
		expect(ailTokens(source)).toEqual([])
	})
})

describe('ordinary Markdown', () => {
	const source = [
		'---',
		'name: sample',
		'description: A sample: with [brackets]',
		'---',
		'# Title',
		'',
		'Text with **bold**, _italic_, `code`, a [link](https://example.com#a), and <span>html</span>.',
		'<!-- toc: false -->',
		'- item (approved)',
		'  1. **Note:** nested',
		'> quote [name#123]',
		'',
		'| a | b |',
		'| - | - |',
		'| `x` | [y][z] |',
		'',
		'[z]: https://example.com',
		'```ts',
		'const a = "<!-- ail 0.1 -->"',
		'```',
	].join('\n')

	it('keeps the scopes it had', () => {
		expect(tokenize(source)).toEqual(tokenizePlain(source))
	})

	it('keeps them around the syntax of the language too', () => {
		const added = '# **S1** T\n\n- **R1** (approved) see [#R4]\n\n<!-- ail 0.1 -->'
		const without = (scopes: string[]) => scopes.filter((scope) => !scope.includes('.ail'))
		const structure = (tokens: { scopes: string[] }[]) =>
			new Set(tokens.flatMap(({ scopes }) => without(scopes).filter((s) => /^markup\.(heading|list)/.test(s))))
		expect(structure(tokenize(added))).toEqual(structure(tokenizePlain(added)))
	})
})
