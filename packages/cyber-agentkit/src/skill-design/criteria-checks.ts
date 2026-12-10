import type { CheckOutcome } from './skill-check-types.js'
import { criteriaItems, type SkillFiles } from './skill-files.js'
import type { SkillOwner } from './skill-owner.js'

/** The line a CRI-1 failure asks for, so the author sees what to add. */
const itemLine = '`- **C1.** <a statement true or false of the result>`'
const addItem = `add at least one item as ${itemLine}`
const doneWhenSection = `\`## Done when\`, then at least one item as ${itemLine}`

/** Whether the skill has eval cases, whose outcome cases `skill test` grades by criterion ID. */
const hasEvalCases = (skill: SkillFiles) => skill.files.some((path) => /^evals\/(?:.*\/)?evals\.yaml$/.test(path))

/**
 * CRI-1 when there is no item: it fails as critical, or as a warning on someone else's skill that has no eval cases
 * (#559). A done condition stated in prose also counts, in any language, but only reading the skill can tell one, so the
 * message hands that to `/skill check`, which reports CRI-1 as a pass and CRI-2 as a warning when it finds one.
 */
function withoutItems(skill: SkillFiles, sectionFound: boolean, owner: SkillOwner): CheckOutcome[] {
	const missing = sectionFound
		? `\`## Done when\` lists no item, and no reference file the body links has a \`## Done when\` that does; ${addItem}`
		: `there is no \`## Done when\` section, and every skill needs one; add it as the last section of SKILL.md: ${doneWhenSection}`
	const theirs = owner === 'theirs' && !hasEvalCases(skill)
	const grade = theirs
		? " (a warning: the skill is someone else's and has no eval cases, so nothing here grades by criterion)"
		: ''
	return [
		{
			id: 'CRI-1',
			status: 'fail',
			...(theirs ? { severity: 'warning' as const } : {}),
			message: `${missing}${grade}. A done condition stated in prose, in any language, also counts: \`/skill check\` decides that by reading SKILL.md`,
			file: 'SKILL.md',
		},
		{ id: 'CRI-2', status: 'not-checked', message: 'there are no items to check' },
	]
}

/**
 * CRI-1 and CRI-2, the default Criteria aspect's script checks. The items are those of `SKILL.md`'s `## Done when` and of
 * the `## Done when` of each reference file its body links, so a router skill keeps each command's criteria in its
 * command file (#337). `owner` says whose skill is checked; a missing done condition costs less on someone else's (#559).
 */
export function checkCriteria(skill: SkillFiles, owner: SkillOwner = 'own'): CheckOutcome[] {
	const file = 'SKILL.md'
	const items = criteriaItems(skill)
	if (!items?.ids.length) return withoutItems(skill, items !== undefined, owner)
	const files = [...new Set(items.items.map((item) => item.file))]
	const where = (name: string) => (files.length > 1 ? ` in ${name}` : '')
	const missing = files.flatMap((name) => {
		const numbers = items.items
			.filter((item) => item.file === name)
			.flatMap((item, index) => (item.id === undefined ? [index + 1] : []))
		return numbers.length ? [`item ${numbers.join(', ')}${where(name)} has no \`C<n>\` ID`] : []
	})
	const filesOf = new Map<string, string[]>()
	for (const item of items.items) {
		if (item.id === undefined) continue
		filesOf.set(item.id, [...(filesOf.get(item.id) ?? []), item.file])
	}
	const repeated = [...filesOf].flatMap(([id, inFiles]) => {
		if (inFiles.length < 2) return []
		const distinct = [...new Set(inFiles)]
		return [`${id} appears more than once${files.length > 1 ? ` (in ${distinct.join(', ')})` : ''}`]
	})
	const problems = [...missing, ...repeated]
	const firstFile = items.items.find((item) => item.id === undefined || (filesOf.get(item.id)?.length ?? 0) > 1)?.file
	return [
		{ id: 'CRI-1', status: 'pass' },
		problems.length
			? { id: 'CRI-2', status: 'fail', message: problems.join('; '), file: firstFile ?? file }
			: { id: 'CRI-2', status: 'pass' },
	]
}
