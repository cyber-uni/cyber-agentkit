import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

export const manifest = (name: string, folder?: string | undefined) =>
	JSON.stringify({
		name,
		extensions: folder === undefined ? {} : { 'org.cyberuni.cyber-agentkit': { sections: folder } },
	})

export function tempRoot(): string {
	return mkdtempSync(join(tmpdir(), 'section-history-'))
}

export function put(root: string, path: string, text: string): void {
	mkdirSync(dirname(join(root, path)), { recursive: true })
	writeFileSync(join(root, path), text)
}

export function git(root: string, ...args: string[]): string {
	return execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' })
}

/** A section file exactly as given: the marker front matter (and any more metadata lines), then `body`. */
export const rawSectionFile = (body: string, ...meta: string[]) =>
	`---\ninstruction-section: 1\n${meta.map((line) => `${line}\n`).join('')}---\n${body}`

/** A well-formed section file: `rawSectionFile`, with a heading line put first when `body` has none (R34). */
export const sectionFile = (body: string, ...meta: string[]) =>
	rawSectionFile(/^#{1,6} /.test(body.trimStart()) ? body : `# S\n${body}`, ...meta)

/** A history text with one entry holding `wording`. */
export const entry = (wording: string, date = '2026-01-01', reason = 'why') =>
	`## Superseded ${date} — ${reason}\n\n\`\`\`markdown\n${wording}\n\`\`\`\n`

/** A git repository holding a plugin whose sections folder is `refs`, committed as `base`. */
export function committedPlugin(files: Record<string, string>): string {
	const root = tempRoot()
	git(root, 'init', '-q', '-b', 'main')
	put(root, 'plugin.json', manifest('plug', 'refs'))
	for (const [path, text] of Object.entries(files)) put(root, path, text)
	git(root, 'add', '-A')
	git(root, 'commit', '-q', '-m', 'base')
	git(root, 'tag', 'base')
	return root
}
