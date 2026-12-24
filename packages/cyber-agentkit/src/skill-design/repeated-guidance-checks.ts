import { readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { isCurrentCopy, pluginRootOf } from '../references/reference-bundle.js'
import { skillsIn } from '../skills/skill-folder.js'
import type { CheckOutcome } from './skill-check-types.js'
import { readSkill, type SkillFiles } from './skill-files.js'

/** How many words in a row two skills must share to count as one passage (a long passage, about a short paragraph). */
export const passageWords = 40

/** The Markdown an agent loads from a skill: `SKILL.md` and the files under `references/`. */
function loadedText(skill: SkillFiles): { file: string; text: string }[] {
	const paths = skill.files.filter(
		(path) => path === 'SKILL.md' || (path.startsWith('references/') && /\.mdx?$/i.test(path)),
	)
	return paths.map((file) => ({
		file,
		text: file === 'SKILL.md' ? skill.body : readFileSync(join(skill.folder, file), 'utf8'),
	}))
}

const wordsOf = (text: string) =>
	text
		.replace(/```[\s\S]*?```/g, ' ')
		.toLowerCase()
		.split(/[^\p{L}\p{N}`_-]+/u)
		.filter(Boolean)

export type RepeatedPassage = { sibling: string; file: string; siblingFile: string; words: number; opening: string }

/**
 * The passages of `skill` that a sibling skill repeats word for word, ignoring line breaks and case: each run of at
 * least `passageWords` words that both carry (#499). A skill that links a shared reference carries none of it, so it
 * never matches. Nor does a current copy `reference defaults` writes of a reference the skill's plugin owns: it is that
 * shared reference (#784). A passage the skill writes itself still matches one in a sibling's copy.
 */
export function repeatedPassages(skill: SkillFiles, siblings: SkillFiles[]): RepeatedPassage[] {
	const found: RepeatedPassage[] = []
	const pluginRoot = pluginRootOf(skill.folder)
	const mine = loadedText(skill)
		.filter(({ file }) => pluginRoot === undefined || !isCurrentCopy(skill.folder, file, pluginRoot))
		.map((item) => ({ ...item, words: wordsOf(item.text) }))
	for (const sibling of siblings) {
		const name =
			typeof sibling.frontmatter?.['name'] === 'string' ? (sibling.frontmatter['name'] as string) : sibling.folderName
		const theirs = loadedText(sibling).map((item) => ({ ...item, words: wordsOf(item.text) }))
		const index = new Map<string, string>()
		for (const item of theirs)
			for (let i = 0; i + passageWords <= item.words.length; i++)
				index.set(item.words.slice(i, i + passageWords).join(' '), item.file)
		for (const item of mine) {
			let i = 0
			while (i + passageWords <= item.words.length) {
				const hit = index.get(item.words.slice(i, i + passageWords).join(' '))
				if (hit === undefined) {
					i++
					continue
				}
				let end = i + passageWords
				while (end < item.words.length && index.has(item.words.slice(end - passageWords + 1, end + 1).join(' '))) end++
				found.push({
					sibling: name,
					file: item.file,
					siblingFile: hit,
					words: end - i,
					opening: item.words.slice(i, i + 8).join(' '),
				})
				i = end
			}
		}
	}
	return found
}

/** The other skills in the folder that holds `skill`: its siblings in one plugin or repository. */
export function siblingSkills(skill: SkillFiles): SkillFiles[] {
	return skillsIn([dirname(skill.folder)])
		.filter((found) => basename(found.folder) !== skill.folderName)
		.flatMap((found) => readSkill(found.folder) ?? [])
}

/**
 * SHP-25 (#499), a warning: a long passage the skill repeats from a sibling skill loads twice in a session that loads
 * both. It names the sibling and the passage. It never fails the check: the author may move the passage to a shared
 * reference both skills load.
 */
export function checkRepeatedGuidance(skill: SkillFiles, siblings: SkillFiles[] = []): CheckOutcome {
	const found = repeatedPassages(skill, siblings)
	if (!found.length) return { id: 'SHP-25', status: 'pass' }
	return {
		id: 'SHP-25',
		status: 'fail',
		message: found
			.map(
				(item) =>
					`${item.file} repeats ${item.words} words that the \`${item.sibling}\` skill carries in ${item.siblingFile}, from "${item.opening} ..."; move the passage into a reference both skills load`,
			)
			.join('; '),
		file: found[0]?.file ?? 'SKILL.md',
	}
}
