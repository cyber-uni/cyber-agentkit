import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, mkdirSync, mkdtempSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import cases from '../../content-hash-cases.json' with { type: 'json' }
import { hashFile, hashFileContent, hashFolder } from './content-hash.js'

const sha = (data: string | Uint8Array) => createHash('sha256').update(data).digest('hex')

type Entry = { path: string; base64?: string; link?: string }

const made: string[] = []
afterEach(() => {
	for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function folderOf(entries: Record<string, string | Uint8Array>): string {
	const dir = mkdtempSync(join(tmpdir(), 'content-hash-'))
	made.push(dir)
	for (const [path, content] of Object.entries(entries)) write(dir, path, content)
	return dir
}

function write(dir: string, path: string, content: string | Uint8Array) {
	mkdirSync(dirname(join(dir, path)), { recursive: true })
	writeFileSync(join(dir, path), content)
}

const posix = process.platform !== 'win32'
// Root reads a file whatever its mode says.
const enforcesModes = posix && process.getuid?.() !== 0

describe('hashFileContent()', () => {
	it.each(cases.files)('hashes the case "$name"', ({ base64, hash }) => {
		expect(hashFileContent(Buffer.from(base64, 'base64'))).toEqual({ kind: 'file', hash })
	})

	it('is the plain SHA-256 of an LF text file', () => {
		expect(hashFileContent(Buffer.from('a\nb\n')).hash).toBe(sha('a\nb\n'))
	})

	it('takes any Uint8Array, reading only the bytes it views', () => {
		const bytes = new TextEncoder().encode('xxa\r\nxx').subarray(2, 5)
		expect(hashFileContent(bytes).hash).toBe(sha('a\n'))
	})

	it('tells apart binary files that differ only by a CR before an LF', () => {
		expect(hashFileContent(Buffer.from('\0\r\n'))).not.toEqual(hashFileContent(Buffer.from('\0\n')))
	})
})

describe('hashFile()', () => {
	it('hashes a CRLF copy and an LF copy the same', () => {
		const dir = folderOf({ lf: 'a\nb\n', crlf: 'a\r\nb\r\n' })
		expect(hashFile(join(dir, 'crlf'))).toEqual(hashFile(join(dir, 'lf')))
		expect(hashFile(join(dir, 'lf'))).toEqual({ kind: 'file', hash: sha('a\nb\n') })
	})

	it.runIf(posix)('follows a symbolic link it is given', () => {
		const dir = folderOf({ target: 'a\n' })
		symlinkSync('target', join(dir, 'link'))
		expect(hashFile(join(dir, 'link'))).toEqual(hashFile(join(dir, 'target')))
	})

	it('throws on a missing file and on a folder', () => {
		const dir = folderOf({})
		expect(() => hashFile(join(dir, 'none'))).toThrow(/ENOENT/)
		expect(() => hashFile(dir)).toThrow(/not a file/)
	})

	it.runIf(enforcesModes)('throws on a file it cannot read', () => {
		const dir = folderOf({ a: 'a' })
		chmodSync(join(dir, 'a'), 0o000)
		expect(() => hashFile(join(dir, 'a'))).toThrow(/EACCES/)
	})
})

describe('hashFolder()', () => {
	// Creating a symbolic link needs a privilege Windows does not always give.
	const creatable = cases.folders.filter((c) => posix || !c.entries.some((e: Entry) => 'link' in e))

	it.each(creatable)('hashes the case "$name"', ({ entries, hash }) => {
		const dir = folderOf({})
		for (const { path, base64, link } of entries as Entry[]) {
			if (link === undefined) write(dir, path, Buffer.from(base64 as string, 'base64'))
			else symlinkSync(link, join(dir, path))
		}
		expect(hashFolder(dir)).toEqual({ kind: 'folder', hash })
	})

	it('hashes a CRLF copy and an LF copy the same', () => {
		const lf = folderOf({ 'a.txt': 'a\n', 'sub/b.txt': 'b\n' })
		const crlf = folderOf({ 'a.txt': 'a\r\n', 'sub/b.txt': 'b\r\n' })
		expect(hashFolder(crlf)).toEqual(hashFolder(lf))
	})

	it('tells apart binary files that differ only by a CR before an LF', () => {
		expect(hashFolder(folderOf({ a: '\0\r\n' }))).not.toEqual(hashFolder(folderOf({ a: '\0\n' })))
	})

	it('joins the path with "/" on every platform', () => {
		const dir = folderOf({ 'sub/deep/b.txt': 'b\n' })
		expect(hashFolder(dir).hash).toBe(sha(`sub/deep/b.txt\0${sha('b\n')}\n`))
	})

	it('does not depend on the order files were created in', () => {
		const one = folderOf({ a: '1', b: '2', 'c/d': '3' })
		const other = folderOf({ 'c/d': '3', b: '2', a: '1' })
		expect(hashFolder(one)).toEqual(hashFolder(other))
	})

	it.each([
		['renamed', (dir: string) => renameSync(join(dir, 'a'), join(dir, 'z'))],
		['added', (dir: string) => write(dir, 'sub/new', '')],
		['removed', (dir: string) => rmSync(join(dir, 'sub/b'))],
		['edited', (dir: string) => write(dir, 'sub/b', 'B\n')],
	])('changes when a file is %s', (_, change) => {
		const dir = folderOf({ a: 'a\n', 'sub/b': 'b\n' })
		const before = hashFolder(dir)
		change(dir)
		expect(hashFolder(dir)).not.toEqual(before)
	})

	it('includes files git ignores', () => {
		const dir = folderOf({ '.gitignore': 'node_modules\n' })
		const before = hashFolder(dir)
		write(dir, 'node_modules/x/index.js', '')
		expect(hashFolder(dir)).not.toEqual(before)
	})

	it('leaves out every entry named .git, a folder or a file', () => {
		const plain = folderOf({ a: 'a' })
		const repo = folderOf({ a: 'a', '.git/HEAD': 'ref', 'sub/.git': 'gitdir: /elsewhere' })
		expect(hashFolder(repo)).toEqual(hashFolder(plain))
	})

	it('does not count empty folders', () => {
		const dir = folderOf({ a: 'a' })
		const before = hashFolder(dir)
		mkdirSync(join(dir, 'empty/inner'), { recursive: true })
		expect(hashFolder(dir)).toEqual(before)
		expect(hashFolder(folderOf({})).hash).toBe(sha(''))
	})

	it.runIf(posix)('counts a link inside by its target text and does not follow it', () => {
		const outside = folderOf({ target: 'one' })
		const dir = folderOf({})
		symlinkSync(join(outside, 'target'), join(dir, 'link'))
		symlinkSync('missing', join(dir, 'broken'))
		symlinkSync('.', join(dir, 'loop'))
		const before = hashFolder(dir)
		write(outside, 'target', 'two')
		expect(hashFolder(dir)).toEqual(before)
	})

	it.runIf(posix)('hashes a link as a checkout without symbolic links writes it', () => {
		const linked = folderOf({})
		symlinkSync('../AGENTS.md', join(linked, 'CLAUDE.md'))
		expect(hashFolder(linked)).toEqual(hashFolder(folderOf({ 'CLAUDE.md': '../AGENTS.md' })))
	})

	it.runIf(posix)('follows a symbolic link it is given', () => {
		const dir = folderOf({ 'real/a': 'a' })
		symlinkSync('real', join(dir, 'link'))
		expect(hashFolder(join(dir, 'link'))).toEqual(hashFolder(join(dir, 'real')))
	})

	// Only Linux takes a file name that is not UTF-8.
	it.runIf(process.platform === 'linux')('hashes a name that is not UTF-8 by its bytes', () => {
		const dir = folderOf({})
		const name = Buffer.from([0xff])
		writeFileSync(Buffer.concat([Buffer.from(`${dir}/`), name]), 'a')
		expect(hashFolder(dir).hash).toBe(sha(Buffer.concat([name, Buffer.from(`\0${sha('a')}\n`)])))
	})

	it('throws on a missing folder and on a file', () => {
		const dir = folderOf({ a: 'a' })
		expect(() => hashFolder(join(dir, 'none'))).toThrow(/ENOENT/)
		expect(() => hashFolder(join(dir, 'a'))).toThrow(/ENOTDIR/)
	})

	it.runIf(enforcesModes).each(['a', 'sub'])('throws rather than leave out "%s", which it cannot read', (name) => {
		const dir = folderOf({ a: 'a', 'sub/b': 'b' })
		chmodSync(join(dir, name), 0o000)
		try {
			expect(() => hashFolder(dir)).toThrow(/EACCES/)
		} finally {
			chmodSync(join(dir, name), 0o755)
		}
	})

	// A socket or a pipe has no content to hash, and reading a pipe would wait for a writer.
	it.runIf(posix)('throws on an entry that is no file, folder, or link', () => {
		const dir = folderOf({})
		execFileSync('mkfifo', [join(dir, 'pipe')])
		expect(() => hashFolder(dir)).toThrow(/not a file/)
		expect(() => hashFile(join(dir, 'pipe'))).toThrow(/not a file/)
	})
})
