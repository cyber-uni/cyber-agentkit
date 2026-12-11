#!/usr/bin/env node
// Copies the hand-written documentation pages from `apps/web/src/content/docs/` into `docs/`, the folder
// `reference docs` reads offline from the installed package. `--check` writes nothing and exits 1 when `docs/`
// differs from a fresh copy, so a page changed without running the sync fails CI.
//
// Not copied: the pages another generator writes from the CLI's own help or the registry (the skills, CLI, and
// requires pages, the interface and capability pages, the verbs page), and the interactive `.mdx` pages. A
// checkout does not hold the generated ones, and the command reads Markdown only.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GENERATED } from '../../../apps/web/scripts/llms-txt-lib.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const source = resolve(here, '../../../apps/web/src/content/docs')
const target = resolve(here, '../docs')

/** @param {string} dir @returns {Generator<string>} */
function* walk(dir) {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name)
		if (entry.isDirectory()) yield* walk(path)
		else yield path
	}
}

/** The pages to ship, as `{ id: file contents }` keyed by path under the docs folder. */
export function bundledPages() {
	const pages = {}
	for (const path of walk(source)) {
		if (!path.endsWith('.md')) continue
		const rel = relative(source, path).split('\\').join('/')
		const id = rel.replace(/\.md$/, '').replace(/(^|\/)index$/, '')
		if (GENERATED.some((re) => re.test(id))) continue
		pages[rel] = readFileSync(path, 'utf8')
	}
	return pages
}

function present() {
	const found = {}
	try {
		for (const path of walk(target)) found[relative(target, path).split('\\').join('/')] = readFileSync(path, 'utf8')
	} catch {}
	return found
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const wanted = bundledPages()
	if (process.argv.includes('--check')) {
		const have = present()
		const stale = [...new Set([...Object.keys(wanted), ...Object.keys(have)])]
			.filter((name) => wanted[name] !== have[name])
			.sort()
		if (stale.length) {
			process.stderr.write(
				`packages/cyber-agentkit/docs is out of date: ${stale.join(', ')}. Run \`pnpm --filter cyber-agentkit docs:sync\` and commit the result.\n`,
			)
			process.exit(1)
		}
		process.stdout.write('docs bundle is up to date\n')
	} else {
		rmSync(target, { recursive: true, force: true })
		for (const [name, text] of Object.entries(wanted)) {
			mkdirSync(dirname(join(target, name)), { recursive: true })
			writeFileSync(join(target, name), text)
		}
		const bytes = Object.values(wanted).reduce((sum, text) => sum + Buffer.byteLength(text), 0)
		process.stdout.write(`wrote ${Object.keys(wanted).length} pages, ${bytes} bytes, to docs/\n`)
	}
}
