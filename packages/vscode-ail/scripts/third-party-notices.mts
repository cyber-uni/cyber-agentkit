// A rolldown plugin that writes the license of every npm package whose code is in the bundle.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Rolldown } from 'tsdown'

/** The folder of the npm package that holds `file`, or `undefined` for this repository's own code. */
function packageFolder(file: string): string | undefined {
	if (!/[\\/]node_modules[\\/]/.test(file)) return undefined
	for (let folder = dirname(file); dirname(folder) !== folder; folder = dirname(folder)) {
		const manifest = join(folder, 'package.json')
		// A nested `package.json` that only sets `type` is not the package's own.
		if (existsSync(manifest) && JSON.parse(readFileSync(manifest, 'utf8')).version) return folder
	}
	return undefined
}

/** The text of the notices file for the packages in `folders`. */
function noticesText(folders: Iterable<string>) {
	const notices = new Map<string, string>()
	for (const folder of folders) {
		const { name, version, license } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'))
		const files = readdirSync(folder).filter((file) => /^(licen[cs]e|notice|third-?party-?notices)/i.test(file))
		if (files.length === 0) throw new Error(`${name}@${version} has no license file to ship`)
		const texts = files.sort().map((file) => readFileSync(join(folder, file), 'utf8').replace(/\r\n/g, '\n').trim())
		notices.set(`${name} ${version} (${license})`, texts.join('\n\n'))
	}
	return `This extension includes code from these packages.\n${[...notices]
		.sort(([a], [b]) => (a < b ? -1 : 1))
		.map(([title, text]) => `\n${'-'.repeat(80)}\n${title}\n\n${text}\n`)
		.join('')}`
}

/** One plugin for all the bundles, so `file` names the packages of every one, whichever is written last. */
export function thirdPartyNotices(file: string): Rolldown.Plugin {
	const folders = new Set<string>()
	return {
		name: 'third-party-notices',
		generateBundle(_, bundle) {
			for (const chunk of Object.values(bundle)) {
				if (chunk.type !== 'chunk') continue
				for (const [id, { renderedLength }] of Object.entries(chunk.modules)) {
					// The bundler marks the wrappers it makes with a leading null and a query.
					const folder = renderedLength > 0 ? packageFolder(id.replace(/^\0/, '').replace(/\?.*$/, '')) : undefined
					if (folder) folders.add(folder)
				}
			}
			writeFileSync(file, noticesText(folders))
		},
	}
}
