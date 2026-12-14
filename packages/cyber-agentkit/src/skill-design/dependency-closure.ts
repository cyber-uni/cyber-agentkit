import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { InstructionEdge, InstructionModel, InstructionRange } from '../instruction-language/instruction-model.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { isUrl, resolveInstructionEdges } from '../instruction-language/resolve-edges.js'
import type { SkillFiles } from './skill-files.js'
import { leavesFolder } from './skill-text.js'

/**
 * What the edges of an opted-in skill reach (R224 to R227): the sections and files a scope's text depends on, walked
 * across files until nothing new is reached, so a cycle ends. Slices are named by what they are, `<path>#<id>` for a
 * section with its whole subtree, so a report names the one that changed.
 */

/** A file's text as the instruction model reads it: no BOM, LF line ends. Its offsets are those of the model's ranges. */
export const modelText = (text: string) => text.replace(/^﻿/, '').replace(/\r\n?/g, '\n')

/** What a set of texts reaches in the skill: the files, by path relative to the skill, and the named references. */
export type Reach = { files: string[]; names: string[] }

/** A reached piece of text: a section of a file with its subtree, by `<path>#<id>`. */
export type Slice = { name: string; text: string }

/** A file reached in part: its text, and the ranges of it a scope reads, for what lies outside them (R229). */
export type PartialFile = { path: string; text: string; included: InstructionRange[] }

export type Closure = {
	/** Every file the scope reads whole: those its links and names reach, and those its edges reach whole. */
	files: string[]
	names: string[]
	slices: Slice[]
	/** Each edge that did not resolve (R227), as a line for the report. */
	unresolved: string[]
	/** The inputs an unresolved edge to a missing file stands for, by name to the text to hash. */
	missing: Slice[]
	partial: PartialFile[]
}

export const stripComments = (text: string) => text.replace(/<!--[\s\S]*?-->/g, '')
const within = (range: InstructionRange, at: number) => at >= range.start && at < range.end
/** A built script: a JavaScript file under the skill's `scripts/`, which the library's own tests cover (O13a, R179). */
export const isBuiltScript = (path: string) => path.startsWith('scripts/') && /\.(mjs|cjs|js)$/.test(path)
const isMarkdown = (path: string) => /\.mdx?$/i.test(path)

/** A seed of the walk: an edge, and the file that declares it. */
export type Seed = { from: string; edge: InstructionEdge }

/** The edges of a model that sit in the text of the given ranges, or declare nothing section-bound (file-wide). */
export function edgesIn(model: InstructionModel, ranges: InstructionRange[]): Seed[] {
	return model.edges
		.filter((edge) => {
			if (edge.section === undefined) return true
			const at = model.sections[edge.section]?.range.start ?? -1
			return ranges.some((range) => within(range, at))
		})
		.map((edge) => ({ from: model.path, edge }))
}

/** The file read as an instruction model, with its edges resolved against the skill's files; undefined when it did not opt in. */
export function skillModels(skill: SkillFiles) {
	const texts = new Map<string, string | undefined>()
	const parsed = new Map<string, InstructionModel | undefined>()
	const resolved = new Map<string, InstructionModel | undefined>()
	const text = (path: string): string | undefined => {
		if (!texts.has(path)) {
			const file = join(skill.folder, path)
			const readable = skill.files.includes(path) && existsSync(file) && statSync(file).isFile()
			texts.set(path, readable ? modelText(readFileSync(file, 'utf8')) : undefined)
		}
		return texts.get(path)
	}
	const parse = (path: string) => {
		if (!parsed.has(path)) {
			const content = text(path)
			parsed.set(path, content === undefined || !isMarkdown(path) ? undefined : parseInstructionFile(content, path))
		}
		return parsed.get(path)
	}
	const model = (path: string) => {
		if (!resolved.has(path)) {
			const found = parse(path)
			resolved.set(
				path,
				found &&
					resolveInstructionEdges(found, (target) =>
						text(target) === undefined ? undefined : { model: parse(target) },
					),
			)
		}
		return resolved.get(path)
	}
	const isFolder = (path: string) => {
		const file = join(skill.folder, path)
		return existsSync(file) && statSync(file).isDirectory()
	}
	return { text, model, isFolder }
}

/**
 * Walks from `seeds`, and from every file `reach` finds in `texts` and in what the walk reads, until nothing new is
 * reached. A file edge reaches the whole file; `#id` and `path#id` reach that section and its subtree; a file that did
 * not opt in, and an edge that names nothing in a file that exists, reach the whole file (R227). `reach` finds what the
 * links and named references of texts reach (R225); the walk adds the edges of every opted-in file it reads whole.
 */
export function closureOf(
	models: ReturnType<typeof skillModels>,
	texts: { text: string; from: string }[],
	seeds: Seed[],
	reach: (texts: { text: string; from: string }[]) => Reach,
): Closure {
	const wholes = new Set<string>()
	const visited = new Set<string>()
	const slices = new Map<string, string>()
	const missing = new Map<string, string>()
	const unresolved = new Set<string>()
	const partial = new Map<string, PartialFile>()
	const read: { text: string; from: string }[] = []
	const queue = [...seeds]

	const whole = (path: string) => {
		if (wholes.has(path)) return
		wholes.add(path)
		const text = models.text(path)
		if (text !== undefined && isMarkdown(path)) read.push({ text: stripComments(text), from: dirname(path) })
		const model = models.model(path)
		if (model) queue.push(...edgesIn(model, [{ start: 0, end: text?.length ?? 0, startLine: 1, endLine: 1 }]))
	}

	const follow = ({ from, edge }: Seed) => {
		if (isUrl(edge.target)) return
		const note = (why: string) => unresolved.add(`${from} line ${edge.line}: the edge \`${edge.target}\` ${why}`)
		if (edge.reason === 'invalid-target') return note('is not a file, `#id`, or `path#id`')
		const path = edge.path
		if (leavesFolder(path)) return note('names a file outside the skill folder')
		if (isBuiltScript(path) || wholes.has(path)) return
		const text = models.text(path)
		if (text === undefined) {
			note(models.isFolder(path) ? 'names a folder, not a file' : 'names a file that is not there')
			if (models.isFolder(path)) return
			missing.set(`${path} (unresolved edge)`, `(unresolved) ${edge.target}`)
			return
		}
		if (edge.id === undefined) return whole(path)
		const model = models.model(path)
		const index = model?.sections.findIndex((section) => section.id === edge.id) ?? -1
		if (!model || index < 0) {
			note(model ? 'names a section its file does not declare' : 'names a section of a file that did not opt in')
			return whole(path)
		}
		const key = `${path}#${edge.id}`
		if (visited.has(key)) return
		visited.add(key)
		const range = model.owned.sections.find((owned) => owned.section === index)?.reach
		if (!range) return whole(path)
		const slice = text.slice(range.start, range.end)
		slices.set(key, slice)
		const at = partial.get(path) ?? { path, text, included: [] }
		at.included.push(range)
		partial.set(path, at)
		if (isMarkdown(path)) read.push({ text: stripComments(slice), from: dirname(path) })
		queue.push(
			...model.edges
				.filter((item) => item.section !== undefined && within(range, model.sections[item.section]?.range.start ?? -1))
				.map((item) => ({ from: path, edge: item })),
		)
	}

	let found: Reach = { files: [], names: [] }
	for (;;) {
		while (queue.length) follow(queue.shift() as Seed)
		found = reach([...texts, ...read])
		const before = wholes.size
		for (const path of found.files) whole(path)
		if (!queue.length && wholes.size === before) break
	}
	const files = [...wholes].sort()
	return {
		files,
		names: found.names,
		// A section of a file read whole is no input of its own.
		slices: [...slices]
			.filter(([name]) => !wholes.has(name.split('#')[0] as string))
			.map(([name, text]) => ({ name, text })),
		unresolved: [...unresolved].sort(),
		missing: [...missing].map(([name, text]) => ({ name, text })),
		partial: [...partial.values()].filter((item) => !wholes.has(item.path)),
	}
}

/** The text outside `included`, from `from` on, in order: the parts of a file a scope does not read. */
export function outsideText(text: string, included: InstructionRange[], from = 0): string {
	const gaps: string[] = []
	let at = from
	for (const range of [...included].sort((a, b) => a.start - b.start)) {
		if (range.start > at) gaps.push(text.slice(at, range.start))
		at = Math.max(at, range.end)
	}
	if (at < text.length) gaps.push(text.slice(at))
	return gaps.join('\n')
}
