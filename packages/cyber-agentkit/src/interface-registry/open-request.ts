import { CliError, result } from 'clibuilder/axi'
import { gh } from './github-cli.js'
import type { NearMatch } from './interface-lookup.js'
import {
	defaultRoute,
	newIssueUrl,
	type RecordRoute,
	type RegistryAction,
	type RegistryRequest,
	type RequestLookup,
	recordAsIssue,
	recordAsPullRequest,
} from './interface-record.js'

export type ReferenceRegisterReport = {
	id: string
	/** For `<system>.capabilities`, the system whose capability registry entry this is. */
	system?: string
	/** Whether an issue or pull request was opened. */
	recorded: boolean
	route?: RecordRoute
	/** Why the route was taken: the default's reason, or that an option forced it. */
	why?: string
	/** The issue or pull request opened, or the new-issue page to open when the GitHub tool could not. */
	url?: string
	/** How many registered interfaces, or systems for a capability reference, the lookup compared. */
	compared: number
	/** The near matches shown, each with why it matched. */
	near?: NearMatch[]
	/** The entry that would be or was recorded, as Markdown. */
	entry?: string
}

/** What a write command reports: the register report, with what it did to the entry. */
export type RegistryWriteReport = ReferenceRegisterReport & {
	action: RegistryAction
	/** For an update or a remove: each change, one plain line. */
	changes?: string[]
}

type OpenArgs = {
	request: RegistryRequest
	lookup: RequestLookup
	/** Fields every report of this request carries: its name, system, near matches, and what was compared. */
	base: Omit<ReferenceRegisterReport, 'recorded'>
	/** A route the caller asked for, over the default. */
	forced: RecordRoute | undefined
	/** The user's explicit yes to the default route. */
	yes: boolean | undefined
	/** For an update or a remove: the entry's canonical text, to find a change made since it was read. */
	canonical?: (text: string) => string
}

/**
 * The last step of every registry write: choose the route, show it, and open the pull request or the
 * issue only on an explicit yes (`yes`, or a `forced` route). Without one it opens nothing and says
 * what it would open.
 */
export async function openRequest({ request, lookup, base, forced, yes, canonical }: OpenArgs) {
	const choice = forced ? { route: forced, why: '`--as` forced it' } : await defaultRoute(gh)
	const shown: ReferenceRegisterReport = {
		...base,
		recorded: false,
		route: choice.route,
		why: choice.why,
		...(request.action === 'remove' ? {} : { entry: request.text }),
	}
	const action = request.action ?? 'add'
	const extra = action === 'add' ? {} : { action, ...(request.changes ? { changes: request.changes } : {}) }
	const report = (value: ReferenceRegisterReport) => (action === 'add' ? value : { ...value, ...extra })
	if (!forced && !yes) {
		return result(report(shown), {
			help: [
				`Nothing was opened. Run again with \`--yes\` to open the ${choice.route === 'pull-request' ? 'pull request' : 'issue'}, or \`--as issue\` / \`--as pull-request\` to choose.`,
			],
		})
	}

	if (choice.route === 'pull-request') {
		const login =
			'login' in choice && choice.login ? choice.login : (await gh(['api', 'user', '--jq', '.login'])).stdout
		if (!login) {
			throw new CliError(
				'The GitHub tool (`gh`) is not signed in, so it cannot open a pull request; nothing was recorded.',
				{
					code: 'github-signed-out',
					help: ['Run `gh auth login`, or use `--as issue`.'],
				},
			)
		}
		const url = await recordAsPullRequest(gh, request, lookup, login, canonical)
		return result(report({ ...shown, recorded: true, url }))
	}
	const signedIn = (await gh(['auth', 'status'])).ok
	if (!signedIn) {
		return result(report({ ...shown, url: newIssueUrl(request, lookup) }), {
			help: [
				'The GitHub tool (`gh`) is not signed in, so nothing was filed. Open the url to file the issue, or run `gh auth login` and run again.',
			],
		})
	}
	const url = await recordAsIssue(gh, request, lookup)
	return result(report({ ...shown, recorded: true, url }))
}
