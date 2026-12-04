import {
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	symlinkSync,
	writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import { writeJsonFile } from './write-json-file.js'

const value = { name: 'x', criteria: ['C1', 'C2', 'C3'] }
const tabbed = '{\n\t"name": "x",\n\t"criteria": [\n\t\t"C1",\n\t\t"C2",\n\t\t"C3"\n\t]\n}\n'

/** A temporary repository root: a folder holding `.git`, so the formatter search stops there. */
function repo(files: Record<string, string> = {}): string {
	const root = mkdtempSync(join(tmpdir(), 'write-json-'))
	mkdirSync(join(root, '.git'))
	for (const [name, text] of Object.entries(files)) {
		mkdirSync(join(root, name, '..'), { recursive: true })
		writeFileSync(join(root, name), text)
	}
	return root
}

/** Installs a stand-in formatter in the repository's `node_modules/.bin`: a shell script with `body`. */
function fakeFormatter(root: string, name: string, body: string): void {
	const bin = join(root, 'node_modules', '.bin')
	mkdirSync(bin, { recursive: true })
	writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`)
	chmodSync(join(bin, name), 0o755)
}

function collect(): { onWarning: (message: string) => void; messages: string[] } {
	const messages: string[] = []
	return { onWarning: (message) => messages.push(message), messages }
}

describe('writeJsonFile with no formatter configured', () => {
	it('writes with tabs and ends with a newline', () => {
		const root = repo()
		const result = writeJsonFile(join(root, 'evals', 'expected.json'), value)
		expect(readFileSync(join(root, 'evals', 'expected.json'), 'utf8')).toBe(tabbed)
		expect(result).toEqual({ path: join(root, 'evals', 'expected.json'), formatter: undefined, warnings: [] })
	})

	it('uses the indentation .editorconfig gives JSON files', () => {
		const root = repo({
			'.editorconfig':
				'root = true\n\n[*]\nindent_style = tab\n\n[*.{json,yaml}]\nindent_style = space\nindent_size = 2\n',
		})
		writeJsonFile(join(root, 'a', 'b.json'), { list: [1] })
		expect(readFileSync(join(root, 'a', 'b.json'), 'utf8')).toBe('{\n  "list": [\n    1\n  ]\n}\n')
	})

	it('lets a nearer .editorconfig override the one above it', () => {
		const root = repo({
			'.editorconfig': 'root = true\n[*]\nindent_style = space\nindent_size = 4\n',
			'sub/.editorconfig': '[*.json]\nindent_style = tab\n',
		})
		writeJsonFile(join(root, 'top.json'), { a: 1 })
		writeJsonFile(join(root, 'sub', 'low.json'), { a: 1 })
		expect(readFileSync(join(root, 'top.json'), 'utf8')).toBe('{\n    "a": 1\n}\n')
		expect(readFileSync(join(root, 'sub', 'low.json'), 'utf8')).toBe('{\n\t"a": 1\n}\n')
	})

	it('ignores an .editorconfig section that does not match the file', () => {
		const root = repo({ '.editorconfig': 'root = true\n[*.md]\nindent_style = space\nindent_size = 2\n' })
		writeJsonFile(join(root, 'a.json'), value)
		expect(readFileSync(join(root, 'a.json'), 'utf8')).toBe(tabbed)
	})

	it('throws when the value has no JSON form', () => {
		expect(() => writeJsonFile(join(repo(), 'a.json'), undefined)).toThrow(TypeError)
	})
})

describe('writeJsonFile with a formatter configured', () => {
	it('runs the configured formatter on the file, from the folder of its configuration', () => {
		const root = repo({ 'biome.json': '{}' })
		fakeFormatter(root, 'biome', `echo "$PWD|$*" > ran.txt\nprintf '{"formatted": true}\\n' > "$4"`)
		const { onWarning, messages } = collect()
		const result = writeJsonFile(join(root, 'evals', 'expected.json'), value, { onWarning })
		expect(result.formatter).toBe('biome')
		expect(messages).toEqual([])
		expect(readFileSync(join(root, 'evals', 'expected.json'), 'utf8')).toBe('{"formatted": true}\n')
		expect(readFileSync(join(root, 'ran.txt'), 'utf8')).toBe(
			`${realpathSync(root)}|format --write --no-errors-on-unmatched evals/expected.json\n`,
		)
	})

	it.each([
		['prettier', '.prettierrc.json', '--write a.json'],
		['dprint', 'dprint.json', 'fmt --allow-no-files a.json'],
	])('runs %s when %s configures it', (formatter, config, args) => {
		const root = repo({ [config]: '{}' })
		fakeFormatter(root, formatter, `echo "$*" > args.txt`)
		const result = writeJsonFile(join(root, 'a.json'), value, collect())
		expect(result.formatter).toBe(formatter)
		expect(readFileSync(join(root, 'args.txt'), 'utf8')).toBe(`${args}\n`)
	})

	it('takes a package.json prettier key as a Prettier configuration', () => {
		const root = repo({ 'package.json': '{"name": "x", "prettier": {}}' })
		fakeFormatter(root, 'prettier', 'exit 0')
		expect(writeJsonFile(join(root, 'a.json'), value, collect()).formatter).toBe('prettier')
	})

	it('takes the nearest configuration', () => {
		const root = repo({ 'biome.json': '{}', 'sub/.prettierrc': '{}' })
		fakeFormatter(root, 'prettier', 'exit 0')
		fakeFormatter(root, 'biome', 'exit 0')
		expect(writeJsonFile(join(root, 'sub', 'a.json'), value, collect()).formatter).toBe('prettier')
		expect(writeJsonFile(join(root, 'a.json'), value, collect()).formatter).toBe('biome')
	})

	it('does not look above the repository root', () => {
		const outer = mkdtempSync(join(tmpdir(), 'write-json-outer-'))
		writeFileSync(join(outer, 'biome.json'), '{}')
		mkdirSync(join(outer, 'repo', '.git'), { recursive: true })
		const result = writeJsonFile(join(outer, 'repo', 'a.json'), value, collect())
		expect(result.formatter).toBeUndefined()
		expect(readFileSync(join(outer, 'repo', 'a.json'), 'utf8')).toBe(tabbed)
	})

	it('writes unformatted and warns when the formatter is configured but not installed', () => {
		const root = repo({ 'dprint.json': '{}' })
		const { onWarning, messages } = collect()
		const result = writeJsonFile(join(root, 'a.json'), value, {
			onWarning,
		})
		expect(readFileSync(join(root, 'a.json'), 'utf8')).toBe(tabbed)
		expect(result.formatter).toBeUndefined()
		expect(messages).toEqual([
			`${join(root, 'dprint.json')} configures dprint, which is not installed; ${join(root, 'a.json')} is written unformatted`,
		])
		expect(result.warnings).toEqual(messages)
	})

	it('keeps the unformatted text and warns when the formatter errors', () => {
		const root = repo({ 'biome.json': '{}' })
		fakeFormatter(root, 'biome', `printf 'garbage' > "$4"\necho '× Unexpected token' >&2\nexit 1`)
		const { onWarning, messages } = collect()
		const result = writeJsonFile(join(root, 'a.json'), value, { onWarning })
		expect(readFileSync(join(root, 'a.json'), 'utf8')).toBe(tabbed)
		expect(result.formatter).toBeUndefined()
		expect(messages).toEqual([
			`biome could not format ${join(root, 'a.json')} (× Unexpected token); it is written unformatted`,
		])
	})
})

const biome = resolve(import.meta.dirname, '../../../../node_modules/@biomejs/biome/bin/biome')

describe.runIf(existsSync(biome))('writeJsonFile with Biome', () => {
	function biomeRepo(): string {
		const root = repo({
			'biome.json': JSON.stringify({
				files: { includes: ['**', '!!excluded.json'] },
				formatter: { indentStyle: 'space', indentWidth: 2 },
			}),
		})
		mkdirSync(join(root, 'node_modules', '.bin'), { recursive: true })
		symlinkSync(realpathSync(biome), join(root, 'node_modules', '.bin', 'biome'))
		return root
	}

	it('writes what biome format would, with the repository settings', () => {
		const root = biomeRepo()
		const result = writeJsonFile(join(root, 'expected.json'), value, collect())
		expect(result.formatter).toBe('biome')
		expect(readFileSync(join(root, 'expected.json'), 'utf8')).toBe(
			'{\n  "name": "x",\n  "criteria": ["C1", "C2", "C3"]\n}\n',
		)
	}, 30_000)

	it('leaves a file the configuration excludes as written, without a warning', () => {
		const root = biomeRepo()
		const { onWarning, messages } = collect()
		writeJsonFile(join(root, 'excluded.json'), value, { onWarning })
		expect(readFileSync(join(root, 'excluded.json'), 'utf8')).toBe(tabbed)
		expect(messages).toEqual([])
	}, 30_000)
})
