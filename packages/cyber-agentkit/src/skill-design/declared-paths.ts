import { dirname } from 'node:path'
import type { InstructionModel } from '../instruction-language/instruction-model.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { declaredLoads, loadsIn } from '../references/reference-loads.js'
import type { SkillFiles } from './skill-files.js'
import { decodeLink, isExternal, leavesFolder, linkTargets, plainPaths, resolveIn } from './skill-text.js'

/** The bundled files of a reference the skill names: the skill's default of it. */
const defaultFile = (name: string) => `references/${name}.default.md`

/**
 * The Markdown files of a skill a run loads: `SKILL.md`, and each file that one it loads links, names as a path, names
 * in a dependency or a mention, or loads by name. `textOf` answers a file's text without its declarations of short keys,
 * since a declaration leads to nothing by itself (instruction-model/imports R12).
 */
function loadedFiles(
	skill: SkillFiles,
	textOf: (file: string) => string | undefined,
	modelOf: (file: string) => InstructionModel | undefined,
): Set<string> {
	const loaded = new Set<string>()
	const queue = ['SKILL.md', ...(declaredLoads(skill.frontmatter)?.names ?? []).map(defaultFile)]
	for (let file = queue.shift(); file !== undefined; file = queue.shift()) {
		if (loaded.has(file) || !/\.mdx?$/i.test(file) || !skill.files.includes(file)) continue
		loaded.add(file)
		const text = textOf(file) ?? ''
		const from = dirname(file)
		const model = modelOf(file)
		for (const target of linkTargets(text))
			if (!isExternal(target)) queue.push(resolveIn(from, decodeLink(target.split('#')[0] as string)))
		// A path in prose is written from the skill's folder or from the file's own.
		for (const path of plainPaths(text)) queue.push(resolveIn(from, path), resolveIn('.', path))
		for (const { path, reference } of [...(model?.edges ?? []), ...(model?.mentions ?? [])])
			queue.push(reference === undefined ? path : defaultFile(reference))
		queue.push(...loadsIn(text).names.map(defaultFile))
	}
	return loaded
}

/**
 * The paths outside the skill's folder that a file a run loads declares a short key for, by file (instruction-model/
 * imports R17). A file beside them that no run loads, such as a maintainer's spec of the skill, may declare one.
 */
export function declaredOutside(
	skill: SkillFiles,
	written: (file: string) => string | undefined,
	textOf: (file: string) => string | undefined,
): Map<string, string[]> {
	const models = new Map<string, InstructionModel | undefined>()
	const modelOf = (file: string) => {
		if (!models.has(file)) models.set(file, parseInstructionFile(written(file) ?? '', file))
		return models.get(file)
	}
	const outside = new Map<string, string[]>()
	for (const file of loadedFiles(skill, textOf, modelOf)) {
		const paths = (modelOf(file)?.declarations ?? []).flatMap(({ path, target }) =>
			path !== undefined && (target.startsWith('/') || leavesFolder(path)) ? [target] : [],
		)
		if (paths.length > 0) outside.set(file, paths)
	}
	return outside
}
