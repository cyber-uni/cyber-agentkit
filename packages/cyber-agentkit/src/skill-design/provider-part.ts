import { commandStubVersion } from './command-stubs.js'
import { promptfooProviderVersion, stubReplyScriptVersion } from './promptfoo-provider-source.js'
import { stubNeedsScript, stubReplies } from './stub-skill.js'
import type { PlannedCase } from './test-plan.js'

/**
 * How a case's runs are made: the provider's version, with the reply script's beside it for a case with a stub that runs
 * the script (#727), and the command stubs' for a case that stubs a command (#749). Any other case's value is the
 * provider's version alone, as its recorded key holds it.
 */
export function providerPart(item: Pick<PlannedCase, 'stubs' | 'commandStubs'>): number | string {
	// Whether a stub runs the script rests on which keys it has, not on what its files hold, so none is read.
	const scripted = Object.values(item.stubs ?? {}).some((stub) => stubNeedsScript(stubReplies(stub, () => '')))
	const extra = [
		...(scripted ? [`stub-reply-${stubReplyScriptVersion}`] : []),
		...(item.commandStubs?.length ? [`command-stubs-${commandStubVersion}`] : []),
	]
	return extra.length ? [promptfooProviderVersion, ...extra].join('+') : promptfooProviderVersion
}
