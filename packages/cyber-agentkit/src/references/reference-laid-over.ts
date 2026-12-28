import type { InstructionEdge, InstructionModel } from '../instruction-language/instruction-model.js'
import { extendsCallProblem, extendsFunctions, readCalls } from '../instruction-language/laid-over.js'
import type { WarnFn } from './reference-codes.js'
import { hasBody } from './reference-document.js'
import { modelOf } from './reference-model.js'
import { namePattern } from './reference-name.js'
import { type ExtendsStep, readExtends } from './reference-stack.js'

export type WrittenSteps = {
	/** What the file is built on: its laid-over list when that has an item left, else its front matter `extends`. */
	steps: ExtendsStep[] | undefined
	/** The front matter `extends` a list stands over: it counts when no item of the list can be used (statement-override R271). */
	olderSteps?: ExtendsStep[]
	/** The steps are a laid-over list. */
	listed: boolean
}

/**
 * What a file is laid over, as steps: an opted-in file's `ail.extends`, else the front matter `extends`. `name` is the
 * reference the file answers, and `resolving` the one being loaded, whose default is the only one there is.
 */
export function writtenSteps(
	file: { metadata: Record<string, unknown>; model: InstructionModel | undefined; name: string; resolving: string },
	warn: WarnFn,
): WrittenSteps {
	const { metadata, model, name, resolving } = file
	const older = readExtends(metadata['extends'], warn)
	const items = model?.edges.filter(({ relation }) => relation === 'extends') ?? []
	const own = { own: true }
	for (const { code, message } of model?.problems ?? [])
		if (code === extendsCallProblem) warn('extends-call-invalid', message, own)
	const steps = items.flatMap((edge) => {
		const step = listedStep(edge, name, resolving)
		if (typeof step !== 'string') return [step]
		warn('extends-item-skipped', `\`${edge.target}\` in \`ail.extends\` ${step}; that item is skipped`, own)
		return []
	})
	if (steps.length === 0) return { steps: older, listed: false }
	if (metadata['extends'] !== undefined)
		warn(
			'extends-written-twice',
			'it writes both `ail.extends` and the front matter `extends`; `ail.extends` counts, so remove the other',
			own,
		)
	return { steps, listed: true, ...(older ? { olderSteps: older } : {}) }
}

/** `writtenSteps` of a file read for a write, which says nothing of what is wrong with it. */
export function stepsOfFile(document: { metadata: Record<string, unknown>; body: string }, name: string): WrittenSteps {
	const { metadata, body } = document
	return writtenSteps({ metadata, model: modelOf(metadata, body), name, resolving: name }, () => {})
}

/** Whether a body holds text of the guide: the comment that opts in and holds the list of `listed`'s model is none. */
export const holdsText = (body: string, listed: InstructionModel | undefined): boolean =>
	hasBody(listed?.optIn === 'comment' ? body.replace(/^\s*<!--[\s\S]*?-->/, '') : body)

/** `holdsText` of a file as it is written. */
export function hasTextIn({ metadata, body }: { metadata: Record<string, unknown>; body: string }): boolean {
	const model = modelOf(metadata, body)
	return holdsText(body, model?.edges.some(({ relation }) => relation === 'extends') ? model : undefined)
}

/** An item of the list as a step, or why it can never name a file a guide is laid over (statement-override R271). */
function listedStep(edge: InstructionEdge, name: string, resolving: string): ExtendsStep | string {
	const { parsed, reference, calls } = edge
	const isFunction = (extendsFunctions as readonly string[]).includes(edge.target)
	const hint = isFunction ? `; a call has brackets of its own, as in \`[[${edge.target}, house]]\`` : ''
	if (reference === undefined || parsed.kind !== 'reference' || parsed.invalid)
		return `is no short key of an import and no \`ref:<plugin>/<name>\`${hint}`
	const [target, asked, ...rest] = reference.split('/') as [string, string | undefined, ...string[]]
	if (asked === undefined) return 'names no plugin; write `ref:<plugin>/<name>`'
	if (rest.length > 0 || !namePattern.test(target) || !namePattern.test(asked)) return 'is not `<plugin>/<name>`'
	const step: ExtendsStep = { target, item: true }
	if (target === 'default') {
		if (asked !== resolving) return `names a default of another name than ${resolving}, which is the only one there is`
	} else if (asked !== name) step.name = asked
	const written = edge.standsFor ?? edge.target
	const at = written.indexOf('#')
	const { merge, noBase } = readCalls(calls)
	if (noBase) step.extends = []
	if (at !== -1) {
		step.sections = [{ heading: written.slice(at), address: true, ...(merge ? { merge } : {}) }]
		// The operation is the section's alone (statement-override R294), and the file adds nothing else.
		if (merge) step.merge = 'patch'
	} else if (merge) step.merge = merge
	return step
}
