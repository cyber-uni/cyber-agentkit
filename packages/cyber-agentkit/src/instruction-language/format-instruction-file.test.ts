import { describe, expect, it } from 'vitest'
import { designExamples } from './design-examples.fixture.js'
import { formatInstructionFile, type InstructionFormat } from './format-instruction-file.js'
import { prettierRuns, prettierVersion } from './format-prettier.fixture.js'
import { parseInstructionFile } from './parse-instruction-file.js'

const head = '<!-- ail 1.0 -->\n\n# T\n\n'
const format = (text: string, path = 'AGENTS.md') => formatInstructionFile(text, path)
const textOf = (result: InstructionFormat) => ('text' in result ? result.text : `<${result.status}>`)
const formatted = (text: string, path?: string) => textOf(format(text, path))

/**
 * The model without positions or messages, as R19 compares it. It is written here apart from the formatter's own
 * comparison so the test does not trust the code it checks; it differs in that it does not move `id` and `depends`
 * ahead of the other keys and does not sort the problems, so it holds the examples to the stricter reading, where only
 * their positions and messages may change.
 */
const shape = (text: string, path = 'AGENTS.md') => {
	const model = JSON.parse(
		JSON.stringify(parseInstructionFile(text, path) ?? null, (key, value) =>
			['range', 'reach', 'ranges', 'root', 'line', 'startLine', 'endLine', 'start', 'end', 'message'].includes(key)
				? undefined
				: value,
		),
	)
	// merging the two comments of a block is what clears this warning (design D16)
	if (model) model.problems = model.problems.filter((one: { code: string }) => one.code !== 'multiple-comments')
	return model
}

describe('canonical form', () => {
	it("E1: a section's annotations become one ail comment after its heading, depends first, then the rest as written", () => {
		expect(
			formatted(
				`${head}## Notes\n<!-- ail depends: #setup -->\n<!-- ail owner: impl-notes -->\n\n## Setup\n<!-- ail owner: setup -->\n`,
			),
		).toBe(
			`${head}## Notes\n\n<!-- ail depends: #setup; owner: impl-notes -->\n\n## Setup\n\n<!-- ail owner: setup -->\n`,
		)
		expect(formatted(`${head}## A\n<!-- ail sdd.state: induced; x-note: n; depends: #a; owner: a -->\n`)).toBe(
			`${head}## A\n\n<!-- ail depends: #a; sdd.state: induced; x-note: n; owner: a -->\n`,
		)
		// Prettier's extra blank lines between the heading and its annotation collapse to one; no blank after the annotation
		// when the source had none (heading-block R1, R2)
		expect(formatted(`${head}## A\n\n\n<!-- ail owner: a -->\nBody\n`)).toBe(
			`${head}## A\n\n<!-- ail owner: a -->\nBody\n`,
		)
		// a version on a section's annotation is kept and written first (R31)
		expect(formatted(`${head}## A\n<!--ail 1.0;owner:a-->\n`)).toBe(`${head}## A\n\n<!-- ail 1.0; owner: a -->\n`)
	})

	it('E1: a comment that is not an annotation stays where it is, and the merged annotation takes the place of the first', () => {
		expect(formatted(`${head}## A\n<!--  toc: false  -->\n<!-- ail owner: a -->\nBody\n`)).toBe(
			`${head}## A\n\n<!--  toc: false  -->\n<!-- ail owner: a -->\nBody\n`,
		)
		// the blank lines go around the run of comment lines, not inside it (R27), and none is added after a comment that is
		// not an annotation (R42)
		expect(
			formatted(`${head}## A\n<!-- ail depends: #a -->\n<!-- toc -->\n<!--ail owner: a-->\n<!-- end -->\nBody\n`),
		).toBe(`${head}## A\n\n<!-- ail depends: #a; owner: a -->\n<!-- toc -->\n<!-- end -->\nBody\n`)
		expect(formatted(`${head}## A\n<!-- ail owner: a -->\n<!-- toc -->\n\n\nBody\n`)).toBe(
			`${head}## A\n\n<!-- ail owner: a -->\n<!-- toc -->\n\nBody\n`,
		)
		// so for an entry: a paragraph's and a list item's
		expect(
			formatted(`${head}Text.\n<!-- x -->\n<!--ail owner: t-->\n\n- one\n  <!-- y -->\n  <!--ail owner: one-->\n`),
		).toBe(`${head}Text.\n<!-- x -->\n<!-- ail owner: t -->\n\n- one\n  <!-- y -->\n  <!-- ail owner: one -->\n`)
	})

	it('E2: the file annotation is one comment, version first, the first line with a blank line after, or right before the heading', () => {
		expect(formatted('\n\n<!-- ail 1.0 -->\n# T\n')).toBe('<!-- ail 1.0 -->\n\n# T\n')
		expect(formatted('<!-- ail depends: a.md -->\n<!-- ail 1.0; owner: f -->\n# T\n')).toBe(
			'<!-- ail 1.0; depends: a.md; owner: f -->\n\n# T\n',
		)
		// then the other keys, as written
		expect(formatted('<!-- ail 1.0; sdd.state: draft; depends: a.md; owner: f; sdd.owner: me -->\n# T\n')).toBe(
			'<!-- ail 1.0; depends: a.md; sdd.state: draft; owner: f; sdd.owner: me -->\n\n# T\n',
		)
		// with text before the heading, the comment goes right before it, followed by one blank line (R23)
		expect(formatted('Intro.\n\n<!-- ail 1.0 -->\n\n\n# T\n')).toBe('Intro.\n\n<!-- ail 1.0 -->\n\n# T\n')
		expect(formatted('Intro.\n\n<!-- ail 1.0 -->\n# T\n')).toBe('Intro.\n\n<!-- ail 1.0 -->\n\n# T\n')
		expect(formatted('Intro.\n<!-- ail 1.0 -->\n\n# T\n')).toBe('Intro.\n<!-- ail 1.0 -->\n\n# T\n')
		expect(formatted('<!-- ail 1.0 -->\nIntro.\n\n# T\n')).toBe('Intro.\n\n<!-- ail 1.0 -->\n\n# T\n')
		expect(formatted('<!-- ail 1.0 -->\n\nIntro.\n\n# T\n')).toBe('Intro.\n\n<!-- ail 1.0 -->\n\n# T\n')
		// a comment between two lines of text leaves them apart
		expect(formatted('A.\n<!-- ail 1.0 -->\n\nB.\n# T\n')).toBe('A.\n\nB.\n<!-- ail 1.0 -->\n\n# T\n')
		expect(formatted('Just text.\n<!-- ail 1.0 -->\n')).toBe('<!-- ail 1.0 -->\n\nJust text.\n')
		// a file that opts in through front matter keeps its front matter as written
		const skill = '---\nname: s\nmetadata:\n  ail: "1.0"\n---\n# S\n## A\n<!-- ail   owner: a -->\n'
		expect(formatted(skill, 'skills/s/SKILL.md')).toBe(
			'---\nname: s\nmetadata:\n  ail: "1.0"\n---\n# S\n## A\n\n<!-- ail owner: a -->\n',
		)
	})

	it('E3: one space after <!--, the tag, each colon, semicolon, and comma, and before -->, on one line', () => {
		const rest = '\n## B\n\n<!-- ail owner: b -->\n\n## C\n\n<!-- ail owner: c -->\n'
		expect(formatted(`${head}## A\n<!--ail   owner :a;depends:#a ,  #b,#c-->\n${rest}`)).toBe(
			`${head}## A\n\n<!-- ail depends: #a, #b, #c; owner: a -->\n${rest}`,
		)
		expect(formatted(`${head}## A\n<!-- ail owner: a;\n  depends: #a\n-->\n`)).toBe(
			`${head}## A\n\n<!-- ail depends: #a; owner: a -->\n`,
		)
	})

	it("E4: depends items keep the author's order, and a repeated item stays", () => {
		expect(formatted(`${head}## A\n<!-- ail depends: #b, #a, #b; owner: a -->\n\n## B\n<!-- ail owner: b -->\n`)).toBe(
			`${head}## A\n\n<!-- ail depends: #b, #a, #b; owner: a -->\n\n## B\n\n<!-- ail owner: b -->\n`,
		)
	})

	it("E5: one blank line between a heading and its comments, keep the blank after them or none, none before an entry's, one newline at the end", () => {
		// after a heading's comments, keep a blank line when the source had one, and write none when it had none
		// (heading-block R2), before a paragraph, a list, or a code block
		for (const body of ['Body.\n', '- x\n', '```\ncode\n```\n']) {
			expect(formatted(`${head}## A\n<!-- ail owner: a -->\n${body}`), body).toBe(
				`${head}## A\n\n<!-- ail owner: a -->\n${body}`,
			)
			expect(formatted(`${head}## A\n\n\n<!-- ail owner: a -->\n\n\n${body}`), body).toBe(
				`${head}## A\n\n<!-- ail owner: a -->\n\n${body}`,
			)
		}
		// a comment after the annotation belongs to the heading run, even across a blank line (#743); format writes the run
		// on consecutive lines (heading-block R4) and keeps a blank after the last comment of the run when the source had one
		const region = '<!-- region:begin -->\nx\n<!-- region:end -->\n'
		expect(formatted(`${head}## A\n<!-- ail owner: a -->\n${region}`)).toBe(
			`${head}## A\n\n<!-- ail owner: a -->\n${region}`,
		)
		expect(formatted(`${head}## A\n<!-- ail owner: a -->\n<!-- region:begin -->\n\nx\n<!-- region:end -->\n`)).toBe(
			`${head}## A\n\n<!-- ail owner: a -->\n<!-- region:begin -->\n\nx\n<!-- region:end -->\n`,
		)
		expect(formatted(`${head}## A\n<!-- ail owner: a -->\n\n\n${region}`)).toBe(
			`${head}## A\n\n<!-- ail owner: a -->\n<!-- region:begin -->\nx\n<!-- region:end -->\n`,
		)
		// a section with no body: keep the blank the source had before the next heading, or none (heading-block R2)
		expect(formatted(`${head}## A\n<!-- ail owner: a -->\n## B\n`)).toBe(`${head}## A\n\n<!-- ail owner: a -->\n## B\n`)
		expect(formatted(`${head}## A\n<!-- ail owner: a -->\n\n\n## B\n`)).toBe(
			`${head}## A\n\n<!-- ail owner: a -->\n\n## B\n`,
		)
		// a loose list item's annotation after a comment keeps the blank line after that comment (R42)
		expect(formatted(`${head}## A\n\n- one\n  <!-- y -->\n\n  <!-- ail owner: one -->\n`)).toBe(
			`${head}## A\n\n- one\n  <!-- y -->\n\n  <!-- ail owner: one -->\n`,
		)
		// a setext heading takes its blank line after its underline
		expect(formatted(`${head}A\n---\n<!-- ail owner: a -->\n`)).toBe(`${head}A\n---\n\n<!-- ail owner: a -->\n`)
		// a loose list item's annotation loses the blank line before it, and a paragraph's keeps none
		expect(formatted(`${head}## A\n\n- one\n\n  <!-- ail owner: one -->\n- two\n`)).toBe(
			`${head}## A\n\n- one\n  <!-- ail owner: one -->\n- two\n`,
		)
		expect(formatted(`${head}Step.\n<!-- ail owner: s -->\n`)).toBe(`${head}Step.\n<!-- ail owner: s -->\n`)
		// the end of the file: one newline, no blank line
		expect(formatted(`${head}## A\nBody.\n\n\n`)).toBe(`${head}## A\nBody.\n`)
		expect(formatted(`${head}## A\nBody.`)).toBe(`${head}## A\nBody.\n`)
		// a blank line anywhere else is not touched
		expect(formatted(`${head}## A\nOne.\n\n\n\nTwo.\n`)).toBe(`${head}## A\nOne.\n\n\n\nTwo.\n`)
	})

	it('E5: whitespace-only lines at the end of the file go, leaving one newline (R32)', () => {
		expect(formatted(`${head}## A\nBody.\n  \n\t\n \n`)).toBe(`${head}## A\nBody.\n`)
		expect(formatted(`${head}## A\n<!-- ail owner: a -->\n  \n`)).toBe(`${head}## A\n\n<!-- ail owner: a -->\n`)
		// trailing spaces on a line with text are the Markdown formatter's
		expect(formatted(`${head}## A\nBody.  \n`)).toBe(`${head}## A\nBody.  \n`)
	})

	it('heading-block: after the last comment, keep the blank the source had or none, whichever comment comes last', () => {
		expect(formatted(`${head}## Tone\n<!-- ail owner: tone -->\nBe brief.\n`)).toBe(
			`${head}## Tone\n\n<!-- ail owner: tone -->\nBe brief.\n`,
		)
		expect(formatted(`${head}## Tone\n<!-- ail owner: tone -->\n\nBe brief.\n`)).toBe(
			`${head}## Tone\n\n<!-- ail owner: tone -->\n\nBe brief.\n`,
		)
		expect(formatted(`${head}## A\n<!-- ail owner: a -->\n<!-- toc -->\nBody\n`)).toBe(
			`${head}## A\n\n<!-- ail owner: a -->\n<!-- toc -->\nBody\n`,
		)
		expect(formatted(`${head}## A\n<!-- toc -->\n<!-- ail owner: a -->\nBody\n`)).toBe(
			`${head}## A\n\n<!-- toc -->\n<!-- ail owner: a -->\nBody\n`,
		)
		expect(formatted(`${head}## A\n<!-- ail owner: a -->\n\n<!-- toc -->\nBody\n`)).toBe(
			`${head}## A\n\n<!-- ail owner: a -->\n<!-- toc -->\nBody\n`,
		)
	})

	it('E6: every other line comes out as it went in, a criterion marker included', () => {
		const body = '* **C1** x\n-   **C2.**  y\n\nSome   wording,  as  written.  \n| a | b |\n|-|-|\n'
		expect(formatted(`${head}## A\n<!-- ail owner: a -->\n\n${body}`)).toBe(
			`${head}## A\n\n<!-- ail owner: a -->\n\n${body}`,
		)
		expect(formatted(`${head}## A\n<!--ail owner: a-->\n\n${body}`)).toBe(
			`${head}## A\n\n<!-- ail owner: a -->\n\n${body}`,
		)
	})

	it("E7: a paragraph's annotation stays right after it, a list item's on its own line at the item's end, indented to its text", () => {
		expect(formatted(`${head}## A\n<!-- ail owner: a -->\n\nStep one.\n<!--ail depends: #a; owner: one-->\n`)).toBe(
			`${head}## A\n\n<!-- ail owner: a -->\n\nStep one.\n<!-- ail depends: #a; owner: one -->\n`,
		)
		expect(
			formatted(
				`${head}## A\n\n1.  First.\n      <!-- ail owner: first -->\n- x\n    - nested\n      more\n        <!-- ail owner: nested -->\n`,
			),
		).toBe(
			`${head}## A\n\n1.  First.\n    <!-- ail owner: first -->\n- x\n    - nested\n      more\n      <!-- ail owner: nested -->\n`,
		)
	})

	it('E7: a tab-indented line is no list item to the parser, so format indents no annotation to it', () => {
		const text = `${head}## A\n\n- x\n\t- tabbed\n  <!-- ail owner: x -->\n`
		expect(formatted(text)).toBe(text)
	})

	it('E8: a comment that is not an annotation is left byte for byte, and an annotation with text after it keeps its element as written', () => {
		const others = `${head}## A\n\n<!-- ail owner: a -->\n\n<!--  toc: false -->\n<!-- owner: untagged -->\n<!-- ail not an annotation -->\nText.\n`
		// blank lines between a heading's comments collapse, so the run is consecutive (heading-block R4)
		expect(formatted(others)).toBe(
			`${head}## A\n\n<!-- ail owner: a -->\n<!--  toc: false -->\n<!-- owner: untagged -->\n<!-- ail not an annotation -->\nText.\n`,
		)
		const trailing = `${head}## A\n<!--ail owner: a --> after\n<!--ail depends: #a-->\nBody\n`
		expect(formatted(trailing)).toBe(trailing)
	})

	it("E9: a byte order mark and the lines' own endings are kept; lines format writes take the file's first ending", () => {
		expect(formatted('\uFEFF<!-- ail 1.0 -->\r\n# T\r\n## A\r\n<!--ail owner: a-->\r\nBody\r\n')).toBe(
			'\uFEFF<!-- ail 1.0 -->\r\n\r\n# T\r\n## A\r\n\r\n<!-- ail owner: a -->\r\nBody\r\n',
		)
		// mixed endings: the untouched lines keep theirs, the written ones take the first found
		expect(formatted('<!-- ail 1.0 -->\n\n# T\r\n## A\r\n<!--ail owner: a-->\r\nBody')).toBe(
			'<!-- ail 1.0 -->\n\n# T\r\n## A\r\n\n<!-- ail owner: a -->\nBody\n',
		)
	})

	it('E9: a written line takes \\n when the file has no line ending at all', () => {
		expect(formatted('<!--ail 1.0-->')).toBe('<!-- ail 1.0 -->\n')
	})

	it("E10: formatting twice gives the bytes once gives, the model is unchanged, and so for each of the design's examples", () => {
		// a fragment of the design, which has no opt-in of its own, is read after the opt-in comment, as the reader's tests read it
		const opted = (text: string) => (/^---|<!-- ail \d/.test(text) ? text : `<!-- ail 0.1 -->\n${text}`)
		const inputs = [
			...designExamples().map(({ text }) => opted(text)),
			'Intro.\n<!-- ail 1.0; depends: a.md -->\n# T\n## A\n<!--ail depends: #b-->\n<!-- toc -->\n<!--ail owner: a-->\nText.\n<!--ail owner: p-->\n\n- one\n\n  <!--ail owner: one; sdd.state: induced-->\n## B\n\n<!-- ail owner: b -->\n\n\n',
		]
		for (const input of inputs) {
			const path = input.startsWith('---') ? 'skills/s/SKILL.md' : 'AGENTS.md'
			const once = format(input, path)
			expect(once.status, input).toMatch(/^(formatted|canonical)$/)
			const text = textOf(once)
			expect(format(text, path), input).toEqual({ status: 'canonical', text })
			// an example that still writes `id` is migrated, so its model changes by that and by nothing else that names a section
			if (/[\s;]id:/.test(input)) {
				const migrated = shape(text, path)
				expect(migrated.problems, input).toEqual([])
				expect(
					migrated.sections.map((section: { id?: string }) => section.id),
					input,
				).toEqual(shape(input, path).sections.map((section: { id?: string }) => section.id))
			} else expect(shape(text, path), input).toEqual(shape(input, path))
		}
	})

	it(`E16: each design example, formatted, is what Prettier ${prettierVersion} writes for it, so Prettier leaves it unchanged`, () => {
		const examples = designExamples()
		const runs = prettierRuns.filter(({ name }) => name.startsWith('design: '))
		expect(runs.map(({ name }) => name)).toEqual(examples.map(({ section }) => `design: ${section}`))
		examples.forEach(({ text }, index) => {
			const input = /^---|<!-- ail \d/.test(text) ? text : `<!-- ail 0.1 -->\n${text}`
			expect(runs[index]?.input, 'the recorded run is of this example').toBe(input)
			const once = format(input, input.startsWith('---') ? 'skills/s/SKILL.md' : 'AGENTS.md')
			expect(textOf(once), input).toBe(runs[index]?.prettierOfFormatted)
		})
	})

	it(`E17: Prettier ${prettierVersion} keeps a canonical file canonical, and leaves format's output of its own output unchanged`, () => {
		expect(prettierRuns.map(({ name }) => name)).toEqual(
			expect.arrayContaining([
				'an annotation directly before the next heading (R22)',
				"text before the file's comment (R23)",
				'an annotation directly followed by a comment that is not an annotation (R42)',
				'a managed region opened right after an annotation (R42)',
			]),
		)
		for (const run of prettierRuns) {
			const path = run.input.startsWith('---') ? 'skills/s/SKILL.md' : 'AGENTS.md'
			// the recorded run is still of what format writes
			expect(textOf(format(run.input, path)), run.name).toBe(run.formatted)
			expect(format(run.formatted, path), run.name).toEqual({ status: 'canonical', text: run.formatted })
			// (a) Prettier's output of the canonical file is still canonical, so `--check` passes after Prettier
			expect(format(run.prettierOfFormatted, path), run.name).toEqual({
				status: 'canonical',
				text: run.prettierOfFormatted,
			})
			// (b) formatting what Prettier wrote gives a file Prettier leaves unchanged
			expect(textOf(format(run.prettier, path)), run.name).toBe(run.prettierOfFormattedPrettier)
		}
		// Prettier's blank line inside a managed region is the author's content: format leaves it, and (a) holds there
		const region = prettierRuns.find(({ name }) => name.startsWith('a managed region')) as (typeof prettierRuns)[number]
		expect(region.prettierOfFormatted).not.toBe(region.formatted)
		expect(region.prettierOfFormatted).toContain('<!-- BEGIN managed -->\n\nText.')
	})

	it('E11: a file that does not opt in, or declares only the untagged form, is not opted in', () => {
		expect(format('# Plain\n\n## A\n<!--ail owner: a-->\n')).toEqual({ status: 'not-opted-in' })
		expect(format('<!-- instruction-lang: 1.0 -->\n# T\n## A\n<!-- owner: a -->\n')).toEqual({ status: 'not-opted-in' })
		expect(format('---\nmetadata:\n  instruction-lang: "1.0"\n---\n# S\n', 'skills/s/SKILL.md')).toEqual({
			status: 'not-opted-in',
		})
	})
})

describe('refused files', () => {
	const refused = (text: string, path?: string) => {
		const result = format(text, path)
		return result.status === 'refused' ? result.problems.map((problem) => problem.code) : result.status
	}

	it('E12: a duplicate id, an unresolved edge, a skipped tagged comment, or a repeated key refuses the file, with its problems', () => {
		expect(refused(`${head}## **S1** A\n## **S1** B\n`)).toEqual(['duplicate-id'])
		expect(refused(`${head}## A\n<!-- ail owner: a; depends: #nope -->\n`)).toEqual(['unresolved-edge'])
		expect(refused(`${head}## A\n<!-- ail owner: a -->\n\nBody.\n\n<!-- ail depends: #a -->\n`)).toEqual([
			'unplaced-annotation',
		])
		expect(refused(`${head}## A\n<!-- ail owner: a; oops -->\n`)).toEqual(['malformed-annotation'])
		expect(
			refused('---\nmetadata:\n  ail: "1.0"\n---\n<!-- ail depends: x.md -->\n# S\n', 'skills/s/SKILL.md'),
		).toEqual(['unplaced-annotation'])
		expect(refused(`${head}## A\n<!-- ail owner: a -->\n<!-- ail owner: a -->\n`)).toEqual(['repeated-key'])
		expect(refused('<!-- ail 1.0 -->\n<!-- ail 2.0 -->\n# T\n')).toContain('conflicting-annotation')
		// an edge to another file is resolved through the lookup, as the check resolves it
		const other = `${head}## A\n\n<!-- ail depends: x.md#y; owner: a -->\n`
		expect(formatInstructionFile(other, 'AGENTS.md', () => undefined)).toMatchObject({ status: 'refused' })
		// ...and a file the lookup finds, with that id, does not refuse it
		const found = formatInstructionFile(other, 'AGENTS.md', (target) => {
			const model = parseInstructionFile('<!-- ail 1.0 -->\n\n# X\n\n## Y\n', target)
			return model ? { model } : undefined
		})
		expect(found).toEqual({ status: 'canonical', text: other })
		// the problems are given as the check gives them
		const result = format(`${head}## **S1** A\n\n## **S1** B\n`)
		expect(result).toMatchObject({
			status: 'refused',
			problems: [{ severity: 'error', code: 'duplicate-id', line: 7, section: 2 }],
		})
		// an invalid id is an error the check fails on, so it refuses the file too (K2)
		expect(refused(`${head}## A\n<!--ail plugin: 1a-->\n`)).toEqual(['invalid-id'])
		// a malformed tagged comment is not a skipped tagged comment: kept byte for byte, the file not refused (R30)
		expect(format(`${head}## A\n<!-- ail id -->\n`)).toEqual({
			status: 'canonical',
			text: `${head}## A\n<!-- ail id -->\n`,
		})
	})

	it('E15: text between an element and its last annotation refuses the file, so its annotations are never rewritten', () => {
		for (const text of [
			`${head}## A\n<!-- ail owner: a -->\n\n- item\n  <!--ail owner: i-->\n  more\n  <!--ail depends: #a-->\n`,
			`${head}## A\n<!-- ail owner: a -->\n\n- item\n  <!--ail depends: #a-->\n  more\n  <!--ail owner: i-->\n`,
		])
			expect(refused(text)).toEqual(['unplaced-annotation'])
	})

	it('E13: a file on the deprecated version 1.0 is formatted with the version it declares', () => {
		expect(formatInstructionFile('<!-- ail 1.0 -->\n# T\n', 'AGENTS.md')).toMatchObject({
			status: 'formatted',
			text: '<!-- ail 1.0 -->\n\n# T\n',
		})
	})

	it('E13: a canonical file answers canonical with its own text, a changed one formatted, the same each time', () => {
		const canonical = `${head}## A\n\n<!-- ail owner: a -->\n\nBody.\n`
		expect(format(canonical)).toEqual({ status: 'canonical', text: canonical })
		const loose = `${head}## A\n<!--ail owner: a-->\nBody.\n`
		const tight = `${head}## A\n\n<!-- ail owner: a -->\nBody.\n`
		expect(format(loose)).toEqual({ status: 'formatted', text: tight })
		expect(format(tight)).toEqual({ status: 'canonical', text: tight })
		expect(format(loose)).toEqual(format(loose))
	})

	it('E14: a rendering that would change the model is refused as unsafe-format', () => {
		// moving the file annotation from between a paragraph and `---` would make the paragraph a setext heading
		const text = 'Intro\n<!-- ail 1.0 -->\n---\n# T\n'
		expect(parseInstructionFile(text, 'AGENTS.md')?.sections.map((section) => section.heading)).toEqual(['T'])
		expect(format(text)).toMatchObject({
			status: 'refused',
			problems: [{ severity: 'error', code: 'unsafe-format', line: 1 }],
		})
	})
})

describe('asset targets (instruction-format#K2)', () => {
	it('E12: refuses a file that names an asset the lookup of assets does not find', () => {
		const text = '<!-- ail 1.0; depends: asset:x.md -->\n# T\n'
		const given = (held: boolean) => formatInstructionFile(text, 'AGENTS.md', undefined, () => held)
		expect(given(false)).toMatchObject({ status: 'refused', problems: [{ code: 'unresolved-edge' }] })
		expect(given(true).status).not.toBe('refused')
		expect(format(text).status).not.toBe('refused')
	})
})

describe('a comment that writes from before seal', () => {
	it('is reordered, not refused', () => {
		const text = '<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail from: me; seal: 00000000 -->\n\n(approved)\n\nx\n'
		expect(formatInstructionFile(text, 'AGENTS.md')).toEqual({
			status: 'formatted',
			text: text.replace('from: me; seal: 00000000', 'seal: 00000000; from: me'),
		})
	})
})
