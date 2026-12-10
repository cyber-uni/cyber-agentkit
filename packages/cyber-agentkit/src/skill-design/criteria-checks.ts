import type { CheckOutcome } from './skill-check-types.js'
import { criteriaItems, type SkillFiles } from './skill-files.js'
import type { SkillOwner } from './skill-owner.js'

/** The line a CRI-1 failure asks for, so the author sees what to add. */
const itemLine = '`- **C1.** <a statement true or false of the result>`'
const addItem = `add at least one item as ${itemLine}`
const doneWhenSection = `\`## Done when\`, then at least one item as ${itemLine}`

/**
 * The first sentence of `SKILL.md`'s body that states a done condition in prose, by the words "done when", such as
 * "The session is done when the frontier is empty."; code and headings do not count. `undefined` when none does (#559).
 */
export function proseDoneCondition(skill: SkillFiles): string | undefined {
	const prose = skill.body
		.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, '')
		.split('\n')
		.filter((line) => !/^\s*#/.test(line))
		.join('\n')
		.replace(/`[^`\n]*`/g, (code) => code.replace(/done when/gi, ''))
	for (const paragraph of prose.split(/\n\s*\n/)) {
		const text = paragraph.replace(/\s+/g, ' ').trim()
		const sentence = text.split(/(?<=[.!?])\s+(?=[A-Z*_"'(])/).find((part) => /\bdone when\b/i.test(part))
		if (sentence) return sentence
	}
	return undefined
}

/** Whether the skill has eval cases, whose outcome cases `skill test` grades by criterion ID. */
const hasEvalCases = (skill: SkillFiles) => skill.files.some((path) => /^evals\/(?:.*\/)?evals\.yaml$/.test(path))

/**
 * CRI-1 when there is no item: it passes on a done condition stated in prose, with CRI-2 failing as a warning since the
 * prose has no IDs for `skill test` to grade; with none at all, it fails as critical, or as a warning on someone else's
 * skill that has no eval cases (#559).
 */
function withoutItems(skill: SkillFiles, sectionFound: boolean, owner: SkillOwner): CheckOutcome[] {
	const file = 'SKILL.md'
	const stated = proseDoneCondition(skill)
	if (stated)
		return [
			{ id: 'CRI-1', status: 'pass', message: `the done condition is stated in prose: "${stated}"` },
			{
				id: 'CRI-2',
				status: 'fail',
				severity: 'warning',
				message: `the done condition is stated in prose ("${stated}") with no \`C<n>\` IDs, so \`skill test\` cannot grade it; restate it, keeping what it asks, ${sectionFound ? `under \`## Done when\` as ${itemLine}` : `as ${doneWhenSection}`}`,
				file,
			},
		]
	const message = sectionFound
		? `\`## Done when\` lists no item, and no reference file the body links has a \`## Done when\` that does; ${addItem}`
		: `there is no \`## Done when\` section, and every skill needs one; add it as the last section of SKILL.md: ${doneWhenSection}`
	const theirs = owner === 'theirs' && !hasEvalCases(skill)
	return [
		{
			id: 'CRI-1',
			status: 'fail',
			...(theirs ? { severity: 'warning' as const } : {}),
			message: theirs
				? `${message} (a warning: the skill is someone else's and has no eval cases, so nothing here grades by criterion)`
				: message,
			file,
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
