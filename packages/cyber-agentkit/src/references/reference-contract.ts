import { findInstructionSection } from '../instruction-language/find-section.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { isRecord } from '../plugins/json-file.js'
import { fenceTracker, parseDocument, readHeading } from './reference-document.js'
import { documentSections } from './reference-interface.js'
import type { ReferenceTier } from './reference-layers.js'
import type { ResolvedReference } from './resolve-reference.js'

/**
 * A contract: one exact text two parties share, named by its version (#474). Not an interface, whose version names a
 * shape several implementations fill.
 */
export type ReferenceContract = {
	id: string
	version: number
	/** The parties, each a top-level section of the body, in order. */
	parties: string[]
}

/** The checks `check` runs on a contract, each named in kebab-case. */
export type ContractCheck = 'contract' | 'parties' | 'version-line' | 'contract-customized' | 'contract-version'

export type ContractCheckFailure = { check: ContractCheck; message: string }

export const contractSuffix = '.contract'

const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
/** A version line written in the body, the form the frontmatter block replaces. */
const bodyVersionLine = /^\s*Version:\s*\S+-contract\s+\d+\s*$/

/** The id a contract's name declares, `<id>.contract`, or `undefined` for any other name. */
export function contractIdOf(name: string): string | undefined {
	const bare = name.slice(name.lastIndexOf('/') + 1)
	return bare.endsWith(contractSuffix) && bare.length > contractSuffix.length
		? bare.slice(0, -contractSuffix.length)
		: undefined
}

function sectionKey(title: string): string {
	return title.trim().replace(/\s+/g, ' ').toLowerCase()
}

/** Reads the `contract:` block. A document with any problem has no `value`. */
export function readContract(metadata: Record<string, unknown>): { value?: ReferenceContract; problems: string[] } {
	const block = metadata['contract']
	if (!isRecord(block)) {
		return {
			problems: [
				block === undefined
					? 'has no `contract:` block in its frontmatter'
					: '`contract:` is not a mapping; a contract is a mapping of id, version, and parties, so move any other use of the field to another name, such as `scaffold-contract:`',
			],
		}
	}
	const problems: string[] = []
	const id = block['id']
	if (typeof id !== 'string' || !idPattern.test(id)) {
		problems.push(`id is ${JSON.stringify(id)}; it is one kebab-case segment, such as delegation`)
	}
	const version = block['version']
	if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
		problems.push(`version is ${JSON.stringify(version)}; it is a positive integer`)
	}
	const partiesValue = block['parties']
	const parties: string[] = []
	if (!Array.isArray(partiesValue) || !partiesValue.length) problems.push('parties is not a list of section headings')
	else {
		const seen = new Set<string>()
		for (const party of partiesValue) {
			if (typeof party !== 'string' || !party.trim()) {
				problems.push(`party ${JSON.stringify(party)} is not a heading`)
				continue
			}
			const key = sectionKey(party)
			if (seen.has(key)) problems.push(`party "${party.trim()}" is listed more than once`)
			seen.add(key)
			parties.push(party.trim())
		}
	}
	if (problems.length) return { problems }
	return { value: { id: id as string, version: version as number, parties }, problems }
}

/** The line a brief quotes and a report opens with: `Version: <id>-contract <version>`. */
export function contractVersionLine({ id, version }: Pick<ReferenceContract, 'id' | 'version'>): string {
	return `Version: ${id}-contract ${version}`
}

/**
 * Checks a composed contract: its block, its name, its parties as top-level sections in order, and no version line
 * left in the body. The version guard and the customization rule are separate, since they need more than the document.
 */
export function checkContract(
	name: string,
	metadata: Record<string, unknown>,
	content: string,
): ContractCheckFailure[] {
	const failures: ContractCheckFailure[] = []
	const { value, problems } = readContract(metadata)
	for (const problem of problems) failures.push({ check: 'contract', message: problem })
	const bare = name.slice(name.lastIndexOf('/') + 1)
	if (value && bare !== `${value.id}${contractSuffix}`) {
		failures.push({ check: 'contract', message: `name ${bare} is not ${value.id}${contractSuffix}` })
	}
	if (value) {
		const titles = documentSections(content).map(({ title }) => sectionKey(title))
		const missing = value.parties.filter((party) => !titles.includes(sectionKey(party)))
		if (missing.length) {
			failures.push({
				check: 'parties',
				message: `${missing.length === 1 ? 'party' : 'parties'} ${missing.join(', ')} ${missing.length === 1 ? 'has' : 'have'} no top-level section`,
			})
		}
		const order = value.parties
			.filter((party) => !missing.includes(party))
			.map((party) => titles.indexOf(sectionKey(party)))
		for (let index = 1; index < order.length; index++) {
			if ((order[index] as number) < (order[index - 1] as number)) {
				const present = value.parties.filter((party) => !missing.includes(party))
				failures.push({
					check: 'parties',
					message: `section ${present[index]} comes before ${present[index - 1]}; the parties are in the order the block lists them`,
				})
				break
			}
		}
	}
	const inFence = fenceTracker()
	const line = content.split('\n').find((each) => !inFence(each) && bodyVersionLine.test(each))
	if (line !== undefined) {
		failures.push({
			check: 'version-line',
			message: `the body carries a version line, "${line.trim()}"; the version lives only in the \`contract:\` block`,
		})
	}
	return failures
}

/** A top-level section of a body, heading line included, word for word; `undefined` when the body has none of that title. */
export function sectionText(content: string, title: string): string | undefined {
	const lines = content.split('\n')
	const inFence = fenceTracker()
	const headings = lines.map((line) => {
		if (inFence(line)) return undefined
		return readHeading(line)
	})
	const levels = headings.flatMap((heading) => (heading ? [heading.level] : []))
	if (!levels.length) return undefined
	const top = Math.min(...levels)
	const start = headings.findIndex(
		(heading) => heading?.level === top && sectionKey(heading.title) === sectionKey(title),
	)
	if (start === -1) return undefined
	let end = headings.findIndex((heading, index) => index > start && heading !== undefined && heading.level <= top)
	if (end === -1) end = lines.length
	const section = lines.slice(start, end)
	while (section.length && !(section.at(-1) as string).trim()) section.pop()
	return section.join('\n')
}

function excerptOf(contract: ReferenceContract, section: string): { text: string } {
	const lines = section.replace(/\n$/, '').split('\n')
	while (lines.length && !(lines.at(-1) as string).trim()) lines.pop()
	return { text: `${contractVersionLine(contract)}\n\n${lines.join('\n')}\n` }
}

function topLevelSection(
	content: string,
	path: string,
	address: string,
	given?: Record<string, unknown>,
): { text?: string; problem?: string } | undefined {
	const model = parseInstructionFile(content, path, given)
	if (!model) return undefined
	const found = findInstructionSection(content, path, address, given)
	if (found.status === 'not-opted-in' || found.status === 'repeated-declaration' || found.status === 'not-found')
		return undefined
	if (found.status === 'ambiguous')
		return { problem: `${address} names more than one section: ${found.paths.join(', ')}` }
	if (found.kind !== 'section') return { problem: `${address} names an entry, not a party's section` }
	const top = Math.min(...model.sections.map((section) => section.level))
	const section = model.sections.find((each) => each.idPath === found.idPath)
	if (!section || section.level !== top) return { problem: `${address} is not a top-level section` }
	return { text: found.text }
}

/** The excerpt a brief quotes: the version line, a blank line, then the party's section word for word. */
export function contractExcerpt(
	contract: ReferenceContract,
	content: string,
	party: string,
	given?: Record<string, unknown>,
): { text?: string; problem?: string } {
	const byId = topLevelSection(content, 'contract.md', party, given)
	if (byId?.problem) return byId
	if (byId?.text) return excerptOf(contract, byId.text)
	const listed = contract.parties.find((each) => sectionKey(each) === sectionKey(party))
	if (!listed)
		return { problem: `${party} is not a party of the contract; its parties are ${contract.parties.join(', ')}` }
	const section = sectionText(content, listed)
	if (section === undefined) return { problem: `the contract has no top-level section ${listed}` }
	return excerptOf(contract, section)
}

const plugins: readonly ReferenceTier[] = ['plugin', 'default']

/**
 * The customization rule: when a repo, local, user, managed, or project contribution changes the text, the composed contract
 * must carry a different id or version from the copy the plugin (or skill default) ships, so one version names one text.
 */
export function checkCustomized(resolved: ResolvedReference): ContractCheckFailure[] {
	const { contributions, layers } = resolved.trace
	const customizers = contributions.filter(({ tier }) => !plugins.includes(tier))
	if (!customizers.length) return []
	const shipped = [...contributions].reverse().find(({ tier }) => plugins.includes(tier))
	if (!shipped) return []
	const layer = layers.find(({ path }) => path === shipped.path)
	const base = readContract(layer?.frontmatter ?? {}).value
	const composed = readContract(resolved.metadata ?? {}).value
	if (!base || !composed) return []
	if (base.id !== composed.id || base.version !== composed.version) return []
	return [
		{
			check: 'contract-customized',
			message: `${customizers.map(({ tier, path }) => `${tier} ${path}`).join(', ')} ${customizers.length === 1 ? 'changes' : 'change'} the text but keeps ${contractVersionLine(base)}; give the customized contract its own id or version`,
		},
	]
}

/** The text a version names: the body, with the trailing whitespace of each line and of the whole ignored. */
function contractText(body: string): string {
	return body
		.split('\n')
		.map((line) => line.trimEnd())
		.join('\n')
		.trim()
}

/**
 * The version guard for one contract file: compares it with its copy at a baseline, such as a git ref. Text that
 * changed needs a higher version; a file the baseline lacks, or one that was not a contract there, passes.
 */
export function checkContractVersion(
	file: string,
	current: string,
	baseline: string | undefined,
	since: string,
): ContractCheckFailure[] {
	if (baseline === undefined) return []
	const warn = () => {}
	const before = parseDocument(baseline, warn)
	const after = parseDocument(current, warn)
	const old = readContract(before.metadata).value
	const now = readContract(after.metadata).value
	if (!old || !now || old.id !== now.id) return []
	if (now.version < old.version) {
		return [
			{
				check: 'contract-version',
				message: `${file}: version ${now.version} is lower than ${old.version} at ${since}`,
			},
		]
	}
	if (now.version === old.version && contractText(before.body) !== contractText(after.body)) {
		return [
			{
				check: 'contract-version',
				message: `${file}: the text changed since ${since} but the version is still ${now.version}; raise it`,
			},
		]
	}
	return []
}

/** One line of a report that is not what the contract asks for. */
export type ContractReportFailure = {
	/** The line's number in the report, counted from 1; the line after the last when the report ends early. */
	line: number
	expected: string
	found?: string
}

const reportStatus = /^Status:\s*(done|blocked)\s*$/
const reportModel = /^Model:\s*\S/

/**
 * Checks a report opens, after any blank lines, with the exact version line, a `Model:` line, and `Status: done` or
 * `Status: blocked`, in that order. Gives the first line that is wrong, or none when the report passes.
 */
export function checkContractReport(
	contract: Pick<ReferenceContract, 'id' | 'version'>,
	report: string,
): { status?: 'done' | 'blocked'; failure?: ContractReportFailure } {
	const lines = report.replace(/\r\n/g, '\n').split('\n')
	let index = lines.findIndex((line) => line.trim())
	if (index === -1) index = lines.length
	const expected: { text: string; test: (line: string) => boolean }[] = [
		{ text: contractVersionLine(contract), test: (line) => line.trimEnd() === contractVersionLine(contract) },
		{ text: 'Model: <the model that ran the work>', test: (line) => reportModel.test(line) },
		{ text: 'Status: done or Status: blocked', test: (line) => reportStatus.test(line) },
	]
	for (const [offset, { text, test }] of expected.entries()) {
		const line = lines[index + offset]
		if (line === undefined || !test(line)) {
			return {
				failure: {
					line: index + offset + 1,
					expected: text,
					...(line === undefined ? {} : { found: line }),
				},
			}
		}
	}
	const status = reportStatus.exec(lines[index + 2] as string)?.[1] as 'done' | 'blocked'
	return { status }
}
