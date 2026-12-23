import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parse } from 'yaml'
import type { ReferenceLayers } from '../references/reference-layers.js'
import {
	inputHashes,
	runAssetFile,
	runFolder,
	runMetadata,
	runResolver,
	splitBody,
	splitSections,
} from './input-hashes.js'
import { criteriaItems, readSkill, type SkillFiles } from './skill-files.js'
import { findSkillPlugin } from './skill-plugin.js'
import {
	type CoChange,
	type Commit,
	coChange,
	measureStructure,
	predictStale,
	type StructureMeasure,
} from './structure-measure.js'
import type { InputHashes } from './test-result.js'

/**
 * The test that keeps the structure measure (#537): for each past commit that touched the skill, the stale scopes and
 * cases the commit really caused, by the same hashes `skill test` compares, against what the measure of the files
 * before the commit says an edit to the files it changed makes stale. Both come from the files of the two revisions
 * alone, so a second run gives the same report.
 */

export type BacktestOptions = {
	/** The repository, the folder a `git` command runs in. */
	repo: string
	/** The skill folder, relative to the repository. */
	skill: string
	/** The plugin folder the skill ships in, relative to the repository. */
	plugin: string
	/** The newest commit to look at; `HEAD` when left out. */
	rev?: string
	/** How many commits touching the skill to look at, newest first; 30 when left out. */
	limit?: number
}

export type CommitReport = {
	commit: string
	subject: string
	files: string[]
	/** The scopes the commit really made stale, by the scope hashes. */
	actual: { scopes: string[]; cases: number }
	/** What the measure says an edit to the changed files makes stale, at the file and at the section. */
	predicted: { file: { scopes: string[]; cases: number }; part: { scopes: string[]; cases: number } }
}

export type Backtest = {
	commits: CommitReport[]
	/** Commits that changed no scope's inputs, left out of the scores. */
	quiet: number
	/** Commits whose revisions could not be read, with why. */
	skipped: { commit: string; why: string }[]
	score: { file: Score; part: Score }
	coChange: CoChange
	measure: StructureMeasure | undefined
}

export type Score = {
	/** Of the scopes predicted stale, the share that really went stale. */
	precision: number
	/** Of the scopes that really went stale, the share predicted. */
	recall: number
	/** The commits whose predicted scopes are exactly the actual ones. */
	exact: number
	/** The mean of |predicted cases - actual cases| over the commits. */
	caseError: number
}

const git = (repo: string, args: string[]) =>
	execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 })

/** Lays the plugin's skills, references, assets and manifest at a revision out in a new folder, and answers the folder. */
export function exportRevision(repo: string, rev: string, plugin: string): string {
	const dest = mkdtempSync(join(tmpdir(), 'structure-backtest-'))
	const wanted = ['skills', 'references', 'assets', '.claude-plugin', 'plugin.json'].map((name) => `${plugin}/${name}`)
	const present = wanted.filter((path) => git(repo, ['ls-tree', '--name-only', rev, '--', path]).trim() !== '')
	if (!present.length) return dest
	const tar = execFileSync('git', ['-C', repo, 'archive', '--format=tar', rev, '--', ...present], {
		maxBuffer: 1 << 28,
	})
	mkdirSync(dest, { recursive: true })
	const extracted = spawnSync('tar', ['-x', '-C', dest], { input: tar })
	if (extracted.status !== 0) throw new Error(`tar failed: ${extracted.stderr.toString()}`)
	return dest
}

/** The commits that touched the paths, newest first, each with the files it changed under them. */
export function commitsTouching(
	repo: string,
	rev: string,
	paths: string[],
	limit: number,
): (Commit & { subject: string })[] {
	const out = git(repo, [
		'log',
		'--first-parent',
		'--no-renames',
		`-n${limit}`,
		'--format=%x00%H%x01%s',
		'--name-only',
		rev,
		'--',
		...paths,
	])
	return out
		.split('\0')
		.filter(Boolean)
		.map((block) => {
			const [head = '', ...rest] = block.split('\n')
			const [id = '', subject = ''] = head.split('\x01')
			return { id, subject, files: rest.filter(Boolean) }
		})
}

type Revision = { root: string; skill: SkillFiles; hashes: InputHashes; plugin: string }

function readRevision(repo: string, rev: string, options: BacktestOptions): Revision | { why: string } {
	const root = exportRevision(repo, rev, options.plugin)
	const folder = join(root, options.skill)
	const skill = readSkill(folder)
	if (!skill) return { why: 'no skill at this revision' }
	const criteria = (criteriaItems(skill)?.ids ?? []).filter((id): id is string => id !== undefined)
	const layers = { layers: [] } as unknown as ReferenceLayers
	const resolve = runResolver(layers, skill.folder)
	const metadataOf = runMetadata(layers, skill.folder)
	const folderOf = runFolder(layers, skill.folder)
	const assetFile = runAssetFile(layers, skill.folder)
	const hashes = inputHashes(skill, criteria, { resolve, metadataOf, folderOf, assetFile })
	if (!hashes) return { why: 'the evals cannot be read' }
	return { root, skill, hashes, plugin: join(root, options.plugin) }
}

const squash = (text: string) => text.replace(/\s+/g, ' ').trim()
const text = (path: string) => (existsSync(path) ? readFileSync(path, 'utf8') : undefined)

/** The file of a part, relative to the repository, or undefined when it names none. */
export function partFile(
	part: string,
	options: Pick<BacktestOptions, 'skill' | 'plugin'> & { pluginName?: string | undefined },
	exists: (file: string) => boolean,
): string | undefined {
	if (/^(SKILL\.md |description$|argument-hint$)/.test(part)) return `${options.skill}/SKILL.md`
	if (part === 'evals/evals.yaml settings') return `${options.skill}/evals/evals.yaml`
	const other = /^description of (.+)$/.exec(part)
	if (other) return `${options.plugin}/skills/${other[1]}/SKILL.md`
	const named = /^reference (\S+?)(?: ## .*)?$/.exec(part)
	if (named) {
		const pluginFile = `${options.plugin}/references/${named[1]}.md`
		return exists(pluginFile) ? pluginFile : `${options.skill}/references/${named[1]}.default.md`
	}
	const asset = /^asset (\S+)$/.exec(part)?.[1]
	if (asset !== undefined) {
		// `<plugin>/<name>` names a file of that plugin only; no other plugin's files are part of the repository's.
		const [name, qualifier] = asset.split('/').reverse() as [string, string | undefined]
		if (qualifier !== undefined)
			return qualifier === options.pluginName ? `${options.plugin}/assets/${name}` : undefined
		const pluginFile = `${options.plugin}/assets/${asset}`
		return exists(pluginFile) ? pluginFile : `${options.skill}/assets/${asset}`
	}
	return /^(references|evals|scripts|assets)\//.test(part) ? `${options.skill}/${part}` : undefined
}

const listing = (skill: SkillFiles | undefined) => {
	const { description: _d, 'argument-hint': _h, ...rest } = skill?.frontmatter ?? {}
	return JSON.stringify(rest)
}

/** Whether a part's own text differs between two revisions, read from the files and not from the hashes. */
function partChanged(
	part: string,
	before: Revision,
	after: Revision,
	options: BacktestOptions & { pluginName?: string | undefined },
): boolean {
	const file = partFile(part, options, () => false)
	const read = (revision: Revision, path: string) => text(join(revision.root, path))
	const sectionsOf = (content: string | undefined) => splitSections(content ?? '')
	const heading = /^(?:reference \S+|SKILL\.md) ## (.+)$/.exec(part)?.[1]
	if (part === 'description' || part === 'argument-hint') {
		const key = part
		return (
			JSON.stringify(before.skill.frontmatter?.[key] ?? null) !== JSON.stringify(after.skill.frontmatter?.[key] ?? null)
		)
	}
	if (part === 'SKILL.md front matter') return listing(before.skill) !== listing(after.skill)
	if (part === 'SKILL.md body')
		return squash(splitBody(before.skill.body).shared) !== squash(splitBody(after.skill.body).shared)
	if (part === 'SKILL.md shared text')
		return (
			squash(splitSections(splitBody(before.skill.body).shared).preamble) !==
			squash(splitSections(splitBody(after.skill.body).shared).preamble)
		)
	const row = /^SKILL\.md router row for references\/(.+)\.md$/.exec(part)?.[1]
	if (row !== undefined)
		return (
			squash((splitBody(before.skill.body).rows[row] ?? []).join('\n')) !==
			squash((splitBody(after.skill.body).rows[row] ?? []).join('\n'))
		)
	if (part.startsWith('SKILL.md ## ') && heading !== undefined) {
		const pick = (revision: Revision) =>
			sectionsOf(splitBody(revision.skill.body).shared).sections.find((section) => section.heading === heading)?.text
		return squash(pick(before) ?? '') !== squash(pick(after) ?? '')
	}
	if (part === 'evals/evals.yaml settings') {
		const rest = (revision: Revision) => {
			const raw = read(revision, `${options.skill}/evals/evals.yaml`)
			const { trigger: _t, outcome: _o, rubrics: _r, concurrency: _c, ...others } = (raw ? parse(raw) : {}) ?? {}
			return JSON.stringify(others)
		}
		return rest(before) !== rest(after)
	}
	const named = /^reference (\S+?)(?: ## .*)?$/.exec(part)
	const locate = (revision: Revision) => {
		const target =
			file === undefined ? undefined : partFile(part, options, (path) => existsSync(join(revision.root, path)))
		return target === undefined ? undefined : read(revision, target)
	}
	if (part.startsWith('asset ')) return locate(before) !== locate(after)
	if (named) {
		const [old, now] = [locate(before), locate(after)]
		if (heading !== undefined) {
			const pick = (content: string | undefined) =>
				sectionsOf(content).sections.find((section) => section.heading === heading)?.text
			return squash(pick(old) ?? '') !== squash(pick(now) ?? '')
		}
		const [a, b] = [sectionsOf(old), sectionsOf(now)]
		if (a.sections.length || b.sections.length) return squash(a.preamble) !== squash(b.preamble)
		return squash(old ?? '') !== squash(now ?? '')
	}
	const other = /^description of (.+)$/.exec(part)?.[1]
	if (other !== undefined) {
		const pick = (revision: Revision) => readSkill(join(revision.plugin, 'skills', other))?.frontmatter?.['description']
		return JSON.stringify(pick(before) ?? null) !== JSON.stringify(pick(after) ?? null)
	}
	const path = partFile(part, options, () => false)
	if (path === undefined) return false
	return squash(read(before, path) ?? '') !== squash(read(after, path) ?? '')
}

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0)
const round = (value: number) => Math.round(value * 1000) / 1000

function score(reports: CommitReport[], pick: (report: CommitReport) => { scopes: string[]; cases: number }): Score {
	let tp = 0
	let predicted = 0
	let actual = 0
	let exact = 0
	for (const report of reports) {
		const [p, a] = [new Set(pick(report).scopes), new Set(report.actual.scopes)]
		predicted += p.size
		actual += a.size
		tp += [...p].filter((scope) => a.has(scope)).length
		if (p.size === a.size && [...p].every((scope) => a.has(scope))) exact++
	}
	return {
		precision: predicted ? round(tp / predicted) : 1,
		recall: actual ? round(tp / actual) : 1,
		exact,
		caseError: round(mean(reports.map((report) => Math.abs(pick(report).cases - report.actual.cases)))),
	}
}

/** Runs the test over the newest commits that touched the skill. */
export function backtest(options: BacktestOptions): Backtest {
	const { repo } = options
	const rev = options.rev ?? 'HEAD'
	const commits = commitsTouching(
		repo,
		rev,
		[`${options.plugin}/skills`, `${options.plugin}/references`, `${options.plugin}/assets`],
		options.limit ?? 30,
	)
	const reports: CommitReport[] = []
	const skipped: Backtest['skipped'] = []
	const folders: string[] = []
	let quiet = 0
	let newest: Revision | undefined
	const load = (id: string) => {
		const read = readRevision(repo, id, options)
		if ('root' in read) folders.push(read.root)
		return read
	}
	try {
		for (const commit of commits) {
			const after = load(commit.id)
			const before = load(`${commit.id}^`)
			if ('why' in after || 'why' in before) {
				skipped.push({ commit: commit.id, why: 'why' in after ? after.why : (before as { why: string }).why })
				continue
			}
			newest ??= after
			const changedFiles = new Set(commit.files)
			const measure = measureStructure(before.hashes)
			const exists = (path: string) => existsSync(join(before.root, path))
			const named = { ...options, pluginName: findSkillPlugin(before.skill.folder)?.name }
			const fileParts = measure.parts.filter((part) => {
				const file = partFile(part.part, named, exists)
				return file !== undefined && changedFiles.has(file)
			})
			const actualScopes = Object.keys(after.hashes.scopes)
				.filter((scope) => scope in before.hashes.scopes && after.hashes.scopes[scope] !== before.hashes.scopes[scope])
				.sort()
			const actualCases = Object.entries(after.hashes.scopeOf ?? {}).filter(
				([id, scope]) => id in before.hashes.cases && actualScopes.includes(scope),
			).length
			if (!actualScopes.length && !fileParts.length) {
				quiet++
				continue
			}
			const fine = fileParts.filter((part) => partChanged(part.part, before, after, named))
			reports.push({
				commit: commit.id,
				subject: commit.subject,
				files: commit.files,
				actual: { scopes: actualScopes, cases: actualCases },
				predicted: {
					file: predictStale(
						measure,
						fileParts.map((part) => part.part),
					),
					part: predictStale(
						measure,
						fine.map((part) => part.part),
					),
				},
			})
		}
		const measure = newest ? measureStructure(newest.hashes) : undefined
		const scopesOfFile = new Map<string, string[]>()
		if (newest && measure) {
			const exists = (path: string) => existsSync(join(newest?.root ?? '', path))
			const named = { ...options, pluginName: findSkillPlugin(newest.skill.folder)?.name }
			for (const part of measure.parts) {
				const file = partFile(part.part, named, exists)
				if (file !== undefined && !part.global)
					scopesOfFile.set(file, [...new Set([...(scopesOfFile.get(file) ?? []), ...part.scopes])])
			}
		}
		return {
			commits: reports,
			quiet,
			skipped,
			score: { file: score(reports, (r) => r.predicted.file), part: score(reports, (r) => r.predicted.part) },
			coChange: coChange(commits, (file) => scopesOfFile.get(file) ?? []),
			measure,
		}
	} finally {
		for (const folder of folders) rmSync(folder, { recursive: true, force: true })
	}
}
