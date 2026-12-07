// Pure logic for the registry generator: local-path mapping for this repo's own GitHub urls,
// and the link checks, with `fetch` injected so tests never touch the network.
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const own = /^https:\/\/github\.com\/cyber-uni\/cyber-agentkit\/(?:blob|tree)\/main\/(.+)$/

/** The repo-relative path a url of this repo's own `main` branch points at, or undefined for any other url. */
export function localPath(url) {
	const match = own.exec(url)
	if (!match) return undefined
	return decodeURIComponent(match[1].replace(/[?#].*$/, '')).replace(/\/+$/, '')
}

async function request(fetchFn, url, method) {
	return fetchFn(url, { method, redirect: 'follow', signal: AbortSignal.timeout(15_000) })
}

/** Whether an external url answers: HEAD, then GET when HEAD is refused, one retry. 404/410 and network failures fail. */
export async function checkExternal(url, fetchFn = fetch) {
	let last = ''
	for (let attempt = 0; attempt < 2; attempt++) {
		try {
			let res = await request(fetchFn, url, 'HEAD')
			if (res.status === 405 || res.status === 403) res = await request(fetchFn, url, 'GET')
			if (res.status === 404 || res.status === 410) return `answers ${res.status}`
			return undefined
		} catch (error) {
			last = `could not be reached (${error instanceof Error ? error.message : String(error)})`
		}
	}
	return last
}

/** Check one entry's links. Returns one message per broken link, naming the entry, the field and the url. */
export async function checkEntryLinks(entry, links, { repo, fetchFn = fetch } = {}) {
	const results = await Promise.all(
		links.map(async ({ field, url }) => {
			const path = localPath(url)
			let why
			if (path !== undefined)
				why = existsSync(join(repo, path)) ? undefined : `no such file or folder in the repo (${path})`
			else if (/^https?:\/\//.test(url)) why = await checkExternal(url, fetchFn)
			return why ? `${entry.id}: ${field} ${url} ${why}` : undefined
		}),
	)
	return results.filter(Boolean)
}

/** Messages for the problems `parseInterfaceEntry` reported, each naming the entry file. */
export function problemMessages(file, problems) {
	return problems.map((problem) => `${file}: ${problem}`)
}

const link = (item) => (item.url ? `[${item.name}](${item.url})` : item.name)
const list = (items) => items.map((item) => `- ${link(item)}`).join('\n')

/** The page's closing lines: how to read, change, and remove the entry, and its file on GitHub. */
function commandLines(reference, folder, file) {
	const cli = 'npx -y cyber-agentkit reference registry'
	return [
		`Read it from the command line: \`${cli} show ${reference}\`. To change it, run \`${cli} update ${reference}\`; to remove it, \`${cli} remove ${reference}\`. Each opens a pull request only after you confirm.`,
		`[Edit this entry on GitHub](https://github.com/cyber-uni/cyber-agentkit/blob/main/registry/${folder}/${file}.md)`,
	].join('\n\n')
}

/** The show page for one entry. Only the fields that are set appear. */
export function renderEntryPage(entry) {
	const sections = []
	if (entry.description) sections.push(entry.description)
	if (entry.status) sections.push(`**Status:** ${entry.status}`)
	if (entry.tags?.length) sections.push(`**Tags:** ${entry.tags.join(', ')}`)
	if (entry.plugins?.length) sections.push(`## Defined by\n\n${list(entry.plugins)}`)
	if (entry.implementations?.length) sections.push(`## Implementations\n\n${list(entry.implementations)}`)
	if (entry.usage?.length) sections.push(`## Used by\n\n${list(entry.usage)}`)
	if (entry.interface) sections.push(`## Interface document\n\n[${entry.interface}](${entry.interface})`)
	if (entry.body?.trim()) sections.push(entry.body.trim())
	sections.push(commandLines(entry.id, 'interfaces', entry.id))
	const front = ['---', `title: ${JSON.stringify(entry.id)}`]
	if (entry.description) front.push(`description: ${JSON.stringify(entry.description)}`)
	front.push('---')
	return `${front.join('\n')}\n\n${sections.join('\n\n')}\n`
}

/** The page name for an id. Dots become dashes because Starlight's slugger would drop them from the url. */
export const pageSlug = (id) => id.replaceAll('.', '-')

/** The show page for one system's capability registry entry. Only the fields that are set appear. */
export function renderCapabilityPage(entry) {
	const sections = [`Capability reference: \`${entry.system}.capabilities\``]
	if (entry.description) sections.push(entry.description)
	if (entry.status) sections.push(`**Status:** ${entry.status}`)
	if (entry.tags?.length) sections.push(`**Tags:** ${entry.tags.join(', ')}`)
	if (entry.plugins?.length) sections.push(`## Shipped by\n\n${list(entry.plugins)}`)
	if (entry.blueprints?.length) sections.push(`## Blueprints built on it\n\n${list(entry.blueprints)}`)
	if (entry.body?.trim()) sections.push(entry.body.trim())
	sections.push(commandLines(`${entry.system}.capabilities`, 'capabilities', entry.system))
	const front = ['---', `title: ${JSON.stringify(entry.system)}`]
	if (entry.description) front.push(`description: ${JSON.stringify(entry.description)}`)
	front.push('---')
	return `${front.join('\n')}\n\n${sections.join('\n\n')}\n`
}

/** The row the capability list page reads: the system, and every plugin and blueprint name to search by. */
export function capabilityListRow(entry) {
	return {
		id: entry.system,
		slug: pageSlug(entry.system),
		description: entry.description ?? '',
		tags: entry.tags ?? [],
		status: entry.status ?? '',
		plugins: (entry.plugins ?? []).map((plugin) => plugin.name),
		blueprints: (entry.blueprints ?? []).map((blueprint) => blueprint.name),
	}
}

/** The row the list page reads. */
export function listRow(entry) {
	return {
		id: entry.id,
		slug: pageSlug(entry.id),
		description: entry.description ?? '',
		tags: entry.tags ?? [],
		status: entry.status ?? '',
		plugins: (entry.plugins ?? []).map((plugin) => plugin.name),
	}
}

/** The row of the page that lists every kind: the area's own row, with its kind and where its page is. */
export function registryListRow(kind, path, row) {
	return { ...row, kind, path, blueprints: row.blueprints ?? [] }
}
