import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { languageKeys } from './annotations.js'
import { declarationWords } from './declaration-keys.js'
import { explainInstructionWord, helpUrls, instructionProblemUrl } from './keyword-help.js'
import { headingAnchor } from './section-address.js'
import { statementStates } from './states.js'

/** What is said of the word at the first `word`, from its first character and from its end. */
function help(text: string, word: string) {
	const at = text.indexOf(word)
	const found = explainInstructionWord(text, 'AGENTS.md', at)
	expect(explainInstructionWord(text, 'AGENTS.md', at + word.length)).toEqual(found)
	if (found) expect(text.slice(found.start, found.end)).toBe(word)
	return found
}

describe('every word the reader accepts has help', () => {
	it.each(Object.keys(languageKeys))('the key `%s` in a comment', (key) => {
		expect(help(`<!-- ail 0.1 -->\n\n# T\n\n<!-- ail ${key}: a.md -->\n`, key)?.text).toMatch(/\.$/)
	})

	it.each(declarationWords)('`%s.` in the comment that opts the file in', (word) => {
		expect(help(`<!-- ail 0.1; ${word}.a: a.md -->\n`, `${word}.a`)?.text).toMatch(/\.$/)
	})

	it.each(statementStates)('the state `(%s)`, on a rule and on a section', (state) => {
		const rule = help(`<!-- ail 0.1 -->\n\n# T\n\n- **R1** (${state}) One.\n`, `(${state})`)
		expect(rule?.text).toMatch(/\.$/)
		expect(help(`<!-- ail 0.1 -->\n\n# T\n\n(${state})\n\nText.\n`, `(${state})`)?.text).toBe(rule?.text)
	})

	it('each key under `metadata` that the source reads', () => {
		const folder = fileURLToPath(new URL('.', import.meta.url))
		const read = new Set(
			readdirSync(folder)
				.filter((file) => file.endsWith('.ts') && !/\.(?:test|fixture)\.ts$/.test(file))
				.flatMap((file) => [...readFileSync(`${folder}/${file}`, 'utf8').matchAll(/(['"])(ail\.[a-z]+)\1/g)])
				.map(([, , key]) => key as string),
		)
		const keys = ['ail', ...read, ...declarationWords.map((word) => `ail.${word}.a`)]
		expect(keys).toEqual(expect.arrayContaining(['ail.depends', 'ail.extends', 'ail.qualifiers']))
		for (const key of keys) {
			const version = key === 'ail' ? '' : '  ail: "0.1"\n'
			const text = `---\nname: x\nmetadata:\n${version}  ${key}: "0.1"\n---\n\n# T\n`
			const at = text.indexOf(`${key}: "0.1"`, text.indexOf(version) + version.length)
			const found = explainInstructionWord(text, 'a.md', at)
			expect({ key, found: found && text.slice(found.start, found.end) }).toEqual({ key, found: key })
		}
	})
})

describe('explainInstructionWord', () => {
	it('explains the version, in a comment and in front matter', () => {
		expect(help('<!-- ail 0.1 -->\n', '0.1')?.text).toContain('opts the file in')
		expect(help('---\nmetadata:\n  ail: "0.1"\n---\n', '"0.1"')?.text).toContain('opts the file in')
	})

	it("says whose a tool's key is, and of its `from` how it relates to the one of AIL, and no more", () => {
		const text =
			'<!-- ail 0.1 -->\n\n# T\n\n- **R1** One.\n  <!-- ail sdd.from: R5; sdd.decided-by: x; imports.a: b -->\n'
		expect(help(text, 'sdd.from')?.text).toBe(
			"A key of the tool `sdd`, which says what it means. AIL keeps it and does not read it. Where a state came from goes in AIL's own `from`, which the check looks for. Ids written here are followed only by a command given `--cites sdd.from`.",
		)
		expect(help(text, 'sdd.decided-by')?.text).toBe(
			'A key of the tool `sdd`, which says what it means. AIL keeps it and does not read it, so it stands in for no key of AIL, such as `from`.',
		)
		// Only the comment that opts the file in declares a short key.
		expect(help(text, 'imports.a')?.text).toContain('A key of the tool `imports`')
		const front = '---\nmetadata:\n  ail: "0.1"\n  sdd.from: R5\n---\n'
		expect(help(front, 'sdd.from')?.text).toContain('A key of the tool `sdd`')
	})

	it('explains the state alone beside qualifiers', () => {
		const text =
			'---\nmetadata:\n  ail: "0.1"\n  ail.qualifiers: sdd.grade\n---\n\n# T\n\n- **R1** (decided, beta) One.\n'
		const found = explainInstructionWord(text, 'a.md', text.indexOf('decided'))
		expect(found && text.slice(found.start, found.end)).toBe('decided')
	})

	it.each([
		['a key AIL does not know', '<!-- ail 0.1 -->\n\n# T\n\n<!-- ail depnds: a.md -->\n', 'depnds'],
		['a value', '<!-- ail 0.1; depends: seal -->\n', 'seal'],
		['a key in code', '<!-- ail 0.1 -->\n\n```\n<!-- ail seal: a -->\n```\n', 'seal'],
		['a key that has no effect in front matter', '---\nmetadata:\n  ail: "0.1"\n  ail.seal: x\n---\n', 'ail.seal'],
		['a key outside `metadata`', '---\nail.depends: x\nmetadata:\n  ail: "0.1"\n---\n', 'ail.depends'],
		['a file that does not opt in', '# T\n\n<!-- ail seal: a -->\n', 'seal'],
	])('says nothing of %s', (_, text, word) => {
		expect(help(text, word)).toBeUndefined()
	})
})

it('links only to sections the documentation has', () => {
	const site = 'https://cyber-uni.github.io/cyber-agentkit/'
	const docs = new URL('../../docs/', import.meta.url)
	for (const url of helpUrls()) {
		expect(url.startsWith(site)).toBe(true)
		const [page = '', anchor = ''] = url.slice(site.length).split('/#')
		const text = readFileSync(new URL(`${page}.md`, docs), 'utf8').replace(/^```[\s\S]*?^```/gm, '')
		const anchors = [...text.matchAll(/^#{2,6} (.+)$/gm)].map(([, heading]) =>
			headingAnchor((heading as string).replace(/[`*]/g, '')),
		)
		expect({ url, anchors }).toEqual({ url, anchors: expect.arrayContaining([anchor]) })
	}
})

it('links the problems about a missing source and a missing seal, and no unknown code', () => {
	expect(instructionProblemUrl('unrecorded-source')).toContain('#states')
	expect(instructionProblemUrl('unsealed-section')).toContain('#states')
	expect(instructionProblemUrl('toString')).toBeUndefined()
})
