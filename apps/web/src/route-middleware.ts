import { defineRouteMiddleware } from '@astrojs/starlight/route-data'
import { normalizeBase, PRODUCTION_BASE, rewriteBase } from '../scripts/rewrite-base.mjs'

// Frontmatter never passes through the Markdown pipeline, so `rewriteBasePlugin` does not reach the hero
// action links of the home page, and Starlight uses them as written. Point them at this build's base too.
const base = normalizeBase(import.meta.env.BASE_URL)

// Discovery links for agents. GitHub Pages cannot set `Link` headers, so each page's head carries them: its own
// plain-Markdown copy (served by `src/pages/[...slug].md.ts`) and the site's `llms.txt`.
const withSlash = base.endsWith('/') ? base : `${base}/`

export const onRequest = defineRouteMiddleware((context) => {
	const { head, entry, id } = context.locals.starlightRoute
	// Interactive `.mdx` pages have no Markdown copy; the endpoint serves `.md` sources only.
	if (entry.filePath?.endsWith('.md')) {
		head.push({
			tag: 'link',
			attrs: { rel: 'alternate', type: 'text/markdown', href: `${withSlash}${id || 'index'}.md` },
		})
	}
	head.push({
		tag: 'link',
		attrs: { rel: 'describedby', type: 'text/plain', href: `${withSlash}llms.txt`, title: 'llms.txt' },
	})
	const actions = context.locals.starlightRoute.entry.data.hero?.actions
	if (!actions || base === PRODUCTION_BASE) return
	for (const action of actions) {
		// The entry data is shared between renders; rewrite each link once.
		if (!action.link.startsWith(base)) action.link = rewriteBase(action.link, PRODUCTION_BASE, base)
	}
})
