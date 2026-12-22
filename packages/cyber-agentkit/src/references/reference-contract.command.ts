import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, relative } from 'node:path'
import type { cli } from 'clibuilder'
import { command, t } from 'clibuilder'
import { document, result } from 'clibuilder/axi'
import { collapseHome } from '../command-output/collapse-home.js'
import {
	asCliError,
	type CommonArgs,
	compact,
	defaultReferencePath,
	type LayersFor,
	rootOption,
} from './reference-command-support.js'
import {
	type ContractReportFailure,
	checkContractReport,
	contractExcerpt,
	type ReferenceContract,
	readContract,
} from './reference-contract.js'
import { ReferenceFailure } from './reference-error.js'
import { parseReferenceName, requireName } from './reference-name.js'
import { type ResolvedReference, resolveReference } from './resolve-reference.js'

export type ReferenceExcerptReport = { name: string; version: string; party: string; text: string }

export type ReferenceCheckReportReport = {
	name: string
	passed: boolean
	/** When it passed: the status the report gives. */
	status?: 'done' | 'blocked'
	/** When it failed: the first line that is wrong. */
	failure?: ContractReportFailure
}

/** Resolves a name that must be a contract, or throws `contract-not-found`. */
async function resolveContract(
	layersFor: LayersFor,
	args: CommonArgs,
	name: string,
): Promise<{ resolved: ResolvedReference; contract: ReferenceContract }> {
	requireName(name)
	const home = homedir()
	const layers = await layersFor(args, home)
	const resolved = resolveReference(parseReferenceName(name), layers, {
		display: (path) => collapseHome(home, path),
	})
	if (resolved.status !== 'found') {
		throw new ReferenceFailure(
			'contract-not-found',
			`${name} is ${resolved.status}: ${resolved.message ?? ''}`.trim(),
			{
				details: { name, status: resolved.status },
			},
		)
	}
	const { value, problems } = readContract(resolved.metadata ?? {})
	if (!value) {
		throw new ReferenceFailure('contract-not-found', `${name} is not a contract: it ${problems.join('; ')}`, {
			details: { name },
			help: `Run \`reference check ${name}\` for what its \`contract:\` block lacks.`,
		})
	}
	return { resolved, contract: value }
}

export function excerptCommand(layersFor: LayersFor, path = defaultReferencePath): cli.Command {
	return command({
		name: 'excerpt',
		description:
			"Print what a brief quotes from a contract: its version line, `Version: <id>-contract <version>`, built from its `contract:` block, then a blank line, then the party's section word for word. When the contract opts in to the instruction language, the party may be that section's declared id, which still finds it after the heading is reworded.",
		arguments: [
			{ name: 'name', description: 'The contract, such as `delegation.contract`.', type: t.string() },
			{
				name: 'party',
				description:
					'The party whose section to print, such as `Delegatee`, or the declared id of that section when the contract opts in.',
				type: t.string(),
			},
		],
		options: { root: rootOption },
		examples: [
			{
				command: `${path} excerpt delegation.contract Delegatee`,
				description: 'Print the version line and the Delegatee section, for a brief',
			},
		],
		async run(args: CommonArgs & { name: string; party: string }) {
			try {
				const { contract, resolved } = await resolveContract(layersFor, args, args.name)
				const { text, problem } = contractExcerpt(contract, resolved.content ?? '', args.party, resolved.metadata)
				if (text === undefined) {
					throw new ReferenceFailure('party-unknown', problem as string, {
						details: { name: args.name, party: args.party, parties: contract.parties },
					})
				}
				if (this.format === 'text') return document(text)
				const [version] = text.split('\n')
				const report: ReferenceExcerptReport = {
					name: args.name,
					version: version as string,
					party: args.party,
					text,
				}
				return result(report)
			} catch (error) {
				return asCliError(error, 'Reference excerpt failed.')
			}
		},
	})
}

export function checkReportCommand(layersFor: LayersFor, path = defaultReferencePath): cli.Command {
	return command({
		name: 'check-report',
		description:
			"Check that a delegatee's report opens with the contract's exact version line, then a `Model:` line, then `Status: done` or `Status: blocked`. A report that fails is `passed: false` with the first wrong line, not an error.",
		arguments: [
			{ name: 'name', description: 'The contract, such as `delegation.contract`.', type: t.string() },
			{ name: 'file', description: 'The report file; `-` reads standard input.', type: t.string() },
		],
		options: { root: rootOption },
		examples: [
			{
				command: `${path} check-report delegation.contract report.md`,
				description: 'Check a report before using its results',
			},
		],
		async run(args: CommonArgs & { name: string; file: string }) {
			try {
				const { contract } = await resolveContract(layersFor, args, args.name)
				let text: string
				try {
					text = readFileSync(args.file === '-' ? 0 : args.file, 'utf8')
				} catch {
					throw new ReferenceFailure('file-unreadable', `cannot read the report ${args.file}`, {
						details: { file: args.file },
					})
				}
				const { status, failure } = checkContractReport(contract, text)
				const report: ReferenceCheckReportReport = compact({
					name: args.name,
					passed: failure === undefined,
					status,
					failure,
				})
				return result(report)
			} catch (error) {
				return asCliError(error, 'Report check failed.')
			}
		},
	})
}

/**
 * The baseline `check --since <ref>` compares each contract file with: its text at the ref in its own repository, read
 * with `git show`. A file outside the root, or one git does not hold at the ref, has none. A ref git cannot resolve is refused.
 */
export function gitBaseline(ref: string, root: string): (path: string) => string | undefined {
	try {
		execFileSync('git', ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], {
			cwd: root,
			stdio: ['ignore', 'pipe', 'ignore'],
		})
	} catch {
		throw new ReferenceFailure('since-invalid', `git cannot resolve ${ref} in ${root}`, {
			details: { since: ref },
			help: 'Give a commit, branch, or tag of the repository, such as `origin/main`.',
		})
	}
	return (path) => {
		const below = relative(root, path)
		if (!below || below.startsWith('..') || isAbsolute(below)) return undefined
		try {
			return execFileSync('git', ['show', `${ref}:./${basename(path)}`], {
				cwd: dirname(path),
				encoding: 'utf8',
				stdio: ['ignore', 'pipe', 'ignore'],
			})
		} catch {
			return undefined
		}
	}
}
