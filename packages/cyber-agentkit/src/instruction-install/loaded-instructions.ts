/**
 * The instruction files a harness loads at session start. It names only files the harness is verified to load:
 * missing one costs a second copy of a text, naming one it skips would cost the text altogether.
 */
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import type { HarnessId } from '../harness/harness-id.js'
import { hookHarnesses } from './hook-harnesses.js'

export type LoadedPlace = {
	/** The folder the session runs in. */
	cwd: string
	/** The project folder. */
	root: string
	home: string
	env: Readonly<Record<string, string | undefined>>
}

export type LoadedFile = { path: string; content: string }

function read(path: string): string | undefined {
	try {
		return readFileSync(path, 'utf8')
	} catch {
		return undefined
	}
}

const within = (folder: string, path: string) => {
	const from = relative(folder, path)
	return !from.startsWith('..') && !isAbsolute(from)
}

/** `from` and each folder above it. */
function ancestors(from: string): string[] {
	const parent = dirname(from)
	return parent === from ? [from] : [from, ...ancestors(parent)]
}

/** `@path` imports, outside code, relative to the importing file (E-CC-H4, E-COPILOT-H3). */
function imports(content: string, from: string, home: string, relativeOnly: boolean): string[] {
	const prose = content.replace(/^(```|~~~)[\s\S]*?^\1/gm, '').replace(/`[^`\n]*`/g, '')
	return [...prose.matchAll(/(?<![\w@])@((?:\\ |[^\s])+)/g)].flatMap((match) => {
		const path = (match[1] as string).replaceAll('\\ ', ' ')
		if (relativeOnly && (isAbsolute(path) || path.startsWith('~/'))) return []
		return path.startsWith('~/') ? join(home, path.slice(2)) : resolve(dirname(from), path)
	})
}

type Loaded = Map<string, LoadedFile>

/** Adds a file and, when `follow` allows one, what it imports, up to four hops (E-CC-H4). */
function add(
	loaded: Loaded,
	path: string,
	follow?: (target: string) => boolean,
	home = '',
	relativeOnly = false,
	depth = 0,
): void {
	const content = read(path)
	if (content === undefined) return
	const real = realpathSync(path)
	if (loaded.has(real)) return
	loaded.set(real, { path, content })
	if (!follow || depth >= 4) return
	for (const target of imports(content, path, home, relativeOnly))
		if (follow(target)) add(loaded, target, follow, home, relativeOnly, depth + 1)
}

/** Claude Code's `AGENTS.md` setting; without one it reads `AGENTS.md` only where no `CLAUDE.md` is (E-CC-H5). */
function claudeInstructionFiles(globalFile: string): string | undefined {
	try {
		const settings = JSON.parse(readFileSync(join(dirname(globalFile), 'settings.json'), 'utf8')) as {
			pluginConfigs?: Record<string, { options?: { instructionFiles?: string } }>
		}
		const config =
			settings.pluginConfigs?.['cc-plugin-agents-md@builtin'] ?? settings.pluginConfigs?.['agents-md@builtin']
		return config?.options?.instructionFiles
	} catch {
		return undefined
	}
}

function claude(loaded: Loaded, { cwd, home, env }: LoadedPlace): void {
	const globalFile = hookHarnesses['claude-code']!.globalFile({ home, env })
	const mode = claudeInstructionFiles(globalFile)
	if (mode === 'managed-only') return
	add(loaded, globalFile, () => true, home)
	const folders = ancestors(cwd).reverse()
	// An import that leaves the project loads only once the user approves it, so it is not counted (E-CC-H4).
	const inProject = (folder: string) => (target: string) => within(folder, target)
	const own = folders.flatMap((folder) =>
		['CLAUDE.md', '.claude/CLAUDE.md', 'CLAUDE.local.md'].map((name) => ({ folder, path: join(folder, name) })),
	)
	const found = own.filter(({ path }) => path !== globalFile && existsSync(path))
	for (const { folder, path } of found) add(loaded, path, inProject(folder), home)
	if (mode === 'claude-md' || (found.length > 0 && mode !== 'claude-md-and-agents-md')) return
	for (const folder of folders)
		for (const name of ['AGENTS.md', '.claude/AGENTS.md']) add(loaded, join(folder, name), inProject(folder), home)
}

/** The project folder down to the session's folder (E-CODEX-H4). */
function fromRoot({ cwd, root }: LoadedPlace): string[] {
	return within(root, cwd)
		? ancestors(cwd)
				.filter((folder) => within(root, folder))
				.reverse()
		: [cwd]
}

function codex(loaded: Loaded, place: LoadedPlace): void {
	const globalDir = dirname(hookHarnesses.codex!.globalFile(place))
	// One file per folder: `AGENTS.override.md` hides `AGENTS.md`.
	for (const folder of [globalDir, ...fromRoot(place)]) {
		const override = join(folder, 'AGENTS.override.md')
		add(loaded, read(override)?.trim() ? override : join(folder, 'AGENTS.md'))
	}
}

/** Copilot CLI follows only relative imports that stay in the folder, and none in `GEMINI.md` (E-COPILOT-H3). */
function copilot(loaded: Loaded, place: LoadedPlace): void {
	const globalFile = hookHarnesses['copilot-cli']!.globalFile(place)
	add(loaded, globalFile, (target) => within(dirname(globalFile), target), place.home, true)
	const inRepository = (target: string) => within(place.root, target)
	for (const folder of fromRoot(place)) {
		for (const name of ['.github/copilot-instructions.md', 'AGENTS.md', 'CLAUDE.md', '.claude/CLAUDE.md'])
			add(loaded, join(folder, name), inRepository, place.home, true)
		add(loaded, join(folder, 'GEMINI.md'))
	}
}

/** The files `harness` loads in a session at `place`; none for a harness with no hook here. */
export function loadedInstructionFiles(harness: HarnessId, place: LoadedPlace): LoadedFile[] {
	const loaded: Loaded = new Map()
	if (harness === 'claude-code') claude(loaded, place)
	else if (harness === 'codex') codex(loaded, place)
	else if (harness === 'copilot-cli') copilot(loaded, place)
	return [...loaded.values()]
}
