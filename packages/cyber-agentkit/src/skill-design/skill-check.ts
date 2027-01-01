import type { KnownName } from '../references/reference-loads.js'
import { builtInAspects } from './built-in-aspects.js'
import { type AspectToCheck, mergeChecks, type SkillCheckReport } from './check-skill.js'
import { checkEffects, effectChecks } from './effect-checks.js'
import { checkInstructionLanguage, usesInstructionLanguage } from './instruction-checks.js'
import { checkLayout } from './layout-checks.js'
import { checkLoads } from './load-checks.js'
import { isNameOnly } from './name-only-skills.js'
import { checkPortability, portabilityChecks } from './portability-checks.js'
import { checkReferenceLinks } from './reference-link-checks.js'
import { checkRepeatedGuidance } from './repeated-guidance-checks.js'
import type { ScriptRun } from './run-check-script.js'
import { checkShape, checkShapeBody } from './shape-checks.js'
import { checkSharedSections } from './shared-section-checks.js'
import type { LoadedAspect } from './skill-aspects.js'
import type { SkillFiles } from './skill-files.js'
import { checkSpec } from './spec-checks.js'
import { checkTrigger } from './trigger-checks.js'

const builtInCode: Record<
	string,
	(
		skill: SkillFiles,
		known?: KnownName,
		resolve?: (name: string) => string | undefined,
		siblings?: SkillFiles[],
		assetFile?: (name: string) => string | undefined,
	) => AspectToCheck['reported']
> = {
	specification: checkSpec,
	shape: (skill, known, resolve, siblings) => [
		...checkShape(skill),
		...checkLayout(skill),
		...checkShapeBody(skill),
		checkLoads(skill, known),
		checkReferenceLinks(skill, known),
		checkSharedSections(skill, resolve),
		checkRepeatedGuidance(skill, siblings),
	],
	trigger: checkTrigger,
	'instruction-language': (skill, _known, _resolve, _siblings, assetFile) => checkInstructionLanguage(skill, assetFile),
}

/**
 * Checks a skill against the built-in aspects and every swappable one, running each one's check script. `known`
 * says which names resolve to a reference where the skill is checked, for SHP-20; `resolve` gives a named reference's content, for SHP-22; `assetFile` the file of an `asset:` target; `siblings` are the other skills beside it, for SHP-25.
 */
export function checkSkill(
	skill: SkillFiles,
	swappable: LoadedAspect[],
	run: (script: string, folder: string) => ScriptRun,
	known?: KnownName,
	resolve?: (name: string) => string | undefined,
	siblings?: SkillFiles[],
	assetFile?: (name: string) => string | undefined,
): SkillCheckReport {
	const kind = isNameOnly(skill) ? 'name-only' : 'matched'
	// A skill that does not opt in to the instruction language gets no check of it, so its report is as it was before.
	const opted = usesInstructionLanguage(skill)
	const aspects: AspectToCheck[] = builtInAspects
		.filter(({ aspect }) => aspect !== 'instruction-language' || opted)
		.map(({ aspect, checks }) => {
			const skipped = Object.fromEntries(
				checks
					.filter(({ appliesTo }) => appliesTo !== undefined && appliesTo !== kind)
					.map(({ id }) => [id, kind === 'name-only' ? 'the skill is name-only' : 'the skill is not name-only']),
			)
			return {
				aspect,
				implementation: 'built in',
				checks: checks.map(({ appliesTo: _, ...check }) => check),
				reported: builtInCode[aspect]?.(skill, known, resolve, siblings, assetFile),
				...(Object.keys(skipped).length ? { skipped } : {}),
			}
		})
	// Only a skill that declares an effect, or whose scripts make one, gets a report of its effects (#749).
	const effects = checkEffects(skill)
	if (effects) aspects.push({ aspect: 'effects', implementation: 'built in', checks: effectChecks, reported: effects })
	const portability = checkPortability(skill)
	if (portability)
		aspects.push({
			aspect: 'portability',
			implementation: 'built in',
			checks: portabilityChecks,
			reported: portability,
		})
	for (const loaded of swappable) {
		const entry: AspectToCheck = {
			aspect: loaded.aspect,
			implementation: loaded.implementation,
			checks: loaded.checks,
			reported: undefined,
		}
		if (loaded.problem) {
			entry.problem = loaded.problem
			entry.broken = true
		} else if (loaded.checkScript) {
			const ran = run(loaded.checkScript, skill.folder)
			if ('outcomes' in ran) entry.reported = ran.outcomes
			else {
				entry.problem = ran.problem
				entry.broken = ran.broken
			}
		}
		aspects.push(entry)
	}
	const name =
		typeof skill.frontmatter?.['name'] === 'string' ? (skill.frontmatter['name'] as string) : skill.folderName
	return mergeChecks(name, aspects)
}
