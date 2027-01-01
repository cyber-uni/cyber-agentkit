import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { expect, it } from 'vitest'

/**
 * The layers of this folder, top first. A module imports from its own layer and the ones above it, never from one below,
 * and no modules import each other in a cycle. A type-only import counts as any other import: a type is part of what a
 * layer knows.
 */
const layers = {
	// What a token or a comment says: needs no file and no Markdown parser.
	grammar: [
		'annotation-comment',
		'annotations',
		'declaration-keys',
		'heading-annotation-run',
		'identifier',
		'laid-over',
		'language-version',
		'parse-target',
		'record-keys',
		'seals',
		'section-address',
		'source-text',
		'states',
		'qualifiers',
	],
	// What a file declares.
	model: [
		'check-instruction-file',
		'complete-instruction-path',
		'complete-instruction-text',
		'declaration',
		'find-section',
		'front-matter',
		'instruction-model',
		'instruction-model-schema',
		'keyword-help',
		'missed-opt-in',
		'parse-instruction-file',
		'parse-instruction-tree',
		'parse-mentions',
		'read-markdown',
		'repeated-declaration',
		'resolve-edges',
		'short-keys',
	],
	// What names what, across files.
	uses: ['cited-uses', 'find-uses', 'instruction-home', 'overrides', 'section-dependencies', 'trace-instruction-id'],
	// What has to change in a file's text.
	changes: [
		'annotate-instruction-id',
		'tool-keys',
		'written-over',
		'declaration-edit',
		'declaration-text',
		'delete-instruction-id',
		'delete-instruction-text',
		'follow-overrides',
		'format-instruction-file',
		'init-instruction-file',
		'merge-declarations',
		'merge-instruction-section',
		'migrate-id-keys',
		'move-instruction-section',
		'place-section',
		'rename-instruction-id',
		'renew-seals',
		'rewrite-uses',
		'shift-headings',
		'split-instruction-section',
		'statement-records',
	],
}

/** The public entry, which re-exports from every layer, so no module may import it. */
const entry = 'index'

/** Files only tests read, which are in no layer. */
const testSupport = /(\.test|\.fixture)$|^instruction-fixtures$/

/** What each module imports, by module: a name in this folder, or a path from it for a module outside. */
type Imports = Record<string, string[]>

const specifiers = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.[^'"]+)['"]/g

function readImports(folder: string): Imports {
	const imports: Imports = {}
	const read = (name: string) => {
		if (imports[name] !== undefined) return
		const file = join(folder, `${name}.ts`)
		const found = [...readFileSync(file, 'utf8').matchAll(specifiers)].map(([, specifier]) => {
			const target = resolve(dirname(file), (specifier as string).replace(/\.js$/, '.ts'))
			if (!existsSync(target)) throw new Error(`${name} imports ${specifier}, which names no TypeScript file`)
			return relative(folder, target).replace(/\.ts$/, '')
		})
		imports[name] = [...new Set(found)]
		for (const one of imports[name]) read(one)
	}
	for (const file of readdirSync(folder)) {
		const name = file.replace(/\.ts$/, '')
		if (name !== file && !testSupport.test(name)) read(name)
	}
	return imports
}

/** Every way `imports` breaks the layers: a module in no layer, an import of a lower layer, or a cycle. */
function layerFaults(imports: Imports, assigned: Record<string, readonly string[]>): string[] {
	const names = Object.keys(assigned)
	const depth = new Map(names.flatMap((layer, at) => assigned[layer]?.map((module) => [module, at] as const) ?? []))
	const faults: string[] = []
	const inFolder = (name: string) => !name.startsWith('..')
	for (const module of Object.keys(imports).filter(inFolder))
		if (module !== entry && !depth.has(module)) faults.push(`${module} is in no layer`)
	for (const module of depth.keys()) if (imports[module] === undefined) faults.push(`${module} is no module`)
	// An import of a module outside the folder is followed back to what that one imports from it.
	const reached = (name: string, seen: Set<string>): string[] =>
		(imports[name] ?? []).flatMap((one) => {
			if (inFolder(one)) return [one]
			if (seen.has(one)) return []
			seen.add(one)
			return reached(one, seen)
		})
	for (const [module, at] of depth)
		for (const one of reached(module, new Set())) {
			const below = depth.get(one)
			if (one === entry) faults.push(`${module} imports the public entry`)
			else if (below !== undefined && below > at)
				faults.push(`${module} (${names[at]}) imports ${one} (${names[below]})`)
		}
	const done = new Set<string>()
	const path: string[] = []
	const visit = (module: string) => {
		const at = path.indexOf(module)
		if (at >= 0) faults.push(`cycle: ${[...path.slice(at), module].join(' -> ')}`)
		if (at >= 0 || done.has(module)) return
		path.push(module)
		for (const one of imports[module] ?? []) visit(one)
		path.pop()
		done.add(module)
	}
	for (const module of Object.keys(imports)) visit(module)
	return faults
}

it('every source module is in one layer, imports no lower layer, and is in no import cycle', () => {
	const all = Object.values(layers).flat()
	expect(all).toEqual([...new Set(all)])
	expect(layerFaults(readImports(import.meta.dirname), layers)).toEqual([])
})

const two = { grammar: ['token'], model: ['file'] }

it('fails on an import of a lower layer', () => {
	expect(layerFaults({ token: ['file'], file: [] }, two)).toEqual(['token (grammar) imports file (model)'])
})

it('fails on an import of a lower layer through a module outside the folder', () => {
	const imports = { token: ['../other/name'], file: [], '../other/name': ['file'] }
	expect(layerFaults(imports, two)).toEqual(['token (grammar) imports file (model)'])
})

it('fails on an import cycle', () => {
	const imports = { token: ['mark'], mark: ['token'], file: [] }
	expect(layerFaults(imports, { ...two, grammar: ['token', 'mark'] })).toEqual(['cycle: token -> mark -> token'])
})

it('fails on a module in no layer', () => {
	expect(layerFaults({ token: [], file: [], extra: [] }, two)).toEqual(['extra is in no layer'])
})
