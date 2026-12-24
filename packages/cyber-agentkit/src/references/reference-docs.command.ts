import { homedir } from 'node:os'
import type { cli } from 'clibuilder'
import { command, t } from 'clibuilder'
import { document, empty, result } from 'clibuilder/axi'
import { catalogNames } from './reference-catalog.js'
import {
	asCliError,
	type CommonArgs,
	defaultReferencePath,
	type LayersFor,
	rootOption,
} from './reference-command-support.js'
import { cutToFit, type DocsMatch, loadSections, locateDocs, searchDocs } from './reference-docs.js'
import { ReferenceFailure } from './reference-error.js'

export type ReferenceDocsReport = {
	sections: { heading: string; url: string; text: string }[]
	/** Installed references the sections name. */
	references?: string[]
}

/** Where the documentation site serves each page. */
const docsOrigin = 'https://cyber-uni.github.io/cyber-agentkit/'

/**
 * This package's bundled pages, the `docs/` holding the reference system's pages: `packages/cyber-agentkit/docs`
 * from the source, from `dist/`, and from the skill script alike. A skill copied alone, with no package around
 * it, has none.
 */
export function locateReferenceDocs(): string | undefined {
	return locateDocs('reference-system')
}

/** The characters of section text the answer holds, so it fits an agent's context cheaply. */
export const docsBudget = 2200

/** The most sections an answer holds. */
export const docsLimit = 3

/** Water-filling: a short section keeps its whole text, and the long ones share what is left evenly. */
function allocate(lengths: number[], budget: number): number[] {
	const shares = lengths.map(() => 0)
	let left = budget
	let open = lengths.map((_, i) => i).sort((a, b) => (lengths[a] as number) - (lengths[b] as number))
	while (open.length) {
		const fair = Math.floor(left / open.length)
		const [next] = open as [number]
		if ((lengths[next] as number) <= fair) {
			shares[next] = lengths[next] as number
			left -= lengths[next] as number
			open = open.slice(1)
		} else {
			for (const i of open) shares[i] = fair
			break
		}
	}
	return shares
}

/** The dotted names in backticks that a section's text holds, such as `skill-design.aspects`. */
function mentionedNames(matches: DocsMatch[]): string[] {
	const names = new Set<string>()
	for (const { text } of matches) {
		for (const [, name] of text.matchAll(/`([a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)+)`/g)) names.add(name as string)
	}
	return [...names]
}

export function docsCommand(
	layersFor: LayersFor,
	path = defaultReferencePath,
	docsFolder: string | null | undefined = locateReferenceDocs(),
): cli.Command {
	return command({
		name: 'docs',
		description:
			'Print the few documentation sections that match a question, each with its heading path and site URL, plus the installed references they name. It prints text from the pages bundled in this package, so it works offline and matches the installed version; it runs no model and writes nothing.',
		arguments: [{ name: 'query', description: 'What you want to know, in a few words.', type: t.string() }],
		options: { root: rootOption },
		examples: [
			{
				command: `${path} docs "name a many interface's implementations"`,
				description: 'Print the sections that answer it',
			},
		],
		async run(args: CommonArgs & { query: string }) {
			const query = args.query.trim()
			try {
				if (!query) {
					throw new ReferenceFailure('query-missing', 'docs needs a query: what you want to know.', {
						help: `Read the site at ${docsOrigin}reference-system/.`,
					})
				}
				if (!docsFolder) {
					throw new ReferenceFailure(
						'docs-missing',
						'The documentation is not bundled with this copy of the command.',
						{
							help: `Read ${docsOrigin}llms.txt for the pages, or install the cyber-agentkit package.`,
						},
					)
				}
				const matches = searchDocs(loadSections(docsFolder, docsOrigin), query, docsLimit)
				if (!matches.length) {
					return empty(`0 documentation sections match "${query}"`, {
						help: [`Try other words, or read ${docsOrigin}llms.txt for every page.`],
					})
				}
				const shares = allocate(
					matches.map((m) => m.text.length),
					docsBudget,
				)
				const sections = matches.map((m, i) => ({
					heading: m.path.join(' > '),
					url: m.url,
					text: cutToFit(m.text, shares[i] as number),
				}))
				const installed = new Set(catalogNames(await layersFor(args, homedir())))
				const references = mentionedNames(matches)
					.filter((name) => installed.has(name))
					.slice(0, 4)
				if (this.format === 'text') {
					const body = sections.map((s) => `## ${s.heading}\n${s.url}\n\n${s.text}`).join('\n\n')
					return document(
						references.length ? `${body}\n\nInstalled references these name: ${references.join(', ')}` : body,
					)
				}
				const report: ReferenceDocsReport = { sections, ...(references.length ? { references } : {}) }
				return result(report)
			} catch (error) {
				return asCliError(error, 'Reference docs failed.')
			}
		},
	})
}
