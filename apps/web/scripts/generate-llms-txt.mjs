// Writes `public/llms.txt` from the docs content collection. `--check` writes nothing and exits 1 when the
// file on disk differs from a fresh render, so a page added without regenerating fails CI.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ORIGIN, parseFrontmatter, renderLlmsTxt } from './llms-txt-lib.mjs'

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const docs = join(web, 'src/content/docs')
const target = join(web, 'public/llms.txt')

const INTRO = `# cyber-agentkit

> Engineer your agent instructions like software: AIL gives AGENTS.md and skills structure, so tools can catch broken references, trace what depends on a rule, and refactor safely. An agent-harness-agnostic toolkit that also tests skills, compares wordings by running real agents, loads guides that users and repositories can customize, detects the running harness, checks plugin dependencies, and leases git worktrees. It ships as a library, a command line, and an agent plugin.

Every page below is also plain Markdown, with no HTML: append \`.md\` to a page's path, as in \`${ORIGIN}reference-system/interfaces.md\`. Read only the page that answers the question. Pages for each skill, each CLI command, and each registry entry are generated at build time and are not listed here; their paths follow the same \`.md\` rule, and \`${ORIGIN}registry.json\` lists every registered entry.`

/** @param {string} dir */
function* walk(dir) {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name)
		if (entry.isDirectory()) yield* walk(path)
		else if (/\.mdx?$/.test(entry.name)) yield path
	}
}

const pages = [...walk(docs)].map((path) => {
	const rel = relative(docs, path).split('\\').join('/')
	const id = rel.replace(/\.mdx?$/, '').replace(/(^|\/)index$/, '')
	return { id, mdx: rel.endsWith('.mdx'), ...parseFrontmatter(readFileSync(path, 'utf8'), rel) }
})
// The home page is the file's own header, not a list entry.
const text = renderLlmsTxt(
	pages.filter((p) => p.id !== ''),
	INTRO,
)

if (process.argv.includes('--check')) {
	let current = ''
	try {
		current = readFileSync(target, 'utf8')
	} catch {}
	if (current !== text) {
		process.stderr.write(
			'apps/web/public/llms.txt is out of date. Run `pnpm web generate:llms` and commit the result.\n',
		)
		process.exit(1)
	}
	process.stdout.write('llms.txt is up to date\n')
} else {
	writeFileSync(target, text)
	process.stdout.write(`wrote ${relative(process.cwd(), target)}\n`)
}
