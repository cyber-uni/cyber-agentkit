import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { withoutDeclarations } from '../instruction-language/declaration-text.js'
import { backtickedNames, loadsIn, withoutFences } from '../references/reference-loads.js'
import { isExternal, linkTargets } from './skill-text.js'

/**
 * What a named reference that does not opt in reaches (R178): the files its Markdown links name, resolved against the
 * reference's own folder, what those link in turn, and every reference any of their texts loads by name. The skill
 * folder bounds nothing here, since a reference lives in a plugin's or a tier's folder; a link to a missing file or a
 * folder reaches nothing.
 */
export type ReferenceReach = {
	/** The files reached, each by its path relative to the reference's folder, with its text. */
	files: { path: string; text: string }[]
	/** The names of the references any text of the walk loads. */
	names: string[]
}

const isFile = (path: string) => existsSync(path) && statSync(path).isFile()
const isMarkdownFile = (path: string) => /\.mdx?$/i.test(path)

const unescaped = (target: string) => {
	try {
		return decodeURIComponent(target)
	} catch {
		return target
	}
}

/** Walks the links and loads of `text`, a named reference's content, whose own folder is `folder`. */
export function walkReference(text: string, folder: string | undefined, declared: Set<string>): ReferenceReach {
	const names = new Set<string>()
	const files = new Map<string, string>()
	const queue = [{ text, from: folder }]
	while (queue.length) {
		const next = queue.shift() as { text: string; from: string | undefined }
		const bare = withoutFences(next.text)
		for (const name of loadsIn(bare).names) names.add(name)
		for (const name of backtickedNames(bare)) if (declared.has(name)) names.add(name)
		const from = next.from
		if (from === undefined) continue
		for (const target of linkTargets(next.text)) {
			if (isExternal(target)) continue
			const path = resolve(from, unescaped(target.split('#')[0] as string))
			if (files.has(path) || !isFile(path)) continue
			const raw = readFileSync(path, 'utf8')
			// A declaration of a short key is no input, and names nothing the file reaches (skill-design/test R253).
			const content = isMarkdownFile(path) ? withoutDeclarations(raw) : raw
			files.set(path, content)
			if (isMarkdownFile(path)) queue.push({ text: content, from: dirname(path) })
		}
	}
	return {
		files: [...files]
			.map(([path, content]) => ({
				path: relative(folder as string, path)
					.split('\\')
					.join('/'),
				text: content,
			}))
			.sort((a, b) => a.path.localeCompare(b.path)),
		names: [...names].sort(),
	}
}
