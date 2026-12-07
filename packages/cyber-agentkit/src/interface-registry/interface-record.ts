import type { Gh } from './github-cli.js'
import type { InterfaceLookup, NearMatch } from './interface-lookup.js'
import { interfaceRegistry, type RegistryArea } from './interface-registry.js'

/** How an entry reaches the registry: a pull request adding its file, or an issue carrying it as text. */
export type RecordRoute = 'pull-request' | 'issue'

export type RouteChoice = { route: RecordRoute; why: string; login?: string }

/** What a request does to the registry: add an entry's file, edit it, or delete it. */
export type RegistryAction = 'add' | 'update' | 'remove'

/**
 * One request: the registry area it goes to, the entry's name (the file name without `.md`), and its
 * text. An update or a remove also carries the entry as it was read, so a change made to the file in
 * the meantime is found instead of overwritten.
 */
export type RegistryRequest = {
	area: RegistryArea
	name: string
	/** The entry's new text. Empty for a remove. */
	text: string
	/** Defaults to `add`. */
	action?: RegistryAction
	/** For an update or a remove: the entry's text as read, in its canonical form. */
	before?: string
	/** For an update or a remove: each change, one plain line. */
	changes?: string[]
	/** For a remove: why. */
	reason?: string
}

/** The lookup result a request carries, whatever kind of entry was compared. */
export type RequestLookup = Pick<InterfaceLookup<unknown>, 'near' | 'compared'>

const upstream = `${interfaceRegistry.owner}/${interfaceRegistry.repo}`

/**
 * The default route: a pull request when the GitHub tool is signed in and the registry repository
 * allows forks, otherwise an issue. It only chooses; nothing is opened here.
 */
export async function defaultRoute(run: Gh): Promise<RouteChoice> {
	const user = await run(['api', 'user', '--jq', '.login'])
	if (!user.ok || !user.stdout)
		return { route: 'issue', why: 'the GitHub tool (`gh`) is not signed in, so it cannot fork and push' }
	const forking = await run(['api', `repos/${upstream}`, '--jq', '.allow_forking'])
	if (!forking.ok || forking.stdout !== 'true') {
		return { route: 'issue', why: `${upstream} cannot be forked by \`${user.stdout}\``, login: user.stdout }
	}
	return {
		route: 'pull-request',
		why: `the GitHub tool is signed in as \`${user.stdout}\` and can fork ${upstream}`,
		login: user.stdout,
	}
}

function nearLines(near: readonly NearMatch[]): string[] {
	return near.map(({ id, reasons }) => `- \`${id}\`: ${reasons.join('; ')}`)
}

/** The lookup result both routes carry, so the reviewer sees what was compared and what was shown. */
export function lookupSummary(lookup: RequestLookup, area: RegistryArea): string {
	const compared = `The lookup compared it against ${lookup.compared} registered ${area.counted[lookup.compared === 1 ? 0 : 1]}.`
	if (!lookup.near.length) return `${compared} It found no near matches.`
	return [
		`${compared} These near matches were shown, and the registrant chose to go on:`,
		'',
		...nearLines(lookup.near),
	].join('\n')
}

const verbs: Record<RegistryAction, { pr: string; issue: string; line: string }> = {
	add: { pr: 'register', issue: 'Register', line: 'Registers' },
	update: { pr: 'update', issue: 'Update', line: 'Updates' },
	remove: { pr: 'remove', issue: 'Remove', line: 'Removes' },
}

export function requestTitle({ area, name, action = 'add' }: RegistryRequest, route: RecordRoute): string {
	const verb = verbs[action]
	return route === 'pull-request'
		? `docs(registry): ${verb.pr} the ${name} ${area.short}`
		: `${verb.issue} the ${name} ${area.noun}`
}

export function requestBody(request: RegistryRequest, lookup: RequestLookup, route: RecordRoute): string {
	const { area, name, text, action = 'add', changes, reason } = request
	const path = `${area.folder}/${name}.md`
	const verb = verbs[action]
	const lines = [`${verb.line} the \`${name}\` ${area.noun}.`, '']
	if (action === 'add') lines.push('## Lookup', '', lookupSummary(lookup, area), '')
	if (changes?.length) lines.push('## Changes', '', ...changes.map((change) => `- ${change}`), '')
	if (reason) lines.push('## Reason', '', reason, '')
	lines.push('## Entry', '')
	if (route === 'pull-request') {
		lines.push(
			action === 'add' ? `Adds \`${path}\`.` : action === 'update' ? `Edits \`${path}\`.` : `Deletes \`${path}\`.`,
		)
	} else if (action === 'remove') lines.push(`A maintainer deletes \`${path}\`.`)
	else {
		lines.push(
			`A maintainer ${action === 'add' ? 'turns this into' : 'replaces the file with this, at'} \`${path}\`:`,
			'',
			'````md',
			text.trimEnd(),
			'````',
		)
	}
	lines.push('', `Opened by \`cyber-agentkit reference registry ${action}\`.`)
	return `${lines.join('\n')}\n`
}

/** The new-issue page with the request filled in, for when the GitHub tool cannot open it. */
export function newIssueUrl(request: RegistryRequest, lookup: RequestLookup): string {
	const params = new URLSearchParams({
		title: requestTitle(request, 'issue'),
		body: requestBody(request, lookup, 'issue'),
	})
	return `https://github.com/${upstream}/issues/new?${params.toString()}`
}

export class RecordFailure extends Error {
	override name = 'RecordFailure'
}

async function must(run: Gh, args: readonly string[], what: string): Promise<string> {
	const result = await run(args)
	if (!result.ok) throw new RecordFailure(`${what} failed: ${result.stderr || 'no message'}`)
	return result.stdout
}

/** Opens an issue carrying the entry and the lookup result, and gives its url. */
export async function recordAsIssue(run: Gh, request: RegistryRequest, lookup: RequestLookup): Promise<string> {
	return must(
		run,
		[
			'issue',
			'create',
			'-R',
			upstream,
			'--title',
			requestTitle(request, 'issue'),
			'--body',
			requestBody(request, lookup, 'issue'),
		],
		'Opening the issue',
	)
}

/** The branch of the fork a request commits to: `register-…` for an add, `update-…` or `remove-…` otherwise. */
export function requestBranch({ area, name, action = 'add' }: RegistryRequest): string {
	return `${action === 'add' ? area.branch : `${action}-${area.branch.replace(/^register-/, '')}`}/${name}`
}

/**
 * The entry file as the registry repository holds it now: its blob id and its text. For an update or
 * a remove, which must edit exactly what was read.
 */
export async function readEntryFile(run: Gh, request: RegistryRequest): Promise<{ sha: string; text: string }> {
	const { owner, repo, branch } = interfaceRegistry
	const endpoint = `repos/${owner}/${repo}/contents/${request.area.folder}/${request.name}.md?ref=${branch}`
	const sha = await must(run, ['api', endpoint, '--jq', '.sha'], 'Reading the entry file')
	const content = await must(run, ['api', endpoint, '--jq', '.content'], 'Reading the entry file')
	return { sha, text: Buffer.from(content.replace(/\s+/g, ''), 'base64').toString('utf8') }
}

/**
 * Forks the registry repository, commits the entry file to a branch of the fork, and opens a pull
 * request from it, giving its url. An add writes the file, an update edits it, a remove deletes it;
 * the last two first check that the registry's file is still the one that was read, and stop with a
 * conflict when it is not. Nothing is written outside the registry request.
 */
export async function recordAsPullRequest(
	run: Gh,
	request: RegistryRequest,
	lookup: RequestLookup,
	login: string,
	canonical: (text: string) => string = (text) => text,
): Promise<string> {
	const { repo, branch: base } = interfaceRegistry
	const { area, name, text, action = 'add' } = request
	const fork = `${login}/${repo}`
	const branch = requestBranch(request)
	const path = `${area.folder}/${name}.md`
	let sha: string | undefined
	if (action !== 'add') {
		const current = await readEntryFile(run, request)
		if (canonical(current.text) !== request.before) {
			throw new RecordFailure(
				`The entry ${path} changed in the registry since it was read, so nothing was changed. Read it again and redo the change`,
			)
		}
		sha = current.sha
	}
	await must(run, ['repo', 'fork', upstream, '--clone=false', '--remote=false'], 'Forking the registry repository')
	const head = await must(
		run,
		['api', `repos/${upstream}/git/ref/heads/${base}`, '--jq', '.object.sha'],
		`Reading ${base}`,
	)
	const ref = await run([
		'api',
		'-X',
		'POST',
		`repos/${fork}/git/refs`,
		'-f',
		`ref=refs/heads/${branch}`,
		'-f',
		`sha=${head}`,
	])
	if (!ref.ok && !/already exists/i.test(ref.stderr))
		throw new RecordFailure(`Creating the branch failed: ${ref.stderr}`)
	const message = requestTitle(request, 'pull-request')
	await must(
		run,
		action === 'remove'
			? [
					'api',
					'-X',
					'DELETE',
					`repos/${fork}/contents/${path}`,
					'-f',
					`message=${message}`,
					'-f',
					`sha=${sha}`,
					'-f',
					`branch=${branch}`,
				]
			: [
					'api',
					'-X',
					'PUT',
					`repos/${fork}/contents/${path}`,
					'-f',
					`message=${message}`,
					'-f',
					`content=${Buffer.from(text, 'utf8').toString('base64')}`,
					'-f',
					`branch=${branch}`,
					...(sha ? ['-f', `sha=${sha}`] : []),
				],
		action === 'remove' ? 'Deleting the entry' : action === 'update' ? 'Editing the entry' : 'Committing the entry',
	)
	return must(
		run,
		[
			'pr',
			'create',
			'-R',
			upstream,
			'--base',
			base,
			'--head',
			`${login}:${branch}`,
			'--title',
			message,
			'--body',
			requestBody(request, lookup, 'pull-request'),
		],
		'Opening the pull request',
	)
}
