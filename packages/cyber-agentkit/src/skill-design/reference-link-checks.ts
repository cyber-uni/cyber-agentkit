import { backtickedNames, declaredLoads, loadsIn, withoutFences } from '../references/reference-loads.js'
import type { CheckOutcome } from './skill-check-types.js'
import { readText, type SkillFiles } from './skill-files.js'
import { decodeLink, isExternal, linkTargets, resolveIn } from './skill-text.js'

/** The name a link to `references/<name>.default.<ext>`, or its `.default.meta.md`, holds a bundled copy of. */
function defaultOf(path: string): string | undefined {
	return /^references\/([^/]+?)\.default(?:\.meta\.md|\.(?:md|json|ya?ml|toml|txt))$/.exec(path)?.[1]
}

/**
 * SHP-27: the text an agent reads links no file of a reference the skill loads, such as `[default](references/<name>.default.md)`.
 * The link puts the file one step from the agent, which reads it in place of loading the name, and the file
 * does not say another tier may override it (#589). The fix is to name the reference, say to load it, and
 * describe the fallback without a link to each file. A reference counts as loaded when the front matter
 * declares it, a load line names it, or `known` resolves a name the text backticks.
 */
export function checkReferenceLinks(skill: SkillFiles, known?: (name: string) => unknown): CheckOutcome {
	const texts = [{ file: 'SKILL.md', text: skill.body }]
	for (const file of skill.files)
		if (file.startsWith('references/') && file.endsWith('.md') && !/\.default(?:\.meta)?\.md$/.test(file)) {
			const text = readText(skill, file)
			if (text !== undefined) texts.push({ file, text })
		}
	const loaded = new Set(declaredLoads(skill.frontmatter)?.names ?? [])
	for (const { text } of texts) {
		const plain = withoutFences(text)
		for (const name of loadsIn(plain).names) loaded.add(name)
		if (known) for (const name of backtickedNames(plain)) if (known(name) === 'reference') loaded.add(name)
	}
	const problems: { file: string; message: string }[] = []
	for (const { file, text } of texts) {
		const from = file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : '.'
		const seen = new Set<string>()
		for (const written of linkTargets(text)) {
			if (isExternal(written)) continue
			const target = resolveIn(from, decodeLink(written.split('#')[0] as string))
			const name = defaultOf(target)
			if (name === undefined || !loaded.has(name) || seen.has(target)) continue
			seen.add(target)
			problems.push({
				file,
				message: `${file} links ${target}, a file of the reference \`${name}\` it loads; the link invites reading the file instead of loading the name, so name the reference, say to load it, and describe the fallback without a link (such as "the bundled defaults in \`references/\`")`,
			})
		}
	}
	return problems.length
		? {
				id: 'SHP-27',
				status: 'fail',
				message: problems.map(({ message }) => message).join('; '),
				file: problems[0]?.file,
			}
		: { id: 'SHP-27', status: 'pass' }
}
