import { existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import type { ReferenceWarning } from './reference-codes.js'
import { formatDiffers } from './reference-compose.js'
import { headingPaths } from './reference-document.js'
import { hiderLabel, hidingLayer, projectHidingLayer } from './reference-hiding.js'
import { interfaceIdOf } from './reference-interface.js'
import { canonical, type ReferenceLayer, type ReferenceLayers, repoReferencesDir } from './reference-layers.js'
import { type ReferenceName, requireName } from './reference-name.js'
import { gitIgnores, placeInProject } from './reference-projects.js'
import {
	answeringFile,
	createdFile,
	dataFormat,
	inFolder,
	reachOf,
	type WriteTarget,
} from './reference-write-target.js'
import {
	parseReferenceName,
	type ReferenceStatus,
	type ReferenceTraceLayer,
	type ResolvedReference,
	resolveReference,
} from './resolve-reference.js'

/** A file a customization or a selection of the name is written to. A plugin's or a default's is read-only, never one. */
export type ReferenceWhereFile = {
	/** `repo`, `local`, `user`, or the `--in` folder, relative to the root with `/`. */
	scope: string
	/** The file that answers there now, else the one a write creates; relative to the root, except a `local` or `user` one. */
	path: string
	/** Who a file there reaches. */
	reaches: string
	/** The contribution above that hides a file there, file there or not (R57, UC2.10). */
	hiddenBy?: string
}

/** A place left out of the files, since loading the name would not read a file written there (R220). */
export type ReferenceWhereOmitted = {
	/** As a file's: `repo`, `local`, `user`, or the `--in` folder. */
	scope: string
	reason: string
}

export type ReferenceWhereReport = {
	name: string
	status: ReferenceStatus
	files: ReferenceWhereFile[]
	/** The places left out of `files`, when there are any, each with why. */
	omitted?: ReferenceWhereOmitted[]
	/** The main document's heading paths, which a section operation can target. */
	headings: string[]
	/** The plugins and `default` the stack uses, bottom first: read-only. */
	used: string[]
	/** When `ambiguous`: the options a selection written to a file chooses between. */
	options?: string[]
	/** Every layer checked, highest first; a plugin's or a default contribution is read-only. */
	layers: ReferenceTraceLayer[]
	warnings: ReferenceWarning[]
}

export type WhereOptions = {
	/** Absolute; a repo write goes to its `.agents/references/`, and a repo path is shown relative to it. */
	root: string
	/** How a path outside the project is shown, such as with the home directory collapsed to `~`. */
	display?: ((path: string) => string) | undefined
	/** A folder strictly below the root, whose project section file is also given (`in-not-below-root` otherwise). */
	in?: string | undefined
}

type ReadAt = { path: string } | { reason: string }

/** What a place is looked up with: the name the files are filed under, how it resolves now, and how a path is shown. */
type Lookup = { name: string; resolved: ResolvedReference; root: string; shown: (path: string) => string }

/** The project section file loading reads in a folder, there now or once written, or why it reads none (R204, R220). */
function readInFolder(target: WriteTarget, { name, resolved, root, shown }: Lookup): ReadAt {
	const format = dataFormat(resolved)
	if (format) return { reason: `the main document is ${format}, which has no project sections` }
	if (interfaceIdOf(name) !== undefined) return { reason: 'an interface document has no project sections' }
	if (resolved.status === 'ambiguous') {
		return { reason: 'the name is ambiguous, so no project section is read until a selection is written' }
	}
	const folder = target.folder as string
	const place = placeInProject(root, folder)
	if ('reason' in place) return place
	const dir = join(place.path, '.agents', 'references')
	const read = (file: string) => !gitIgnores(canonical(root), join(dir, file))
	// Loading leaves out what git ignores first, and then the first Markdown file answers.
	const forms = [`${name}.md`, join(name, 'README.md')]
	const file = forms.find((form) => existsSync(join(dir, form)) && read(form)) ?? forms.slice(0, 1).find(read)
	const path = join(target.dir, file ?? `${name}.md`)
	return file === undefined ? { reason: `git ignores ${shown(path)}, so it is not read` } : { path }
}

/** The `repo`, `local`, or `user` file loading reads, there now or once written, or why it reads none (R203, R220). */
function readInTier(target: WriteTarget, { name, resolved, shown }: Lookup): ReadAt {
	const { layers } = resolved.trace
	const at = layers.findIndex(({ tier }) => tier === target.scope)
	if (interfaceIdOf(name) !== undefined) {
		// An interface is never composed: the lowest document answers, and a default only when there is no other (R14).
		const lower = layers.slice(at + 1).find(({ tier, file }) => file !== undefined && tier !== 'default')
		if (lower) {
			const holder = lower.plugin === undefined ? shown(lower.path) : `the plugin ${lower.plugin}`
			return { reason: `${holder} holds the interface document, which a file above it never changes` }
		}
	}
	const answering = answeringFile(target, name)
	if (answering === undefined) return { path: createdFile(target, name, resolved) }
	const format = dataFormat(resolved)
	// A selection is read, and a file a `replace` above drops is hidden, not unread: only the format leaves one out.
	if (format && layers[at]?.path === answering && layers[at]?.outcome === formatDiffers(format)) {
		return {
			reason: `${shown(answering)} is Markdown and the main document is ${format}, so its text is not read, and it keeps a ${format} file beside it from being read`,
		}
	}
	return { path: answering }
}

/**
 * The files a customization of `name` is written to, `repo`, `local`, and `user` and, with `in`, that folder's
 * project section, each with who it reaches and what hides it; a place whose file loading would not read is
 * left out, with why; the main document's heading paths;
 * and the plugins the stack uses, which are read-only. An `ambiguous` name is an answer, with its
 * options.
 */
export function whereReference(
	input: string | ReferenceName,
	source: ReferenceLayers | readonly ReferenceLayer[],
	{ root, display = (path) => path, in: folder }: WhereOptions,
): ReferenceWhereReport {
	if (typeof input === 'string') requireName(input)
	const project = folder === undefined ? undefined : inFolder(folder, root)
	const name = typeof input === 'string' ? parseReferenceName(input) : input
	const resolved = resolveReference(name, source, { display })
	const report: ReferenceWhereReport = {
		name: name.raw,
		status: resolved.status,
		files: [],
		headings: resolved.status === 'found' && resolved.format === 'markdown' ? headingPaths(resolved.content ?? '') : [],
		used: resolved.trace.stack,
		layers: resolved.trace.layers,
		warnings: resolved.warnings,
	}
	if (resolved.options) report.options = resolved.options
	if (name.invalid) return report
	const layers = Array.isArray(source) ? (source as readonly ReferenceLayer[]) : (source as ReferenceLayers).layers
	const personal = (scope: 'local' | 'user'): WriteTarget[] => {
		const dir = layers.find(({ tier }) => tier === scope)?.dir
		return dir ? [{ scope, dir, path: '' }] : []
	}
	const targets: WriteTarget[] = [
		{ scope: 'repo', dir: repoReferencesDir(root), path: '' },
		...personal('local'),
		...personal('user'),
		...(project
			? [
					{
						scope: 'project' as const,
						dir: join(project.path, '.agents', 'references'),
						path: '',
						folder: project.folder,
					},
				]
			: []),
	]
	// An older name's files are filed under the name it resolves as, which wins over one filed as asked (R97).
	const filedAs = resolved.trace.alias?.resolvedAs ?? name.name
	for (const target of targets) {
		const scope = target.folder ?? target.scope
		const shown = (path: string) =>
			target.scope === 'user' || target.scope === 'local' ? display(path) : relative(root, path)
		const lookup = { name: filedAs, resolved, root, shown }
		const read = target.scope === 'project' ? readInFolder(target, lookup) : readInTier(target, lookup)
		if ('reason' in read) {
			report.omitted = [...(report.omitted ?? []), { scope, reason: read.reason }]
			continue
		}
		const { path } = read
		const hider = target.scope === 'project' ? projectHidingLayer(resolved) : hidingLayer(resolved, target.dir, path)
		const file: ReferenceWhereFile = {
			scope,
			path: shown(path),
			reaches: reachOf(target),
		}
		if (hider) file.hiddenBy = hiderLabel(hider, display)
		report.files.push(file)
	}
	return report
}
