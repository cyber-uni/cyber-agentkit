import { existsSync, lstatSync, readlinkSync } from 'node:fs'
import { dirname, isAbsolute, join, parse, relative, resolve, sep } from 'node:path'

export type LinkLocation = {
	/** Where a read or a write of the path lands, with every link followed. It need not exist. */
	real: string
	/** The first link on the way that names something that does not exist. */
	dangling: string | undefined
	/** The folders and file of `real` that a link's target names, rather than the path asked for. */
	linked: string[]
	/** A link was followed on the way. */
	followed: boolean
}

/** More links than the operating systems follow in one path, so past it the links loop. */
const maxLinks = 40

const separator = sep === '/' ? '/' : /[\\/]/

/** True when the path is a file, a folder, or a link, whether or not the link leads anywhere. */
export function holds(path: string): boolean {
	try {
		lstatSync(path)
		return true
	} catch {
		return false
	}
}

/**
 * Follows every link in `path` one part at a time, so a dangling link gives its target too, which
 * `realpath` cannot. `undefined` when the links loop.
 */
export function linkLocation(path: string): LinkLocation | undefined {
	const full = resolve(path)
	let real = parse(full).root
	const parts = full.slice(real.length).split(separator)
	let links = 0
	let dangling: string | undefined
	const linked: string[] = []
	/** How many of the leading `parts` a link's target gave. */
	let fromLink = 0
	while (parts.length) {
		const part = parts.shift() as string
		const named = fromLink > 0
		if (named) fromLink--
		if (part === '' || part === '.') continue
		if (part === '..') {
			real = dirname(real)
			continue
		}
		const next = join(real, part)
		if (named) linked.push(next)
		let target: string
		try {
			target = readlinkSync(next)
		} catch {
			// Not a link, or nothing there.
			real = next
			continue
		}
		if (++links > maxLinks) return undefined
		if (!existsSync(next)) dangling ??= next
		if (isAbsolute(target)) {
			real = parse(target).root
			target = target.slice(real.length)
		}
		const given = target.split(separator)
		parts.unshift(...given)
		fromLink += given.length
	}
	// A `..` in a target can leave behind a part it named.
	return { real, dangling, linked: linked.filter((path) => within(path, real)), followed: links > 0 }
}

/** True when `real` is the folder or is below it; both are link locations. */
export function within(folder: string, real: string): boolean {
	const path = relative(folder, real)
	return path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path)
}
