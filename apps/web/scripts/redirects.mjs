// @ts-check
// Ported from repobuddy/visual-testing (apps/website/scripts/redirects.mjs).
//
// Turns the page map into the Astro `redirects` option. Astro matches the keys relative to the site base but
// writes the destination as given, so the destination gets the base here; a preview's redirects then stay
// inside the preview.

/**
 * One entry per moved page. `from` and `to` are page slugs without the base and without slashes at either
 * end, such as `concepts/reference-documents`. `to` may end in a `#fragment`. Never remove an entry: other
 * sites and readmes link the old URLs.
 * @type {ReadonlyArray<{ from: string, to: string }>}
 */
export const PAGE_MAP = [
	// Renamed to the name the `skill` skill uses.
	{ from: 'agent-configuration/skills/direct-skill', to: 'agent-configuration/skills/name-only-skill' },
	// The reference concept pages moved into the Reference system section.
	{ from: 'concepts/reference-documents', to: 'reference-system/resolution' },
	{ from: 'concepts/reference-interfaces', to: 'reference-system/interfaces' },
	{ from: 'concepts/reference-file-naming', to: 'reference-system/kinds' },
	{ from: 'concepts/capability-references', to: 'reference-system/capabilities' },
	{
		from: 'concepts/cross-referencing-documents',
		to: 'reference-system/authoring#keep-each-document-readable-on-its-own',
	},
]

/** @param {string} slug */
const toPath = (slug) => (slug === '' ? '/' : `/${slug}/`)

/**
 * Reject entries that would redirect more than the page they name: a slug is one literal page, `from` appears
 * once and differs from its `to`, and a `to` is not itself a `from`.
 * @param {ReadonlyArray<{ from: string, to: string }>} map
 */
export function validatePageMap(map) {
	const problems = []
	const froms = new Set()
	for (const { from, to } of map) {
		const [page, fragment] = to.split('#', 2)
		for (const [name, slug] of [
			['from', from],
			['to', page],
		]) {
			if (typeof slug !== 'string' || slug.startsWith('/') || slug.endsWith('/')) {
				problems.push(`${name} "${slug}": use a slug without a leading or trailing slash`)
			} else if (/[*?#[\]{}]|\.\./.test(slug)) {
				problems.push(`${name} "${slug}": a slug is one literal page, no wildcard, query, fragment or "..".`)
			}
		}
		if (fragment !== undefined && !/^[\w-]+$/.test(fragment)) problems.push(`to "${to}": invalid fragment`)
		if (from === page) problems.push(`"${from}" redirects to itself`)
		if (froms.has(from)) problems.push(`"${from}" appears more than once`)
		froms.add(from)
	}
	for (const { from, to } of map) {
		if (froms.has(to.split('#')[0])) problems.push(`"${from}" redirects to "${to}", which is itself redirected`)
	}
	if (problems.length) throw new Error(`Invalid page map:\n${problems.join('\n')}`)
}

/**
 * The value for Astro's `redirects` option. `base` starts and ends with a slash.
 * @param {ReadonlyArray<{ from: string, to: string }>} [map]
 * @param {string} [base]
 * @returns {Record<string, string>}
 */
export function buildRedirects(map = PAGE_MAP, base = '/') {
	validatePageMap(map)
	return Object.fromEntries(
		map.map(({ from, to }) => {
			const [page, fragment] = to.split('#', 2)
			return [toPath(from), `${base}${toPath(page).slice(1)}${fragment ? `#${fragment}` : ''}`]
		}),
	)
}
