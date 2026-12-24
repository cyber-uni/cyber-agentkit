import { existsSync, readFileSync, statSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { parse } from 'yaml'
import { readSkill } from './skill-files.js'
import { findSkillPlugin, pluginSkills } from './skill-plugin.js'

/**
 * The skills a trigger case is run beside (#803): `beside` lists saved copies of other skills' front matter, a `name`
 * and a `description`, relative to the eval file. Each run of the case offers the agent a skill of that name and
 * description that does no work, so a request that belongs to it has somewhere to go. A saved copy, not an installed
 * plugin, so a result does not depend on the computer.
 */

/** A skill's name, with an optional `<plugin>:` prefix. It names a folder in the run, so it holds no path. */
const skillName = /^([A-Za-z0-9][A-Za-z0-9._-]*:)?[A-Za-z0-9][A-Za-z0-9._-]*$/

/** The name a skill is offered under and called by, without the plugin prefix. */
export const bareName = (name: string) => name.slice(name.lastIndexOf(':') + 1)

/** The name a saved copy gives, or why it cannot be offered. */
export function readBesideSkill(path: string): { name: string } | { problem: string } {
	if (!existsSync(path) || !statSync(path).isFile()) return { problem: 'does not exist' }
	const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(path, 'utf8'))
	if (!front) return { problem: 'does not start with a `---` front matter block' }
	let value: unknown
	try {
		value = parse(front[1] as string)
	} catch {
		return { problem: 'has front matter that is not valid YAML' }
	}
	const fields = (value ?? {}) as Record<string, unknown>
	for (const key of ['name', 'description'])
		if (typeof fields[key] !== 'string' || !(fields[key] as string).trim())
			return { problem: `has no \`${key}\` in its front matter` }
	const name = (fields['name'] as string).trim()
	if (!skillName.test(name)) return { problem: `has the name ${JSON.stringify(name)}, which is not a skill name` }
	return { name }
}

/** The names, without a plugin prefix, a skill folder is called by: its folder's and its front matter's. */
const namesOf = (folder: string): string[] => {
	const name = readSkill(folder)?.frontmatter?.['name']
	return [basename(folder), ...(typeof name === 'string' && name.trim() ? [bareName(name.trim())] : [])]
}

/**
 * The problems with the files the trigger cases' `beside` lists name, `folder` being the eval file's. A saved copy may
 * not take the name of the skill under test, of another skill of its plugin, or of one in `loaded`, the folders of the
 * other skills a run loads, nor of another of the same case.
 */
export function besideProblems(
	skillFolder: string,
	cases: { id: string; beside?: string[] | undefined }[],
	folder: string,
	loaded: string[] = [],
): string[] {
	if (!cases.some((item) => item.beside?.length)) return []
	const own = resolve(skillFolder)
	const found = findSkillPlugin(own)
	const under = new Set(namesOf(own))
	const others = new Set(
		[...(found ? pluginSkills(found.root) : []), ...loaded]
			.map((path) => resolve(path))
			.filter((path) => path !== own)
			.flatMap(namesOf),
	)
	return cases.flatMap(({ id, beside }) => {
		const seen = new Set<string>()
		return (beside ?? []).flatMap((file) => {
			const what = `case ${id}: \`beside\` file ${file}`
			const read = readBesideSkill(resolve(folder, file))
			if ('problem' in read) return [`${what} ${read.problem}`]
			const name = bareName(read.name)
			if (under.has(name)) return [`${what} takes the name of the skill under test, ${name}`]
			if (others.has(name)) return [`${what} names ${name}, a skill the run already loads`]
			if (seen.has(name)) return [`${what} names ${name}, which another \`beside\` file of the case names`]
			seen.add(name)
			return []
		})
	})
}
