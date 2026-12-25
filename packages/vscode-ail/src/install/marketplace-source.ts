/**
 * The marketplace sources a user may type. A source goes to a command as one argument, never through a shell. It is
 * still held to these forms and characters, so it cannot read as an option, name a git remote helper such as `ext::`,
 * or carry anything Windows would expand where a harness is a `.cmd` file.
 */
const forms = [
	// GitHub repository: `org/repo`
	/^[A-Za-z0-9][A-Za-z0-9-]*\/(?!\.{1,2}$)[A-Za-z0-9._-]+$/,
	// HTTPS Git URL, with no credentials in it
	/^https:\/\/[A-Za-z0-9][A-Za-z0-9.-]*(:\d+)?\/[A-Za-z0-9._~+/-]+$/,
	// SSH Git URL: `user@host:path`
	/^[A-Za-z0-9_][A-Za-z0-9_.-]*@[A-Za-z0-9][A-Za-z0-9.-]*:(?!-)[A-Za-z0-9._~+/-]+$/,
]

export const ourSource = 'cyber-uni/marketplace'

export const isMarketplaceSource = (value: string): boolean => forms.some((form) => form.test(value))

/**
 * One key for every way to write one repository. A harness may list `org/repo` back as its HTTPS URL, so GitHub's forms
 * share a key. Other hosts keep their transport: two URLs there need not name one repository.
 */
export function sourceKey(source: string): string {
	const bare = source
		.trim()
		.replace(/\/+$/, '')
		.replace(/\.git$/, '')
	const github =
		/^(?:(?:https|ssh):\/\/(?:git@)?github\.com\/|git@github\.com:)?([A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9._-]+)$/i.exec(
			bare,
		)
	return github ? `github:${github[1]?.toLowerCase()}` : bare
}

export const sameSource = (a: string, b: string): boolean => sourceKey(a) === sourceKey(b)
