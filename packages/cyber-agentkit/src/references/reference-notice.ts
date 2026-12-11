import { stringify } from 'yaml'

/** The frontmatter key that tells an agent opening a reference file by path that the file is one tier of a reference (#589). */
export const noticeKey = 'notice'

/** The notice a file of the reference `name` carries; `load` never prints it. */
export function referenceNotice(name: string): string {
	const bare = name.slice(name.lastIndexOf('/') + 1)
	return `One tier of the reference \`${bare}\`. Another tier may override it: resolve it with the \`reference\` skill (\`reference load ${bare}\`), and read this file only when that cannot run.`
}

/** Whether frontmatter holds a notice. */
export function hasNotice(frontmatter: Record<string, unknown> | undefined): boolean {
	return typeof frontmatter?.[noticeKey] === 'string' && (frontmatter[noticeKey] as string).trim().length > 0
}

/**
 * Frontmatter text with the notice for `name` set, the rest of it kept as written: a `notice` line already there is
 * replaced in place, else the line goes last. `raw` is a whole file; a file with no frontmatter gets one.
 */
export function withNoticeText(raw: string, name: string, frontmatter: RegExp): string {
	const line = stringify({ [noticeKey]: referenceNotice(name) }, { lineWidth: 0 }).trimEnd()
	const match = frontmatter.exec(raw)
	if (!match) return `---\n${line}\n---\n${raw.startsWith('\n') || raw === '' ? '' : '\n'}${raw}`
	const inner = match[1] as string
	const next = /^notice:.*$/m.test(inner)
		? inner.replace(/^notice:.*$/m, () => line)
		: inner.trim() === ''
			? line
			: `${inner}\n${line}`
	return `---\n${next}\n---\n${raw.slice(match[0].length)}`
}
