import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'

interface Section {
	pattern: string
	properties: Record<string, string>
}

/**
 * The indentation `.editorconfig` gives a file: `'\t'`, a run of spaces, or `undefined` when no section that matches
 * the file sets one. It reads every `.editorconfig` from the file's folder up to the one marked `root = true`, the
 * nearer file and the later section winning.
 */
export function editorconfigIndent(path: string): string | undefined {
	const found: { dir: string; sections: Section[] }[] = []
	for (let dir = dirname(path); ; dir = dirname(dir)) {
		const file = join(dir, '.editorconfig')
		if (existsSync(file)) {
			const parsed = parseEditorconfig(readFileSync(file, 'utf8'))
			found.unshift({ dir, sections: parsed.sections })
			if (parsed.root) break
		}
		if (dirname(dir) === dir) break
	}
	const properties: Record<string, string> = {}
	for (const { dir, sections } of found) {
		const target = relative(dir, path).split(sep).join('/')
		for (const section of sections) if (matches(section.pattern, target)) Object.assign(properties, section.properties)
	}
	const style = properties['indent_style']
	const size = properties['indent_size']
	if (style === 'tab' || (style === undefined && size === 'tab')) return '\t'
	const width = Number(size === 'tab' ? properties['tab_width'] : size)
	if (style === 'space') return ' '.repeat(Number.isInteger(width) && width > 0 ? width : 2)
	if (style === undefined && Number.isInteger(width) && width > 0) return ' '.repeat(width)
	return undefined
}

function parseEditorconfig(text: string): { root: boolean; sections: Section[] } {
	let root = false
	const sections: Section[] = []
	let current: Section | undefined
	for (const raw of text.split(/\r?\n/)) {
		const line = raw.trim()
		if (!line || line.startsWith('#') || line.startsWith(';')) continue
		const header = /^\[(.*)\]$/.exec(line)
		if (header) {
			current = { pattern: header[1] as string, properties: {} }
			sections.push(current)
			continue
		}
		const pair = /^([^=:]+)[=:](.*)$/.exec(line)
		if (!pair) continue
		const key = (pair[1] as string).trim().toLowerCase()
		const value = (pair[2] as string).trim().toLowerCase()
		if (current) current.properties[key] = value
		else if (key === 'root') root = value === 'true'
	}
	return { root, sections }
}

/** Whether an EditorConfig section glob matches `target`, a `/`-separated path relative to the `.editorconfig`. */
function matches(pattern: string, target: string): boolean {
	const anchored = pattern.includes('/')
	const source = globSource(pattern.replace(/^\//, ''))
	return new RegExp(anchored ? `^${source}$` : `^(?:.*/)?${source}$`).test(target)
}

function globSource(glob: string): string {
	let out = ''
	let braces = 0
	for (let index = 0; index < glob.length; index++) {
		const char = glob[index] as string
		if (char === '*') {
			if (glob[index + 1] === '*') {
				if (glob[index + 2] === '/') {
					out += '(?:.*/)?'
					index += 2
				} else {
					out += '.*'
					index += 1
				}
			} else out += '[^/]*'
		} else if (char === '?') out += '[^/]'
		else if (char === '{') {
			braces++
			out += '(?:'
		} else if (char === '}' && braces) {
			braces--
			out += ')'
		} else if (char === ',' && braces) out += '|'
		else if (char === '[' && glob.indexOf(']', index) > index) {
			const end = glob.indexOf(']', index)
			out += `[${glob
				.slice(index + 1, end)
				.replace(/^!/, '^')
				.replace(/\\/g, '\\\\')}]`
			index = end
		} else out += char.replace(/[.+^$()|[\]\\]/g, '\\$&')
	}
	return out + ')'.repeat(braces)
}
