import { basename, dirname, join } from 'node:path'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { canonical, type ReferenceLayers } from '../references/reference-layers.js'
import {
	candidateFiles,
	layerNames,
	type ReferenceTraceLayer,
	type ResolvedReference,
	resolveReference,
} from '../references/resolve-reference.js'
import { skillHoldings, withDefault } from '../references/skill-defaults.js'
import { givenFront, modelText } from '../skill-design/dependency-closure.js'
import { runLayers } from '../skill-design/input-hashes.js'
import { findSkillPlugin, pluginSkills, type SkillPlugin, sharedReferencePlugin } from '../skill-design/skill-plugin.js'

/** The named reference a file is a layer of, when more than one layer composes it (instruction-explain R41). */
export type ComposedReference = {
	reference: string
	/** The layers it is composed from, the lowest first, such as `plugin demo`. */
	layers: string[]
	/** The language version the composed reference opts in with; absent when it does not opt in. */
	version?: string
	/** The layer whose front matter gave the opt-in; absent when the comment form in the composed text gave it. */
	optInFrom?: string
}

/** How a layer reads in the output, which names no absolute path. */
function layerLabel({ tier, plugin, skill }: ReferenceTraceLayer): string {
	if (tier === 'plugin') return `plugin ${plugin}`
	if (tier === 'default') return `default of ${skill}`
	return tier === 'repo' ? 'repository' : tier
}

/** Whether a layer's own front matter declares the opt-in, so the composed one can come from it. */
function declaresOptIn({ frontmatter }: ReferenceTraceLayer): boolean {
	const metadata = givenFront(frontmatter)?.['metadata']
	return typeof metadata === 'object' && metadata !== null && 'ail' in metadata
}

/** What a resolved reference is composed from, when the file is one of two or more of its layers in use. */
function composedOf(path: string, resolved: ResolvedReference): ComposedReference | undefined {
	if (resolved.status !== 'found' || resolved.format !== 'markdown') return undefined
	const used = resolved.trace.layers.filter(({ outcome }) => outcome === 'used' || outcome === 'stale')
	if (used.length < 2 || !used.some((layer) => canonical(layer.path) === path)) return undefined
	const reference = resolved.trace.alias?.resolvedAs ?? resolved.name
	const layers = used.map(layerLabel).reverse()
	// The one parse `skill test` reads a reference's opt-in with (instruction-model R33).
	const model = parseInstructionFile(
		modelText(resolved.content ?? ''),
		`ref:${reference}`,
		givenFront(resolved.metadata),
	)
	if (!model) return { reference, layers }
	// The trace lists the layers highest first, and the highest one that declares a key gives it.
	const from = model.optIn === 'comment' ? undefined : used.find(declaresOptIn)
	return { reference, layers, version: model.version, ...(from ? { optInFrom: layerLabel(from) } : {}) }
}

/** The name a file goes by in the layer that reads its folder. */
function nameIn(source: ReferenceLayers, path: string): string | undefined {
	return source.layers
		.flatMap((layer) => layerNames(layer).map((name) => ({ layer, name })))
		.find(({ layer, name }) => candidateFiles(layer, name).some((file) => canonical(join(layer.dir, file)) === path))
		?.name
}

/** The layers a run of `skill test` reads for each skill of a plugin, whose own default may be the lowest, then with no skill. */
function sharedSources(layers: ReferenceLayers, plugin: SkillPlugin): ReferenceLayers[] {
	return [...pluginSkills(plugin.root), undefined].map((skill) => ({
		layers: runLayers(layers, plugin, skill),
		harnesses: [],
	}))
}

/**
 * The named reference the file at `file` is a layer of, composed as what reads it composes it: a skill's default and a
 * plugin's shared reference as a run of `skill test` does, any other file as the reference loads from the working
 * folder, or else from the file's own repository. Undefined for a file that is no layer, the only layer, or not used.
 */
export async function composedReference(
	file: string,
	skillFolder: string | undefined,
	layersFrom: (cwd: string) => Promise<ReferenceLayers>,
): Promise<ComposedReference | undefined> {
	// Every layer reads a `references` folder, so any other file is told apart without reading a layer.
	const inFolder = basename(dirname(file)) === 'references'
	const isReadme = basename(file) === 'README.md' && basename(dirname(dirname(file))) === 'references'
	if (!/\.md$/.test(file) || !(inFolder || isReadme)) return undefined
	const path = canonical(file)
	const composedFrom = (sources: ReferenceLayers[]): ComposedReference | undefined => {
		for (const source of sources) {
			const name = nameIn(source, path)
			const found =
				name === undefined ? undefined : composedOf(path, resolveReference(name, source, { projectSections: false }))
			if (found) return found
		}
		return undefined
	}
	const here = await layersFrom(process.cwd())
	if (skillFolder !== undefined)
		return composedFrom([{ layers: runLayers(here, findSkillPlugin(skillFolder), skillFolder), harnesses: [] }])
	const plugin = sharedReferencePlugin(file)
	if (plugin) return composedFrom(sharedSources(here, plugin))
	for (const cwd of [undefined, dirname(file)]) {
		const layers = cwd === undefined ? here : await layersFrom(cwd)
		const name = nameIn(layers, path)
		if (name === undefined) continue
		// A skill's default of the name is the lowest layer when that skill loads it.
		const defaults = skillHoldings(layers).filter((item) => item.name === name)
		return composedFrom([...defaults.map(({ skill }) => withDefault(layers, skill.folder)), layers])
	}
	return undefined
}
