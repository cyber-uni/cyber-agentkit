import type { CheckOutcome } from './skill-check-types.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import { type SkillOwner, skillOwners } from './skill-owner.js'

/**
 * The body of an aspect's check script: `node <script> <skill folder> [--owner own|theirs]` prints
 * `{"checks": [...]}` and exits 0 whatever it found; `skill check` decides the exit code. `--owner` says whose skill
 * is checked (#559), `own` when it is not given.
 */
export function checkScriptMain(
	check: (skill: SkillFiles, owner: SkillOwner) => CheckOutcome[],
	argv = process.argv,
): number {
	const folder = argv[2]
	const flag = argv.indexOf('--owner', 3)
	const named = flag < 0 ? undefined : argv[flag + 1]
	if (named !== undefined && !skillOwners.includes(named as SkillOwner)) {
		process.stderr.write(`error: no --owner ${named}; use ${skillOwners.join(' or ')}\n`)
		return 1
	}
	const owner = (named ?? 'own') as SkillOwner
	const skill = folder === undefined ? undefined : readSkill(folder)
	if (!skill) {
		process.stderr.write(`error: no SKILL.md in ${folder ?? '(no folder given)'}\n`)
		return 1
	}
	process.stdout.write(`${JSON.stringify({ checks: check(skill, owner) })}\n`)
	return 0
}
