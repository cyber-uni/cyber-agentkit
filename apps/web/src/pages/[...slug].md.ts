// Serves every Markdown docs page as plain Markdown at `<page>.md`, next to its HTML, so an agent reads one page
// without the HTML around it. Pages that are MDX (interactive registry views) are left out; llms.txt links their data.

import { getCollection } from 'astro:content'
import type { APIRoute, GetStaticPaths } from 'astro'

const SITE_ORIGIN = 'https://cyber-uni.github.io'
const PRODUCTION_BASE = '/cyber-agentkit/'

export const getStaticPaths = (async () => {
	const pages = await getCollection('docs', (entry) => entry.filePath?.endsWith('.md'))
	return pages.map((entry) => ({
		params: { slug: entry.id || 'index' },
		props: { title: entry.data.title, description: entry.data.description, body: entry.body ?? '' },
	}))
}) satisfies GetStaticPaths

export const GET: APIRoute = ({ props }) => {
	const { title, description, body } = props as { title: string; description?: string; body: string }
	// Content hard-codes root-relative production links; an agent reading a bare file needs absolute ones.
	const absolute = body.replaceAll(`](${PRODUCTION_BASE}`, `](${SITE_ORIGIN}${PRODUCTION_BASE}`)
	const head = `# ${title}\n\n${description ? `> ${description}\n\n` : ''}`
	return new Response(head + absolute, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
