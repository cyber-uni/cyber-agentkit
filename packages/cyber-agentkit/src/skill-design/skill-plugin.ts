import { cpSync, existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'

/** The plugin in the working copy that a skill folder is part of (R91). */
export type SkillPlugin = {
	/** The plugin's folder, holding `.claude-plugin/plugin.json`. */
	root: string
	/** The plugin's `name`: a skill it loads is called `<name>:<skill>` (research E21). */
	name: string
}

/** The folders a plugin's manifest names as holding its skills, `./skills/` when it names none. */
export function skillsFolders(root: string, manifest: Record<string, unknown>): string[] {
	const skills = manifest['skills']
	const entries = typeof skills === 'string' ? [skills] : Array.isArray(skills) ? skills : ['./skills/']
	return entries.filter((entry): entry is string => typeof entry === 'string').map((entry) => resolve(root, entry))
}

/**
 * The plugin a skill folder is developed in: the nearest folder above it holding `.claude-plugin/plugin.json` whose
 * skills folder holds the skill. `undefined` when no such plugin exists.
 */
export function findSkillPlugin(skillFolder: string): SkillPlugin | undefined {
	const skill = resolve(skillFolder)
	let folder = dirname(skill)
	for (;;) {
		const path = join(folder, '.claude-plugin', 'plugin.json')
		if (existsSync(path)) {
			try {
				const manifest = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>
				const name = manifest['name']
				if (typeof name === 'string' && name !== '' && skillsFolders(folder, manifest).includes(dirname(skill)))
					return { root: folder, name }
			} catch {}
		}
		const parent = dirname(folder)
		if (parent === folder) return undefined
		folder = parent
	}
}

/**
 * The plugin whose shared references folder, `references/` at its root, holds a file: `<name>.md` in it, or
 * `<name>/README.md`. `undefined` for a file anywhere else.
 */
export function sharedReferencePlugin(file: string): SkillPlugin | undefined {
	const folder = dirname(resolve(file))
	const references = basename(file) === 'README.md' && basename(folder) !== 'references' ? dirname(folder) : folder
	if (basename(references) !== 'references') return undefined
	const root = dirname(references)
	try {
		const manifest = JSON.parse(readFileSync(join(root, '.claude-plugin', 'plugin.json'), 'utf8')) as { name?: unknown }
		return typeof manifest.name === 'string' && manifest.name !== '' ? { root, name: manifest.name } : undefined
	} catch {
		return undefined
	}
}

/** Folders a plugin copy leaves out: they are not part of what an install loads. */
const skipped = new Set(['node_modules', '.git'])

/**
 * The eval folder of each of the plugin's skills (#574). A copy for a run leaves them out, so the run cannot read the
 * checks it is graded on; the runner reads the cases, and places their files and setup, from the original. The
 * baseline key leaves the same folders out.
 */
export function evalFolders(root: string): string[] {
	return pluginSkills(root).map((folder) => join(resolve(folder), 'evals'))
}

/** Whether `at` is one of `folders` or inside one. */
const within = (at: string, folders: readonly string[]) =>
	folders.some((folder) => at === folder || at.startsWith(folder + sep))

/**
 * Copies a plugin to `target` for a run to load, without any skill's eval folder (#574). With `without`, the skill
 * folder at that path is left out; with `replacement` as well, that folder's content comes from `replacement` instead,
 * as the baseline's other version, also without its eval folder.
 */
export function copyPlugin(root: string, target: string, without?: string, replacement?: string): void {
	const left = without === undefined ? undefined : resolve(without)
	const evals = evalFolders(root)
	cpSync(root, target, {
		recursive: true,
		filter: (source) => {
			const at = resolve(source)
			if (left !== undefined && within(at, [left])) return false
			if (within(at, evals)) return false
			return !relative(root, at)
				.split(sep)
				.some((part) => skipped.has(part))
		},
	})
	if (left !== undefined && replacement !== undefined) copySkill(replacement, join(target, relative(root, left)))
}

/** Copies a skill folder to `target` without its eval folder (#574), so a run that loads it cannot read its checks. */
export function copySkill(folder: string, target: string): void {
	const evals = join(resolve(folder), 'evals')
	cpSync(folder, target, { recursive: true, filter: (source) => !within(resolve(source), [evals]) })
}

/** The skill folders of a plugin: each folder under one of its skills folders that holds a `SKILL.md`, sorted. */
export function pluginSkills(root: string): string[] {
	let manifest: Record<string, unknown>
	try {
		manifest = JSON.parse(readFileSync(join(root, '.claude-plugin', 'plugin.json'), 'utf8')) as Record<string, unknown>
	} catch {
		return []
	}
	return skillsFolders(root, manifest)
		.flatMap((folder) => {
			try {
				return readdirSync(folder, { withFileTypes: true })
					.filter((entry) => entry.isDirectory() && existsSync(join(folder, entry.name, 'SKILL.md')))
					.map((entry) => join(folder, entry.name))
			} catch {
				return []
			}
		})
		.sort()
}
