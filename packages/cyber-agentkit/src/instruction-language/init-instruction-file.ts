import { formatInstructionFile } from './format-instruction-file.js'
import { frontMatterBlock } from './front-matter.js'
import { withHeadingComment } from './heading-annotation-run.js'
import type { InstructionModel } from './instruction-model.js'
import { parseInstructionFile, readInstructionLayout } from './parse-instruction-file.js'
import { readLinks } from './read-markdown.js'
import { findRepeatedDeclaration } from './repeated-declaration.js'
import { isUrl, pathFrom } from './resolve-edges.js'
import { asWritten, normalizedText } from './rewrite-uses.js'
import { idGrammar } from './section-address.js'

/** The opt-in comment written to a file that has no front matter. */
export const initOptInMarker = '<!-- ail 1.0 -->'

const idPattern = new RegExp(`^${idGrammar}$`)

/** One section init would give an id, and the `depends` items it would add. */
export type InstructionInitSection = {
	heading: string
	line: number
	id: string
	depends: string[]
}

/** What init would write, before the file is changed. */
export type InstructionInitProposal = {
	optIn: 'frontmatter' | 'comment' | 'already'
	sections: InstructionInitSection[]
}

export type InstructionInit =
	| { status: 'proposed'; proposal: InstructionInitProposal; text: string }
	| { status: 'unchanged'; proposal: InstructionInitProposal; text: string }
	| { status: 'blocked'; reason: string }

/** The file as the reader would see it once opted in, or why the declaration cannot be added. */
function optedSource(text: string): {
	source: string
	already: boolean
	optIn: InstructionInitProposal['optIn']
	blocked?: string
} {
	const plain = normalizedText(text)
	if (parseInstructionFile(plain, 'AGENTS.md')?.version === '1.0')
		return { source: plain, already: true, optIn: 'already' }
	const repeated = findRepeatedDeclaration(plain)
	if (repeated) return { source: plain, already: false, optIn: 'frontmatter', blocked: repeated.message }
	const front = frontMatterBlock(plain)
	if (!front) return { source: `${initOptInMarker}\n\n${plain}`, already: false, optIn: 'comment' }
	const raw = front.raw
	const blocked = (why: string) => ({
		source: plain,
		already: false,
		optIn: 'frontmatter' as const,
		blocked: `the front matter ${why}`,
	})
	const value: unknown = front.value === null && raw.trim() === '' ? {} : front.value
	if (value === undefined && raw.trim() !== '') return blocked('does not parse, so the key cannot be added to it')
	if (value === null || typeof value !== 'object' || Array.isArray(value))
		return blocked('is not a map, so the key cannot be added to it')
	const top = value as Record<string, unknown>
	const metadata = top.metadata
	const inMetadata = metadata !== null && typeof metadata === 'object' && !Array.isArray(metadata)
	if ('ail' in top || (inMetadata && 'ail' in (metadata as object)))
		return blocked('already names the key, with a value the language does not read')
	const key = 'ail: "1.0"'
	const lines = raw === '' ? [] : raw.split('\n')
	let next: string[]
	if (!('metadata' in top)) next = [...lines, 'metadata:', `  ${key}`]
	else {
		const at = lines.findIndex((line) => /^metadata[ \t]*:[ \t]*(#.*)?$/.test(line))
		const first = lines.slice(at + 1).find((line) => line.trim() !== '' && !/^\s*#/.test(line)) ?? ''
		const indent = metadata === null ? '  ' : /^([ \t]+)\S/.exec(first)?.[1]
		if (at < 0 || indent === undefined || !(metadata === null || inMetadata))
			return blocked(
				'holds a `metadata` that is flow-style, has a quoted key, is an alias, or is no map, so the key is added only to a block map',
			)
		next = [...lines.slice(0, at + 1), `${indent}${key}`, ...lines.slice(at + 1)]
	}
	const open = plain.indexOf('\n') + 1
	const source = `${plain.slice(0, open)}${next.join('\n')}${raw === '' ? '\n' : ''}${plain.slice(open + raw.length)}`
	return { source, already: false, optIn: 'frontmatter' }
}

function slugOf(heading: string, skill: boolean): string {
	const trimmed = heading.replace(/\s+/g, ' ').trim()
	if (skill && /^commands$/i.test(trimmed)) return 'commands'
	if (skill && /^done when$/i.test(trimmed)) return 'done-when'
	const base = trimmed
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
	if (base === '' || !/^[a-z]/.test(base)) return base === '' ? 'section' : `section-${base}`
	return base
}

function uniqueId(wanted: string, used: Set<string>): string {
	if (!used.has(wanted)) return wanted
	let n = 2
	while (used.has(`${wanted}-${n}`)) n += 1
	return `${wanted}-${n}`
}

function parentKey(sections: { level: number }[], index: number): string {
	const level = sections[index]?.level ?? 1
	for (let i = index - 1; i >= 0; i--) {
		if ((sections[i]?.level ?? 1) < level) return String(i)
	}
	return 'root'
}

/** The relative files the links on lines `from` to `to` (1-based) name, each once. */
function linksIn(links: readonly { line: number; url: string }[], from: number, to: number): string[] {
	const targets = links.filter(({ line }) => line + 1 >= from && line + 1 <= to).map(({ url }) => url)
	return [...new Set(targets)].filter(
		(url) => url !== '' && !isUrl(url) && !/^mailto:/i.test(url) && !url.startsWith('/'),
	)
}

/** The link as a dependency writes it: `./` in front when a short key has the file's name, which would be read first. */
function linkTarget(model: InstructionModel, link: string): string {
	const file = link.split('#')[0]
	return model.declarations?.some(({ key }) => key === file) ? `./${link}` : link
}

/**
 * Whether an edge of the section already covers the link: one written the same, or one written with a short key that
 * names the link's file whole or the same address of it (instruction-model/imports R20).
 */
function covered(model: InstructionModel, section: number, link: string): boolean {
	const [file = '', address] = link.split('#')
	const path = file === '' ? model.path : pathFrom(model.path, file)
	return model.edges.some(
		(edge) =>
			edge.section === section &&
			edge.entry === undefined &&
			((edge.key === undefined && (edge.target === link || edge.target === linkTarget(model, link))) ||
				(edge.key !== undefined &&
					edge.reference === undefined &&
					edge.path === path &&
					(edge.id === undefined || edge.id === address))),
	)
}

/**
 * The proposal for opting `text` in and giving its sections ids (instruction-init R1 to R5). `text` is the written
 * file after the proposal is applied, in canonical form, or the original when nothing would change.
 */
export function proposeInstructionInit(text: string, path: string): InstructionInit {
	const prepared = optedSource(text)
	if (prepared.blocked) return { status: 'blocked', reason: prepared.blocked }
	const model = parseInstructionFile(prepared.source, path)
	if (!model) return { status: 'blocked', reason: 'the file cannot be read as an instruction file' }
	const skill = /(^|\/)SKILL\.md$/i.test(path.replace(/\\/g, '/'))
	const links = readLinks(prepared.source.split('\n'), frontMatterBlock(prepared.source)?.lines ?? 0)
	const usedByParent = new Map<string, Set<string>>()
	for (const [index, section] of model.sections.entries()) {
		const parent = parentKey(model.sections, index)
		const used = usedByParent.get(parent) ?? new Set<string>()
		if (section.id) used.add(section.id)
		usedByParent.set(parent, used)
	}
	const sections: InstructionInitSection[] = []
	for (const [index, section] of model.sections.entries()) {
		if (section.id) continue
		const parent = parentKey(model.sections, index)
		const used = usedByParent.get(parent) ?? new Set<string>()
		const id = uniqueId(slugOf(section.heading, skill), used)
		if (!idPattern.test(id)) continue
		used.add(id)
		usedByParent.set(parent, used)
		const start = section.range.startLine
		const end = section.range.endLine
		const depends = prepared.already
			? []
			: [
					...new Set(
						linksIn(links, start, end)
							.filter((link) => !covered(model, index, link))
							.map((link) => linkTarget(model, link)),
					),
				]
		sections.push({ heading: section.heading, line: section.range.startLine, id, depends })
	}
	const proposal: InstructionInitProposal = { optIn: prepared.optIn, sections }
	if (prepared.already && sections.length === 0) return { status: 'unchanged', proposal, text }
	const written = applyProposal(prepared.source, path, sections)
	if (written.status === 'blocked') return written
	return { status: 'proposed', proposal, text: asWritten(text, written.text) }
}

function applyProposal(
	source: string,
	path: string,
	sections: InstructionInitSection[],
): { status: 'proposed'; text: string } | { status: 'blocked'; reason: string } {
	let lines = source.split('\n')
	const read = readInstructionLayout(source, path)
	if (!read) return { status: 'blocked', reason: 'the file cannot be read as an instruction file' }
	const byLine = new Map(sections.map((section) => [section.line, section]))
	const { model, layout } = read
	for (let index = model.sections.length - 1; index >= 0; index--) {
		const section = model.sections[index]
		const heading = layout.headings[index]
		if (!section || !heading) continue
		const planned = byLine.get(section.range.startLine)
		if (!planned) continue
		const depends = planned.depends.length > 0 ? `; depends: ${planned.depends.join(', ')}` : ''
		const comment = `<!-- ail id: ${planned.id}${depends} -->`
		lines = withHeadingComment(lines, heading.last + 1, comment)
	}
	const next = `${lines.join('\n').replace(/\n*$/, '\n')}`
	const formatted = formatInstructionFile(next, path)
	if (formatted.status === 'not-opted-in') return { status: 'blocked', reason: 'the written file does not opt in' }
	if (formatted.status === 'refused')
		return { status: 'blocked', reason: formatted.problems.map((problem) => problem.message).join('; ') }
	return { status: 'proposed', text: formatted.text }
}
