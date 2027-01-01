import { commandStubs } from './command-stubs.js'
import { readDeclaredEffects } from './declared-effects.js'
import { type EffectCall, effectCalls, isScript, knownEffects, takesOverride } from './effect-calls.js'
import { readEvalSuite, suiteCases } from './eval-suite.js'
import type { AspectCheck, CheckOutcome } from './skill-check-types.js'
import { readText, type SkillFiles } from './skill-files.js'

/**
 * The checks of the effects aspect (#749). They are warnings, and a skill that declares no effect and whose scripts make
 * none that a script can find gets no report of them, so it is checked as before.
 */
export const effectChecks: AspectCheck[] = [
	{
		id: 'EFF-1',
		how: 'script',
		severity: 'warning',
		statement:
			'Each effect the skill declares in `metadata.effects` is made by one script of the skill, which calls the command by its name and takes an override or a dry-run switch from the environment.',
	},
	{
		id: 'EFF-2',
		how: 'script',
		severity: 'warning',
		statement:
			'Each outcome case of a skill that declares effects stubs the commands that make them, or is marked `effects: outside`, or `effects: none` when it reaches none.',
	},
	{
		id: 'EFF-3',
		how: 'script',
		severity: 'warning',
		statement:
			'No script of the skill makes an effect on the system, or publishes or merges, that the skill does not declare.',
	},
]

type Script = { file: string; text: string; calls: EffectCall[] }

/** The scripts a run may use: not the skill's evals, nor the scripts' own tests. */
function scriptsOf(skill: SkillFiles): Script[] {
	return skill.files.flatMap((file) => {
		if (file.startsWith('evals/') || /\.(test|spec)\.[^/]+$/.test(file)) return []
		const text = readText(skill, file)
		return text !== undefined && isScript(file, text) ? [{ file, text, calls: effectCalls(file, text) }] : []
	})
}

/** What keeps one declared effect from going through one script a test can hold back, or undefined. */
function adapterProblem(effect: string, scripts: Script[]): { message: string; file?: string } | undefined {
	const callers = scripts.filter(({ calls }) => calls.some((call) => call.effect === effect))
	const [first] = callers
	if (!first)
		return scripts.some(({ text }) => takesOverride(text))
			? undefined
			: {
					message: `${effect}: no script of the skill takes an override or a dry-run switch from the environment; make the effect through one script command that does`,
				}
	if (callers.length > 1)
		return {
			message: `${effect}: ${callers.map(({ file }) => file).join(', ')} each make it; make it through one script command`,
			file: first.file,
		}
	const byPath = first.calls.find((call) => call.effect === effect && call.path)
	if (byPath)
		return {
			message: `${effect}: ${first.file}:${byPath.line} calls ${byPath.path} by its path, which no stub replaces; call ${byPath.command} by its name`,
			file: first.file,
		}
	return takesOverride(first.text)
		? undefined
		: {
				message: `${effect}: ${first.file} takes no override or dry-run switch from the environment, such as \`\${MY_SKILL_CMD:-<command>}\``,
				file: first.file,
			}
}

/** What a case that stubs `stubbed` leaves of an effect: the commands still real, or a word for it. */
function notStubbed(effect: string, scripts: Script[], stubbed: string[]): string | undefined {
	const called = [
		...new Set(
			scripts.flatMap(({ calls }) => calls.filter((call) => call.effect === effect).map((call) => call.command)),
		),
	]
	if (called.length) {
		const left = called.filter((command) => !stubbed.includes(command))
		return left.length ? `${effect} (${left.join(', ')})` : undefined
	}
	// No script was seen to make the effect, so which command does is known only from the list of known ones, or not at all.
	const known = knownEffects[effect]?.map(({ name }) => name)
	return stubbed.some((command) => !known || known.includes(command)) ? undefined : effect
}

/** EFF-1 to EFF-3, or undefined when the skill declares no effect and none was found in its scripts. */
export function checkEffects(skill: SkillFiles): CheckOutcome[] | undefined {
	const { effects, problem } = readDeclaredEffects(skill)
	const scripts = scriptsOf(skill)
	const undeclared = scripts.flatMap(({ file, calls }) =>
		calls.filter((call) => !effects.includes(call.effect)).map((call) => ({ file, ...call })),
	)
	if (!effects.length && !problem && !undeclared.length) return undefined
	const outcomes: CheckOutcome[] = []
	if (!effects.length && !problem)
		outcomes.push(
			...['EFF-1', 'EFF-2'].map(
				(id): CheckOutcome => ({ id, status: 'skipped', message: 'the skill declares no effect' }),
			),
		)
	else {
		const adapters = effects.flatMap((effect) => adapterProblem(effect, scripts) ?? [])
		const messages = [...(problem ? [problem] : []), ...adapters.map(({ message }) => message)]
		outcomes.push(
			messages.length
				? {
						id: 'EFF-1',
						status: 'fail',
						message: messages.join('; '),
						file: (problem ? undefined : adapters.find(({ file }) => file)?.file) ?? 'SKILL.md',
					}
				: { id: 'EFF-1', status: 'pass' },
			checkCases(skill, effects, scripts),
		)
	}
	outcomes.push(
		undeclared.length
			? {
					id: 'EFF-3',
					status: 'fail',
					message: `${undeclared.map(({ file, line, command, effect }) => `${file}:${line} calls ${command} (${effect})`).join('; ')}; declare the effect in \`metadata.effects\`, as one string of names separated by spaces`,
					file: undeclared[0]?.file as string,
				}
			: { id: 'EFF-3', status: 'pass' },
	)
	return outcomes
}

function checkCases(skill: SkillFiles, effects: string[], scripts: Script[]): CheckOutcome {
	const suite = readEvalSuite(skill.folder)
	if ('problem' in suite)
		return suite.code === 'no-cases'
			? { id: 'EFF-2', status: 'skipped', message: 'the skill has no eval file' }
			: { id: 'EFF-2', status: 'not-checked', message: 'the eval cases cannot be read' }
	const open = suiteCases(suite, `${skill.folder}/evals`).flatMap((item) => {
		if (item.kind !== 'outcome' || item.item.effects !== undefined) return []
		const stubbed = commandStubs(item.item.stubs)
		const left = effects.flatMap((effect) => notStubbed(effect, scripts, stubbed) ?? [])
		return left.length ? [`case ${item.id}: ${left.join(', ')}`] : []
	})
	return open.length
		? {
				id: 'EFF-2',
				status: 'fail',
				message: `${open.join('; ')} is not stubbed; list the command in the case's \`stubs.commands\`, or mark the case \`effects: outside\`, or \`effects: none\` when it reaches no effect`,
				file: 'evals/evals.yaml',
			}
		: { id: 'EFF-2', status: 'pass' }
}
