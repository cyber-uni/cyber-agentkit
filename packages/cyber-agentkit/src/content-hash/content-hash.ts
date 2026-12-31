// The recipe, with its test cases, is the site page `concepts/content-hash`. A change to what any input hashes
// to makes every value a caller recorded stale. This module imports only Node's own, so a skill can bundle it.
import { createHash } from 'node:crypto'
import { lstatSync, readdirSync, readFileSync, readlinkSync, statSync } from 'node:fs'
import { sep } from 'node:path'

/** A hash and the recipe it was made by, so a reader recomputes the same kind. */
export type ContentHash = {
	kind: 'file' | 'folder'
	/** The SHA-256, as 64 lowercase hex digits. */
	hash: string
}

/** git's test: a NUL byte this early makes a file binary. */
const binaryProbe = 8000

const sha256 = (data: Uint8Array) => createHash('sha256').update(data).digest('hex')

/** The bytes with each CRLF read as LF, or the bytes as they are for a binary file. */
function lineEndingsAsLf(bytes: Buffer): Buffer {
	if (bytes.subarray(0, binaryProbe).includes(0)) return bytes
	const kept: Buffer[] = []
	let from = 0
	for (let at = bytes.indexOf('\r\n'); at >= 0; at = bytes.indexOf('\r\n', at + 2)) {
		kept.push(bytes.subarray(from, at))
		from = at + 1
	}
	if (!kept.length) return bytes
	kept.push(bytes.subarray(from))
	return Buffer.concat(kept)
}

const fileHash = (bytes: Uint8Array) =>
	sha256(lineEndingsAsLf(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)))

// A pipe would make the read wait for a writer, so only a regular file is read.
function readRegularFile(path: string | Buffer): Buffer {
	if (!statSync(path).isFile()) throw new Error(`not a file: ${path.toString()}`)
	return readFileSync(path)
}

/** The hash of a file that holds these bytes. */
export function hashFileContent(bytes: Uint8Array): ContentHash {
	return { kind: 'file', hash: fileHash(bytes) }
}

/** The hash of the file at `path`, following a symbolic link. Throws when it cannot be read. */
export function hashFile(path: string): ContentHash {
	return hashFileContent(readRegularFile(path))
}

type Entry = { path: Buffer; hash: string }

// Names stay bytes throughout: a name that is not UTF-8 does not survive a round trip through a string.
function entriesUnder(folder: Buffer, prefix: Buffer, found: Entry[]): Entry[] {
	for (const name of readdirSync(folder, { encoding: 'buffer' })) {
		if (name.toString() === '.git') continue
		const full = Buffer.concat([folder, Buffer.from(sep), name])
		const path = Buffer.concat([prefix, name])
		const stats = lstatSync(full)
		if (stats.isDirectory()) entriesUnder(full, Buffer.concat([path, Buffer.from('/')]), found)
		else if (stats.isSymbolicLink()) found.push({ path, hash: sha256(linkTarget(full)) })
		else found.push({ path, hash: fileHash(readRegularFile(full)) })
	}
	return found
}

// The text git stores for the link. Windows gives it back with its own separator.
function linkTarget(path: Buffer): Buffer {
	const target = readlinkSync(path, { encoding: 'buffer' })
	return sep === '\\' ? Buffer.from(target.toString().replaceAll('\\', '/')) : target
}

/**
 * The hash of every file under the folder at `path`, by its path and content. Throws when any of them cannot
 * be read, rather than hash what is left.
 */
export function hashFolder(path: string): ContentHash {
	const entries = entriesUnder(Buffer.from(path), Buffer.alloc(0), [])
	const hash = createHash('sha256')
	for (const entry of entries.sort((a, b) => Buffer.compare(a.path, b.path))) {
		hash.update(entry.path).update(`\0${entry.hash}\n`)
	}
	return { kind: 'folder', hash: hash.digest('hex') }
}
