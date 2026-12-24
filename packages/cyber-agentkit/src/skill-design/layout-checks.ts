import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, extname, join, relative } from 'node:path'
import { withoutDeclarations } from '../instruction-language/declaration-text.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { declaredOutside } from './declared-paths.js'
import { evalFolderNames } from './eval-suite.js'
import type { CheckOutcome } from './skill-check-types.js'
import { readText, type SkillFiles } from './skill-files.js'
import { decodeLink, isExternal, leavesFolder, linkTargets, plainPaths, resolveIn } from './skill-text.js'

/**
 * The folders a skill may hold. `scripts/`, `references/`, and `assets/` are the Agent Skills
 * specification's (https://agentskills.io/specification); `evals/` holds the suite the Verification
 * aspect reads; `agents/` holds a harness's interface metadata, such as Codex's `agents/openai.yaml`
 * (E-PA-5, low confidence), so it may hold YAML only.
 */
const allowedFolders = new Set(['scripts', 'references', 'assets', 'evals', 'agents'])

/** Repository folders a shipped skill has no copy of once installed. */
const repositoryFolders = ['docs/', 'src/', 'apps/', 'packages/']

/** Files a skill's root keeps out of `assets/`: images, data, and templates. */
const staticResource = /\.(png|jpe?g|gif|svg|ico|webp|json|ya?ml|toml|csv|xml)$|\.template\.|\.tmpl$|^template\./i

/** The nearest folder above `folder` that holds `.git`, or `undefined` outside a repository. */
function repositoryRoot(folder: string): string | undefined {
	for (let at = dirname(folder); ; at = dirname(at)) {
		if (existsSync(join(at, '.git'))) return at
		if (dirname(at) === at) return undefined
	}
}

function outcome(id: string, problems: { file: string; message: string }[]): CheckOutcome {
	return problems.length
		? { id, status: 'fail', message: problems.map((item) => item.message).join('; '), file: problems[0]?.file }
		: { id, status: 'pass' }
}

/** SHP-7: the skill folder sits directly under a skill root, a folder named `skills`. */
function checkRoot(skill: SkillFiles): CheckOutcome {
	const root = basename(dirname(skill.folder))
	return root === 'skills'
		? { id: 'SHP-7', status: 'pass' }
		: {
				id: 'SHP-7',
				status: 'fail',
				message: `the skill folder sits in "${root}", not directly in a skills folder`,
				file: 'SKILL.md',
			}
}

/** Whether the skill ships to others: its `skills` root is not inside a dot-folder such as `.agents/` or `.claude/`. */
function ships(skill: SkillFiles): boolean {
	const root = dirname(skill.folder)
	return basename(root) === 'skills' && !basename(dirname(root)).startsWith('.')
}

/** What each dependency and mention written with a short key stands for: the path it names, as if it were written out. */
function usedTargets(text: string, file: string): string {
	const model = parseInstructionFile(text, file)
	return [...(model?.edges ?? []), ...(model?.mentions ?? [])]
		.flatMap(({ parsed, standsFor }) => (parsed.kind === 'path' && standsFor !== undefined ? [standsFor] : []))
		.join('\n')
}

/**
 * SHP-8: a skill that ships links and names no file outside its folder. A declaration of a short key is no such name by
 * itself, and counts in a file a run loads only (instruction-model/imports R17).
 */
function checkContained(skill: SkillFiles): CheckOutcome {
	if (!ships(skill)) return { id: 'SHP-8', status: 'pass' }
	const repository = repositoryRoot(skill.folder)
	const problems: { file: string; message: string }[] = []
	const written = (file: string) =>
		file === 'SKILL.md' ? readFileSync(join(skill.folder, file), 'utf8') : readText(skill, file)
	const read = (file: string) => {
		const text = written(file)
		if (text === undefined) return undefined
		// The description and the other keys of `SKILL.md` are not its body's text.
		const kept = withoutDeclarations(text.replace(/\r\n/g, '\n'))
		return file === 'SKILL.md' ? kept.replace(/^---\n[\s\S]*?\n---\n?/, '') : kept
	}
	const declared = declaredOutside(skill, written, read)
	const texts = skill.files.filter(
		(file) => file === 'SKILL.md' || (file.startsWith('references/') && file.endsWith('.md')),
	)
	for (const file of texts) {
		const text = read(file)
		if (text === undefined) continue
		const from = dirname(file)
		const outside = new Set<string>(declared.get(file))
		for (const written of linkTargets(text)) {
			const path = written.split('#')[0] as string
			if (path && !isExternal(path) && leavesFolder(resolveIn(from, decodeLink(path)))) outside.add(path)
		}
		for (const path of [...plainPaths(text), ...plainPaths(usedTargets(written(file) ?? '', file))]) {
			if (path.startsWith('../') && leavesFolder(resolveIn(from, path))) outside.add(path)
			else if (repository && repositoryFolders.some((prefix) => path.startsWith(prefix))) {
				const inRepository = join(repository, path)
				if (existsSync(inRepository) && leavesFolder(relative(skill.folder, inRepository).split('\\').join('/')))
					outside.add(path)
			}
		}
		for (const path of outside) problems.push({ file, message: `${file} points to ${path}, outside the skill folder` })
	}
	return outcome('SHP-8', problems)
}

/** SHP-9: `skill.json`, when present, is an object with a `distribution.install_via` it knows. */
function checkManifest(skill: SkillFiles): CheckOutcome {
	if (!skill.files.includes('skill.json')) return { id: 'SHP-9', status: 'pass' }
	const fail = (message: string): CheckOutcome => ({ id: 'SHP-9', status: 'fail', message, file: 'skill.json' })
	let manifest: unknown
	try {
		manifest = JSON.parse(readFileSync(join(skill.folder, 'skill.json'), 'utf8'))
	} catch {
		return fail('skill.json is not valid JSON')
	}
	if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) return fail('skill.json is not an object')
	const distribution = (manifest as Record<string, unknown>)['distribution']
	if (distribution === undefined) return { id: 'SHP-9', status: 'pass' }
	if (!distribution || typeof distribution !== 'object') return fail('skill.json `distribution` is not an object')
	const { install_via, package: pkg } = distribution as Record<string, unknown>
	if (install_via !== 'package_manager')
		return fail(
			`skill.json \`distribution.install_via\` is ${JSON.stringify(install_via) ?? 'missing'}, not "package_manager"`,
		)
	const name = pkg && typeof pkg === 'object' ? (pkg as Record<string, unknown>)['name'] : undefined
	if (typeof name !== 'string' || !name.trim())
		return fail('skill.json has no `distribution.package.name`, which `package_manager` needs')
	return { id: 'SHP-9', status: 'pass' }
}

/** SHP-10: only the standard folders, and `agents/` holds YAML only. */
function checkFolders(skill: SkillFiles): CheckOutcome {
	const problems: { file: string; message: string }[] = []
	const folders = new Set(skill.files.filter((file) => file.includes('/')).map((file) => file.split('/')[0] as string))
	for (const folder of [...folders].sort())
		if (!folder.startsWith('.') && !allowedFolders.has(folder))
			problems.push({ file: `${folder}/`, message: `${folder}/ is not a standard skill folder` })
	for (const file of skill.files)
		if (file.startsWith('agents/') && !/\.ya?ml$/i.test(file) && !basename(file).startsWith('.'))
			problems.push({ file, message: `${file} is in agents/, which holds YAML only` })
	return outcome('SHP-10', problems)
}

/**
 * The files of the skill that following links from `SKILL.md` reaches, through each Markdown file they lead to, each
 * with the files that link it.
 */
function reachedByLinks(skill: SkillFiles): Map<string, string[]> {
	const reached = new Map<string, string[]>()
	const read = new Set(['SKILL.md'])
	const queue = [{ file: 'SKILL.md', text: skill.body }]
	while (queue.length) {
		const { file, text } = queue.shift() as { file: string; text: string }
		for (const written of linkTargets(text)) {
			const path = written.split('#')[0] as string
			if (!path || isExternal(written)) continue
			const target = resolveIn(dirname(file), decodeLink(path))
			if (target === file || !skill.files.includes(target)) continue
			const from = reached.get(target) ?? []
			if (!from.includes(file)) reached.set(target, [...from, file])
			if (read.has(target) || !/\.md$/i.test(target)) continue
			read.add(target)
			const linked = readText(skill, target)
			if (linked !== undefined) queue.push({ file: target, text: linked })
		}
	}
	return reached
}

/**
 * SHP-11: static resources are in `assets/`, and links from `SKILL.md` reach no root Markdown file but `SKILL.md` and
 * `README.md` (#752). The skill's spec, `<skill-name>.spec.md`, fails for its own reason, with its own fix.
 */
function checkRootFiles(skill: SkillFiles): CheckOutcome {
	const problems: { file: string; message: string }[] = []
	const spec = `${basename(skill.folder)}.spec.md`
	const reached = reachedByLinks(skill)
	for (const file of skill.files) {
		if (file.includes('/') || file === 'skill.json') continue
		if (staticResource.test(file)) {
			problems.push({ file, message: `${file} is a static resource; move it to assets/` })
			continue
		}
		const from = reached.get(file)?.join(' and ')
		if (from === undefined || extname(file).toLowerCase() !== '.md' || /^(skill|readme)\.md$/i.test(file)) continue
		problems.push({
			file,
			message:
				file === spec
					? `${file} is the skill's spec, linked from ${from}; it is about the skill's design, not its run time, so an agent that loads it spends tokens on nothing it needs; remove the link`
					: `${file} is extra documentation, linked from ${from}; move it to references/`,
		})
	}
	return outcome('SHP-11', problems)
}

/**
 * SHP-21 (R186): each eval folder, a folder under `evals/` holding an `evals.yaml`, is named for an instructions file,
 * `references/<name>.md`, whose scope it holds (K11). One named for none holds cases no instructions file reaches.
 */
function checkEvalFolders(skill: SkillFiles): CheckOutcome {
	const problems = evalFolderNames(skill.folder)
		.filter((name) => !skill.files.includes(`references/${name}.md`))
		.map((name) => ({
			file: `evals/${name}/evals.yaml`,
			message: `the eval folder evals/${name}/ is named for no instructions file: there is no references/${name}.md; rename the folder for the file whose cases it holds, or add that file`,
		}))
	return outcome('SHP-21', problems)
}

/** SHP-7 to SHP-11 and SHP-21, the Shape checks a script decides from the skill's folder layout. */
export function checkLayout(skill: SkillFiles): CheckOutcome[] {
	return [
		checkRoot(skill),
		checkContained(skill),
		checkManifest(skill),
		checkFolders(skill),
		checkRootFiles(skill),
		checkEvalFolders(skill),
	]
}
