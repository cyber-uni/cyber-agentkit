import { splitCommas } from './annotations.js'

/** The functions of a call in `extends` that say how a file applies; the reference system calls them merge operations. */
const mergeFunctions = ['patch', 'combine', 'replace', 'remove'] as const

/** The functions a call in `extends` knows (design D17). `no-base` gives a file without what its plugin builds on. */
export const extendsFunctions = [...mergeFunctions, 'no-base'] as const
export type InstructionExtendsFunction = (typeof extendsFunctions)[number]

/** Whether a word is a function of a call in `extends`. */
export const isExtendsFunction = (value: string): value is InstructionExtendsFunction =>
	(extendsFunctions as readonly string[]).includes(value)
/** The problem a call that means nothing is reported as. */
export const extendsCallProblem = 'invalid-extends-call' as const

const isMergeFunction = (value: InstructionExtendsFunction) => (mergeFunctions as readonly string[]).includes(value)

/** An item of the list as it is written: a target with the offset it starts at, when that is known, or a call. */
export type LaidOverItem = { text: string; start?: number } | LaidOverItem[]

/** A target of the list, and the known functions of the calls it stands in, outermost first. */
export type LaidOverTarget = { target: string; start?: number; calls: InstructionExtendsFunction[] }

/** One written item in the comment's form: `base`, or `[combine, house]`. Text whose brackets do not close is a target. */
export function parseLaidOverItem(text: string, start?: number): LaidOverItem {
	const lead = text.length - text.trimStart().length
	const own = text.trim()
	const at = start === undefined ? undefined : start + lead
	if (!own.startsWith('[') || !own.endsWith(']') || own.length < 2) {
		return { text: own, ...(at === undefined ? {} : { start: at }) }
	}
	return parseLaidOverList(own.slice(1, -1), at === undefined ? undefined : at + 1)
}

/** A list in the comment's form, without its outer brackets: the items between its commas, empty ones left out. */
export function parseLaidOverList(text: string, start?: number): LaidOverItem[] {
	return splitCommas(text, true)
		.filter((part) => part.text.trim() !== '')
		.map((part) => parseLaidOverItem(part.text, start === undefined ? undefined : start + part.start))
}

/** A list in front matter, as YAML reads it: a string in the comment's form, or a list whose own lists are calls. */
export function laidOverValue(value: unknown): LaidOverItem[] {
	if (value === undefined || value === null) return []
	if (typeof value === 'string') return parseLaidOverList(value)
	if (!Array.isArray(value)) return [{ text: JSON.stringify(value) }]
	const item = (one: unknown): LaidOverItem =>
		Array.isArray(one)
			? one.map(item)
			: typeof one === 'string'
				? parseLaidOverItem(one)
				: { text: JSON.stringify(one) }
	return value.map(item)
}

/**
 * The targets of a list in order, each with its calls, and what is wrong with a call (statement-override R289, R291,
 * R292): one that names no known function leaves its targets as if it were not there, one with no target gives nothing,
 * and a merge operation around another means nothing.
 */
export function laidOverTargets(items: readonly LaidOverItem[]): { targets: LaidOverTarget[]; problems: string[] } {
	const targets: LaidOverTarget[] = []
	const problems: string[] = []
	const visit = (item: LaidOverItem, calls: InstructionExtendsFunction[]) => {
		if (!Array.isArray(item)) {
			targets.push({ target: item.text, ...(item.start === undefined ? {} : { start: item.start }), calls })
			return
		}
		const [head, ...rest] = item
		const name = head === undefined || Array.isArray(head) ? undefined : head.text
		const inner = name === undefined ? item : rest
		if (inner.length === 0) {
			problems.push(`the call \`[${name ?? ''}]\` in \`extends\` has no target, so nothing applies for it`)
			return
		}
		if (name === undefined || !isExtendsFunction(name)) {
			problems.push(
				`${name === undefined ? 'a call in `extends` starts with no function' : `\`${name}\` in \`extends\` is no function`}, so its targets apply as if they stood without it; the functions are ${extendsFunctions.join(', ')}`,
			)
			for (const one of inner) visit(one, calls)
			return
		}
		const outer = isMergeFunction(name) ? calls.find(isMergeFunction) : undefined
		if (outer !== undefined)
			problems.push(`\`${outer}\` around \`${name}\` in \`extends\` means nothing: \`${outer}\` counts, so keep one`)
		for (const one of inner) visit(one, [...calls, name])
	}
	for (const item of items) visit(item, [])
	return { targets, problems }
}

/** What the calls around a target say: the one merge operation that counts, and whether it comes without its base. */
export function readCalls(calls: readonly InstructionExtendsFunction[] = []) {
	const merge = calls.find(isMergeFunction) as (typeof mergeFunctions)[number] | undefined
	return { ...(merge === undefined ? {} : { merge }), noBase: calls.includes('no-base') }
}
