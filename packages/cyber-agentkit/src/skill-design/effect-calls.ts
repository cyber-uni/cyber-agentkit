/**
 * Finds the lines of a script that make an effect outside the run (#749), by the command they call. It matches text, so
 * it can be wrong both ways: a command whose name is built as the script runs is not found.
 */

/** A command that makes an effect, and, when only some of its calls do, what those calls' arguments hold. */
type EffectCommand = { name: string; args?: RegExp }

/** The effects known by the commands that make them. An effect not here can be declared, and has no command to look for. */
export const knownEffects: Record<string, EffectCommand[]> = {
	'system:power': [
		{ name: 'shutdown' },
		{ name: 'shutdown.exe' },
		{ name: 'reboot' },
		{ name: 'poweroff' },
		{ name: 'halt' },
		{ name: 'systemctl', args: /\b(poweroff|reboot|halt|kexec|suspend|hibernate|hybrid-sleep)\b/ },
		...['powershell', 'powershell.exe', 'pwsh', 'pwsh.exe'].map((name) => ({
			name,
			args: /\b(stop|restart)-computer\b/i,
		})),
	],
	'net:npm-publish': ['npm', 'pnpm', 'yarn'].map((name) => ({ name, args: /^\s*(-\S+\s+)*(npm\s+)?publish\b/ })),
	'net:github-write': [{ name: 'gh', args: /^\s*(pr\s+merge|release\s+(create|delete)|repo\s+delete)\b/ }],
}

/** One line that makes an effect. `path` is set when it calls the command by an absolute path. */
export type EffectCall = { effect: string; command: string; line: number; path?: string }

const shellFile = /\.(sh|bash|zsh|ksh)$/i
const codeFile = /\.([cm]?[jt]s|py|rb|pl|php)$/i
const powershellFile = /\.ps1$/i
const comment = /^\s*(#|\/\/|\*|\/\*|<#|REM\b|::)/i

/** Whether a file is a script by its name, or, with no extension, by its first line. */
export function isScript(file: string, text: string): boolean {
	return (
		shellFile.test(file) ||
		codeFile.test(file) ||
		powershellFile.test(file) ||
		/\.(cmd|bat)$/i.test(file) ||
		(!/\.[^/]*$/.test(file) && text.startsWith('#!'))
	)
}

const escaped = (name: string) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const pathPrefix = '((?:[A-Za-z]:|~)?[^\\s"\'`;|&()={}$]*[/\\\\])?'
/** Where a shell starts a command: a line, after an operator or a word that runs the rest, or a default held in a variable. */
const shellStart =
	'(?:^|[;&|(`]|\\b(?:then|do|else|exec|nohup|eval|time|which|sudo(?:\\s+-\\S+)*|command(?:\\s+-v)?)\\s+|\\b\\w*(?:CMD|COMMAND|BIN|EXE)(?::?-|=))\\s*["\']?'
/** A call that starts a program in JavaScript, TypeScript, Python, Ruby, and the like. */
const codeStart =
	'(?:\\b(?:exec\\w*|spawn\\w*|system|popen|Popen|run|call|check_call|check_output)\\s*\\(\\s*\\[?\\s*["\'`]|\\$`)'
/** A label of a shell `case`, whose words are values, not commands. */
const caseLabel = /^\s*["']?[\w.*-]+["']?(\s*\|\s*["']?[\w.*-]+["']?)*\)/

/** The calls in a script's text that make a known effect. */
export function effectCalls(file: string, text: string): EffectCall[] {
	const code = codeFile.test(file)
	const found: EffectCall[] = []
	text.split('\n').forEach((raw, index) => {
		if (comment.test(raw)) return
		const line = code ? raw : raw.replace(caseLabel, '')
		for (const [effect, commands] of Object.entries(knownEffects)) {
			if (
				effect === 'system:power' &&
				powershellFile.test(file) &&
				/(^|[;|{&]\s*|^\s+)(Stop|Restart)-Computer\b/i.test(line)
			)
				found.push({ effect, command: 'powershell', line: index + 1 })
			for (const { name, args } of commands) {
				const pattern = new RegExp(
					`${code ? codeStart : shellStart}${pathPrefix}${escaped(name)}(?=$|[\\s"'\`;|&}])(?!\\s*(\\(|=))`,
				)
				const match = pattern.exec(line)
				if (!match) continue
				// The arguments as words, whether the script writes them as text or as a list.
				const rest = line.slice(match.index + match[0].length).replace(/["'`,[\]]+/g, ' ')
				if (args && !args.test(rest)) continue
				const path = match[1]
				found.push({
					effect,
					command: name,
					line: index + 1,
					...(path && /^([A-Za-z]:|[/~])/.test(path) ? { path: `${path}${name}` } : {}),
				})
			}
		}
	})
	return found
}

/** Variables that describe the machine or the session, so reading one is no switch of the script's own. */
const ambient =
	/^(HOME|PATH|PWD|OLDPWD|TMPDIR|TMP|TEMP|USER|USERNAME|USERPROFILE|LOGNAME|SHELL|TERM|LANG|LC_\w+|EDITOR|CI|NODE_ENV|XDG_\w+|APPDATA|LOCALAPPDATA)$/i
const environmentReads = [
	/\$\{([A-Za-z_]\w*):?[-+=?]/g,
	/\bprocess\.env(?:\.|\[\s*["'])([A-Za-z_]\w*)/g,
	/\benviron(?:\.get\(|\[)\s*["']([A-Za-z_]\w*)/g,
	/\bgetenv\(\s*["']([A-Za-z_]\w*)/g,
	/\$env:([A-Za-z_]\w*)/gi,
	/\bENV(?:\.fetch\(|\[)\s*["']([A-Za-z_]\w*)/g,
]

/** Whether a script takes an override or a dry-run switch, so a test can run it without its effect. */
export function takesOverride(text: string): boolean {
	return (
		/\bdry[-_ ]?run\b/i.test(text) ||
		environmentReads.some((pattern) => [...text.matchAll(pattern)].some((match) => !ambient.test(match[1] as string)))
	)
}
