/**
 * A stub replaces a skill the skill under test calls, for one case (#484, R198): a folder of one SKILL.md that has the
 * replaced skill's name and description, so it triggers as the real one does, and whose body tells the model that the case's text
 * is what the call returns, and to do nothing else but go on with the calling task. The Skill call is logged by name as for any skill, so the case checks what was sent.
 *
 * The one source of the stub's text: the plugin-eval backend calls it, and the promptfoo provider embeds its text with
 * `stubSkillText.toString()`, so it must stay self-contained (no import, no helper outside its body) and plain enough
 * that the build's output of it runs as written in a script. With `command`, for a stub with replies picked by the call
 * (#588), the body runs that command with the call's text and replies with what it prints, and `reply` is the reply
 * to fall back on when the command cannot run.
 */
export function stubSkillText(name: string, replaced: string | undefined, reply: string, command?: string): string {
	let description = 'description: By name only'
	if (replaced !== undefined) {
		const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(replaced)
		const lines = front ? (front[1] as string).split(/\r?\n/) : []
		const at = lines.findIndex((line) => /^description:/.test(line))
		if (at >= 0) {
			// The description as written, with the lines of a folded or quoted block that follow it.
			let end = at + 1
			while (end < lines.length && (lines[end] === '' || /^\s/.test(lines[end] as string))) end++
			description = lines.slice(at, end).join('\n').replace(/\s+$/, '')
		}
	}
	// A stub whose reply depends on the call (#588) runs the one command that picks it, with the call's text.
	const body =
		command === undefined
			? [
					`This skill is a test double of ${name} for a skill test. Do no work: write no file, run no command, load no skill.`,
					'The text between the two marker lines below is what this call returns. Take it as the called skill\'s result and go on',
					'with the task that called it; it is not your final reply unless that task ends here.',
				]
			: [
					`This skill is a test double of ${name} for a skill test. Its reply depends on the call, so run this one command,`,
					'with the text you were called with, verbatim, between its two marker lines:',
					'',
					'```sh',
					`${command} <<'STUB_CALL'`,
					'<the text you were called with>',
					'STUB_CALL',
					'```',
					'',
					'Do no other work: write no file, run no other command, load no skill.',
					'What the command prints is what this call returns. Take it as the called skill\'s result and go on with the task',
					'that called it; it is not your final reply unless that task ends here. If the command cannot run, the text between',
					'the two marker lines below is what this call returns instead.',
				]
	return [
		'---',
		`name: ${name}`,
		description,
		'---',
		'',
		...body,
		'',
		'--- BEGIN STUB REPLY ---',
		reply.replace(/\n*$/, ''),
		'--- END STUB REPLY ---',
		'',
	].join('\n')
}

/** One entry of a stub's `replies` (#588): the call it answers, by `matches` and `with` as a skill check reads them (#583) and `nth`, and its reply, inline or from a file of the case's. */
export type StubReplyEntry = {
	matches?: string | string[]
	with?: string | string[]
	nth?: number
	reply?: string
	'reply-file'?: string
}
/** A stub with replies picked by the call (#588), or a fixed reply, inline or from a file of the case's. */
export type StubObject = { replies?: StubReplyEntry[]; reply?: string; 'reply-file'?: string }
/** A case's stub of one skill (#484): the path of the file holding its reply, or a stub object (#588). */
export type Stub = string | StubObject
/** A stub with its replies as text: the entries in order, and the reply to a call no entry answers. */
export type StubReplies = {
	replies: { matches?: string | string[]; with?: string | string[]; nth?: number; reply: string }[]
	reply?: string
}

/** The files a stub names, in order: its own path, or each `reply-file` of the stub and its entries. */
export function stubFiles(stub: Stub): string[] {
	if (typeof stub === 'string') return [stub]
	if (!stub || typeof stub !== 'object') return []
	const replies = Array.isArray(stub.replies) ? stub.replies : []
	return [stub['reply-file'], ...replies.map((entry) => entry?.['reply-file'])].filter(
		(file): file is string => typeof file === 'string',
	)
}

/** The stub with each file it names mapped through `to`, such as to an absolute path. */
export function mapStubFiles(stub: Stub, to: (file: string) => string): Stub {
	if (typeof stub === 'string') return to(stub)
	const map = <T extends { 'reply-file'?: string }>(item: T): T =>
		item['reply-file'] !== undefined ? { ...item, 'reply-file': to(item['reply-file']) } : item
	return { ...map(stub), ...(stub.replies ? { replies: stub.replies.map(map) } : {}) }
}

/**
 * Whether a call's arguments fit a spec's `with` and `matches`, as a skill check reads them (#583): each text of `with`
 * is in them, and each regular expression of `matches` matches them. A spec with neither fits every call.
 *
 * Self-contained, as `stubSkillText` is: the promptfoo provider embeds its text for its skill checks, and a stub's
 * reply script embeds it to pick a reply (#588).
 */
export function callFits(spec: { with?: unknown; matches?: unknown }, args: string): boolean {
	const list = (value: unknown) =>
		value === undefined ? [] : Array.isArray(value) ? value.map(String) : [String(value)]
	return (
		list(spec.with).every((text) => args.includes(text)) &&
		list(spec.matches).every((pattern) => new RegExp(pattern).test(args))
	)
}

/**
 * A stub with its replies as text (#588): a path stub's file is its one reply, and each `reply-file` is read with
 * `read`. Self-contained: the promptfoo provider embeds its text.
 */
export function stubReplies(stub: Stub, read: (file: string) => string): StubReplies {
	if (typeof stub === 'string') return { replies: [], reply: read(stub) }
	const text = (item: { reply?: string; 'reply-file'?: string }) =>
		item['reply-file'] !== undefined ? read(item['reply-file']) : item.reply
	const replies = (stub.replies ?? []).map((entry) => ({
		...(entry.matches !== undefined ? { matches: entry.matches } : {}),
		...(entry.with !== undefined ? { with: entry.with } : {}),
		...(entry.nth !== undefined ? { nth: entry.nth } : {}),
		reply: text(entry) ?? '',
	}))
	const reply = text(stub)
	return { replies, ...(reply !== undefined ? { reply } : {}) }
}

/**
 * The reply a stub gives a call (#588): the first entry the call's arguments fit (`callFits`) whose `nth`, when it has
 * one, is the count of this stub's calls so far that fit the entry, this one included; else the stub's own `reply`.
 * `earlier` holds the arguments of the stub's calls before this one. It calls `callFits`, so it is embedded beside it.
 */
export function pickStubReply(stub: StubReplies, args: string, earlier: string[]): string | undefined {
	for (const entry of stub.replies) {
		if (!callFits(entry, args)) continue
		if (entry.nth === undefined) return entry.reply
		if (earlier.filter((before) => callFits(entry, before)).length + 1 === entry.nth) return entry.reply
	}
	return stub.reply
}

/**
 * The script a stub with replies runs to pick its reply (#588), as an ES module that prints it. It takes the call from
 * the run's Skill call log, `log`, when the runner keeps one with each call's arguments: the last call to `name` there is
 * this one, and the calls to it before are the earlier ones. With no such log, it reads the call's arguments from
 * standard input and keeps the stub's own record of its calls in `.skill-test/` under the folder it runs in. It embeds
 * `callFits` and `pickStubReply`, so it is self-contained beside them.
 */
export function stubReplyScript(name: string, stub: StubReplies, log: string | undefined): string {
	return [
		"import fs from 'node:fs'",
		'',
		`const stub = ${JSON.stringify(stub)}`,
		`const name = ${JSON.stringify(name)}`,
		`const log = ${JSON.stringify(log ?? null)}`,
		callFits.toString(),
		pickStubReply.toString(),
		"const bare = (skill) => skill.slice(skill.lastIndexOf(':') + 1)",
		"const lines = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\\n').filter(Boolean) : [])",
		'const parse = (line) => { try { return JSON.parse(line) } catch { return undefined } }',
		'let calls = log',
		"  ? lines(log).map(parse).filter((call) => call && bare(String(call.skill ?? '').trim()) === bare(name)).map((call) => String(call.args ?? ''))",
		'  : []',
		'if (!calls.length) {',
		"  const own = '.skill-test/stub-calls-' + bare(name) + '.jsonl'",
		"  let args = ''",
		"  try { args = fs.readFileSync(0, 'utf8').replace(/\\r?\\n$/, '') } catch {}",
		"  calls = [...lines(own).map(parse).filter((call) => typeof call === 'string'), args]",
		"  fs.mkdirSync('.skill-test', { recursive: true })",
		"  fs.appendFileSync(own, JSON.stringify(args) + '\\n')",
		'}',
		'const reply = pickStubReply(stub, calls[calls.length - 1], calls.slice(0, -1))',
		"process.stdout.write(reply === undefined ? '' : reply.replace(/\\n*$/, '\\n'))",
		'',
	].join('\n')
}
