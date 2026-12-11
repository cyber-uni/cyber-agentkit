import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Where the documentation site serves each page. A page's anchor is its heading's slug. */
export const docsOrigin = 'https://cyber-uni.github.io/cyber-agentkit/'

export type DocsSection = {
	/** The page's path under the site, such as `reference-system/authoring`. */
	page: string
	/** The page title, then each heading above the section, ending with its own. */
	path: string[]
	/** The section's own text, up to the next heading of any level. */
	text: string
	/** The site URL of the section. */
	url: string
}

export type DocsMatch = DocsSection & { score: number }

/**
 * The folder holding the bundled pages: the nearest `docs/` above this file that has the reference system's pages.
 * It is `packages/cyber-agentkit/docs` from the source, from `dist/`, and from the skill script alike. A skill
 * copied alone, with no package around it, has none.
 */
export function locateDocs(from = dirname(fileURLToPath(import.meta.url))): string | undefined {
	for (let dir = from; ; dir = dirname(dir)) {
		if (existsSync(join(dir, 'docs', 'reference-system'))) return join(dir, 'docs')
		if (dirname(dir) === dir) return undefined
	}
}

/** The URL fragment a heading gets on the site: lowercase, punctuation dropped, spaces to hyphens (github-slugger). */
export function slug(heading: string): string {
	return heading
		.toLowerCase()
		.replace(/[^\p{L}\p{N}\p{M} _-]/gu, '')
		.replace(/ /g, '-')
}

function* pageFiles(dir: string): Generator<string> {
	for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
		const path = join(dir, entry.name)
		if (entry.isDirectory()) yield* pageFiles(path)
		else if (entry.name.endsWith('.md')) yield path
	}
}

function frontmatterTitle(source: string): { title: string; body: string } {
	const match = /^---\n([\s\S]*?)\n---\n/.exec(source)
	const raw = /^title:\s*(.*)$/m.exec(match?.[1] ?? '')?.[1]?.trim() ?? ''
	const title = raw.startsWith('"') ? (JSON.parse(raw) as string) : raw.replace(/^'(.*)'$/, '$1')
	return { title, body: match ? source.slice(match[0].length) : source }
}

/** Splits one page into sections at its `##` to `####` headings, ignoring `#` lines inside code fences. */
export function pageSections(page: string, source: string): DocsSection[] {
	const { title, body } = frontmatterTitle(source)
	const base = `${docsOrigin}${page.replace(/(^|\/)index$/, '')}`
	const url = base.endsWith('/') ? base : `${base}/`
	const sections: DocsSection[] = []
	const stack: string[] = []
	const seen = new Map<string, number>()
	let current: DocsSection = { page, path: [title || page], text: '', url }
	let fenced = false
	const flush = () => {
		current.text = current.text.trim()
		if (current.text) sections.push(current)
	}
	for (const line of body.split('\n')) {
		if (/^\s*(```|~~~)/.test(line)) fenced = !fenced
		const heading = fenced ? undefined : /^(#{2,4})\s+(.+?)\s*#*\s*$/.exec(line)
		if (!heading) {
			current.text += `${line}\n`
			continue
		}
		flush()
		const depth = (heading[1] as string).length - 1
		const text = (heading[2] as string).replace(/`/g, '')
		stack.length = depth - 1
		stack[depth - 1] = text
		const base = slug(text)
		const count = seen.get(base) ?? 0
		seen.set(base, count + 1)
		current = {
			page,
			path: [title || page, ...stack.filter(Boolean)],
			text: '',
			url: `${url}#${count ? `${base}-${count}` : base}`,
		}
	}
	flush()
	return sections
}

export function loadSections(docs: string): DocsSection[] {
	return [...pageFiles(docs)].flatMap((file) => {
		const page = relative(docs, file).split('\\').join('/').replace(/\.md$/, '')
		return pageSections(page, readFileSync(file, 'utf8'))
	})
}

const stopWords = new Set(
	'a an and are as at be by can do does for from how i in is it of on or that the this to use what when where which who why with you your'.split(
		' ',
	),
)

/** A crude stem, enough for `name`, `names`, `naming`, and `named` to meet, and `implementation` to meet its plural. */
function stem(word: string): string {
	const base = word.replace(/'s$/, '')
	for (const suffix of ['ations', 'ation', 'ings', 'ing', 'es', 'ed', 's', 'e']) {
		if (base.length > suffix.length + 2 && base.endsWith(suffix)) return base.slice(0, -suffix.length)
	}
	return base
}

function stems(text: string): string[] {
	return (text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) ?? []).map(stem)
}

export function queryTerms(query: string): string[] {
	const words = query.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) ?? []
	return [...new Set(words.filter((w) => !stopWords.has(w)).map(stem))]
}

/** The sections each stem appears in, so a stem that most sections hold counts for less than a rare one. */
function documentFrequency(sections: DocsSection[]): Map<string, number> {
	const frequency = new Map<string, number>()
	for (const section of sections) {
		for (const word of new Set(stems(`${section.path.join(' ')} ${section.text}`))) {
			frequency.set(word, (frequency.get(word) ?? 0) + 1)
		}
	}
	return frequency
}

/**
 * A section's score: each query term it holds, worth more the fewer sections hold that term, and worth 3 times
 * as much in the section's own heading as in its text, twice that when the heading holds only query words. A term only a heading above holds is worth half.
 * `spent` lowers a term the sections already chosen answer, so the next section answers what is left. A chosen
 * section that only mentions a term in its text lowers it for the text of later ones, not for their headings.
 */
type Spent = { heading: Map<string, number>; body: Map<string, number> }

function score(section: DocsSection, terms: string[], rarity: (term: string) => number, spent: Spent): number {
	const own = new Set(stems(section.path.at(-1) as string))
	const above = new Set(stems(section.path.slice(0, -1).join(' ')))
	const body = new Set(stems(section.text))
	// A heading made only of the query's words, such as `Naming` for "name it", is the section about that.
	const focused = [...own].every((word) => terms.includes(word))
	let total = 0
	for (const term of terms) {
		if (own.has(term)) total += (focused ? 6 : 3) * rarity(term) * (spent.heading.get(term) ?? 1)
		else if (body.has(term)) total += rarity(term) * (spent.body.get(term) ?? 1)
		else if (above.has(term)) total += 0.5 * rarity(term) * (spent.heading.get(term) ?? 1)
	}
	return total
}

/**
 * The best sections for a query, best first. Each pick lowers the terms it answers, so the next one covers the
 * rest of the query instead of repeating the first. A section holding none of the terms is never returned.
 */
export function searchDocs(sections: DocsSection[], query: string, limit = 4): DocsMatch[] {
	const terms = queryTerms(query)
	if (!terms.length) return []
	const frequency = documentFrequency(sections)
	const rarity = (term: string) => Math.log(1 + sections.length / (frequency.get(term) ?? sections.length))
	const spent: Spent = { heading: new Map(), body: new Map() }
	const picked: DocsMatch[] = []
	while (picked.length < limit) {
		let best: DocsMatch | undefined
		for (const section of sections) {
			if (picked.some((p) => p.url === section.url)) continue
			const value = score(section, terms, rarity, spent)
			if (value > 0 && (!best || value > best.score)) best = { ...section, score: value }
		}
		if (!best) break
		picked.push(best)
		const own = new Set(stems(best.path.at(-1) as string))
		const body = new Set(stems(best.text))
		for (const term of terms) {
			if (own.has(term)) {
				spent.heading.set(term, (spent.heading.get(term) ?? 1) * 0.1)
				spent.body.set(term, (spent.body.get(term) ?? 1) * 0.1)
			} else if (body.has(term)) spent.body.set(term, (spent.body.get(term) ?? 1) * 0.5)
		}
	}
	return picked
}

/** The text cut at the last paragraph or line break that fits, with a note that the page holds the rest. */
export function cutToFit(text: string, budget: number): string {
	if (text.length <= budget) return text
	const head = text.slice(0, Math.max(budget, 0))
	const cut = Math.max(head.lastIndexOf('\n\n'), head.lastIndexOf('\n'))
	return `${(cut > budget / 2 ? head.slice(0, cut) : head).trimEnd()}\n[cut; the page has the rest]`
}
