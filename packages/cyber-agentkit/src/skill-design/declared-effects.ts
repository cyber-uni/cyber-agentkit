import type { SkillFiles } from './skill-files.js'
import type { SandboxSettings } from './test-sandbox.js'

/**
 * The effects a skill declares (#749): what a run of it changes outside its own files, such as `system:power` or
 * `net:github-write`, in `metadata.effects`. The Agent Skills spec makes each `metadata` value a string, so they are one
 * string of names separated by spaces, as `metadata.references` is.
 */
export const declaredEffectsKey = 'effects'

const effectName = /^[a-z][a-z0-9-]*:[a-z][a-z0-9-]*$/

/** The effects in the front matter, or why they cannot be read. A skill that declares none has an empty list. */
export function readDeclaredEffects(skill: Pick<SkillFiles, 'frontmatter'>): { effects: string[]; problem?: string } {
	const metadata = skill.frontmatter?.['metadata']
	const value =
		metadata && typeof metadata === 'object' && !Array.isArray(metadata)
			? (metadata as Record<string, unknown>)[declaredEffectsKey]
			: undefined
	if (value === undefined) return { effects: [] }
	if (typeof value !== 'string')
		return {
			effects: [],
			problem: `\`metadata.${declaredEffectsKey}\` is not a string; the Agent Skills spec makes each \`metadata\` value a string, so list the names separated by spaces`,
		}
	const effects = [...new Set(value.split(/\s+/).filter(Boolean))]
	const bad = effects.filter((name) => !effectName.test(name))
	return bad.length
		? {
				effects: effects.filter((name) => effectName.test(name)),
				problem: `\`metadata.${declaredEffectsKey}\` names ${bad.join(', ')}, which is not \`<area>:<effect>\`, such as \`system:power\``,
			}
		: { effects }
}

/** Whether an effect is on the system itself, which no folder or network limit holds. */
export const isSystemEffect = (effect: string): boolean => effect.startsWith('system:')

/**
 * Why a skill's runs may not start, or undefined when they may: it declares a system effect, and they go without a
 * sandbox, so nothing but the stand-ins on `PATH` is between a run and that effect. `contained` is false for a backend
 * that runs each case itself, out of reach of the sandbox settings.
 */
export function unsandboxedEffectProblem(
	skill: Pick<SkillFiles, 'frontmatter'>,
	settings: SandboxSettings,
	contained = true,
): string | undefined {
	if (contained && settings.shell.sandbox && settings.scripts.sandbox) return undefined
	const system = readDeclaredEffects(skill).effects.filter(isSystemEffect)
	if (!system.length) return undefined
	return contained
		? `the skill declares ${system.join(', ')}, and these sandbox settings run commands with no sandbox, so a run could make the effect; run it with --sandbox default`
		: `the skill declares ${system.join(', ')}, and this backend runs each case without skill test's sandbox, so a run could make the effect; run it on promptfoo`
}
