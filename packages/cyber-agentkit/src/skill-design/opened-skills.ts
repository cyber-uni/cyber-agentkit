/** One tool call of a run: its tool's name, its input, and the folder it was made from when the harness says. */
export type OpenedCall = { name: string; input: unknown; cwd?: string | undefined }

/** Node's `path`, handed in because `openedSkills` is embedded as text and may import nothing. */
type PathModule = {
	sep: string
	basename(path: string): string
	resolve(...paths: string[]): string
	posix: { normalize(path: string): string }
}

/**
 * The skills of a plugin copy whose files a run's tool calls opened by path (#830), each by its folder from the copy's
 * root, as `skills` lists them, sorted. Undefined when it cannot be told, so every skill has to count: a call reaches
 * the copy's root, a folder that holds its skills, or a folder above the copy; a shell command names anything else in
 * the copy that is no plain document, since a script there can read any skill; a path climbs with `..`; or a subagent
 * of the plugin starts, whose definition can load skills with no call (E-SA-CC-2). A script inside a skill's folder
 * counts as that skill alone, though it could read another.
 *
 * `calls` must hold each call whole: a cut one hides the path it opens. The promptfoo provider embeds this function
 * with `openedSkills.toString()`, so it must stay self-contained, with no import and no helper outside its body.
 */
export function openedSkills(
	calls: readonly OpenedCall[],
	copy: { root: string; skills: readonly string[]; dir: string },
	path: PathModule,
): string[] | undefined {
	// Paths are compared with `/` and in lower case, since a file system that ignores case opens either spelling.
	const plain = (text: string) => (path.sep === '\\' ? text.split('\\').join('/') : text).toLowerCase()
	const root = plain(path.resolve(copy.root))
	const mark = plain(path.basename(copy.root))
	const skills = copy.skills.map((folder) => ({ folder, at: plain(folder) }))
	const document = /\.(md|mdx|txt|json|jsonc|ya?ml|toml|csv|html|css|svg|png)$/
	const opened = new Set<string>()
	let unknown = false
	// `within` is a path from the copy's root. Only a file tool opens exactly the path it is given.
	const open = (within: string, exact: boolean) => {
		const at = path.posix.normalize(within.replace(/^\/+/, '') || '.').replace(/\/+$/, '')
		const skill = skills.find((item) => at === item.at || at.startsWith(`${item.at}/`))
		if (skill) opened.add(skill.folder)
		else if (at === '.' || at.startsWith('..') || skills.some((item) => item.at.startsWith(`${at}/`))) unknown = true
		else if (!exact && !document.test(at)) unknown = true
	}
	// Up to a wildcard or a variable, a path is known only to the folder before it.
	const known = (token: string) => {
		const cut = token.search(/[*?[{$]/)
		return cut < 0 ? token : token.slice(0, token.lastIndexOf('/', cut) + 1)
	}
	const openPath = (given: string, cwd: string, exact: boolean) => {
		const token = known(given)
		const marked = token.lastIndexOf(mark)
		if (marked >= 0) return open(token.slice(marked + mark.length), exact)
		const at = plain(path.resolve(cwd, token))
		const above = at === '/' ? at : `${at}/`
		if (at === root || at.startsWith(`${root}/`)) open(at.slice(root.length), exact)
		// macOS spells its temporary folder both with `/private` and without.
		else if (root.startsWith(above) || root.startsWith(`/private${above}`)) unknown = true
	}
	const strings = (value: unknown): string[] =>
		typeof value === 'string'
			? [value]
			: value && typeof value === 'object'
				? Object.values(value as Record<string, unknown>).flatMap(strings)
				: []
	for (const call of calls) {
		if (call.name === 'Skill') continue
		const input = (call.input ?? {}) as Record<string, unknown>
		const cwd = plain(call.cwd ?? copy.dir)
		const inside = cwd.includes(mark)
		if (call.name === 'Agent' || call.name === 'Task') {
			// The subagent's own calls are among `calls`; its definition may name skills to load.
			if (String(input['subagent_type'] ?? '').includes(':')) unknown = true
			continue
		}
		const exact = ['Read', 'Grep', 'Glob', 'Edit', 'MultiEdit', 'Write', 'NotebookEdit'].includes(call.name)
		const { file_path, notebook_path, path: folder, pattern, ...rest } = input
		if (exact) {
			const target = plain(String(file_path ?? notebook_path ?? folder ?? '.'))
			const glob = call.name === 'Glob' ? plain(String(pattern ?? '')) : ''
			if (/^([a-z]:)?\//.test(glob)) openPath(glob, cwd, true)
			else {
				openPath(target, cwd, true)
				if (glob.includes('..')) openPath(`${target}/${glob}`, cwd, true)
			}
		} else if (inside) openPath('.', cwd, false)
		// What a file tool writes can be a script that a later command runs, so the paths of the copy in it count too.
		for (const text of strings(exact ? rest : input).map(plain)) {
			const named = text.includes(mark)
			for (const token of text.split(/[\s'"`;|&()<>=,:]+/)) {
				const elsewhere = (/^\//.test(token) && !/^\/\/+$/.test(token)) || /^\.\.(\/|$)/.test(token)
				if (token.includes(mark) || (!exact && elsewhere)) openPath(token, cwd, false)
				// The copy is in the temporary folder, so a search of that folder reaches it.
				if (!exact && /^\$\{?tmpdir\}?(\/?$|\/[^/]*[*?])/.test(token)) unknown = true
				// After a `cd`, or from a variable, a path that climbs can reach any skill.
				if ((named || inside) && (/^\.\.(\/|$)/.test(token) || (token.includes('$') && token.includes('..'))))
					unknown = true
			}
			if (named && !exact && /\bdirname\b/.test(text)) unknown = true
		}
	}
	return unknown ? undefined : [...opened].sort()
}
