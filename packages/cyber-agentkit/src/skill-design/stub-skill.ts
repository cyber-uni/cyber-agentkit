/**
 * A stub replaces a skill the skill under test calls, for one case (#484, R198): a folder of one SKILL.md that has the
 * replaced skill's name and description, so it triggers as the real one does, and its other front-matter fields (#621),
 * such as `metadata`, so a lookup by them finds it as it finds the real one. Its body tells the model that the case's text
 * is what the call returns, and to do nothing else but go on with the calling task. The Skill call is logged by name as for any skill, so the case checks what was sent.
 *
 * The one source of the stub's text: the plugin-eval backend calls it, and the promptfoo provider embeds its text with
 * `stubSkillText.toString()`, so it must stay self-contained (no import, no helper outside its body) and plain enough
 * that the build's output of it runs as written in a script. A replaced skill with `context: fork` keeps it (#943), so
 * the stub runs on a subagent as the skill does and returns as a tool result (E-CC-H21). It keeps `agent` too, unless
 * the stub runs a command, which an agent's tool list could refuse. With `command`, for a stub with replies picked by the call
 * (#588), the body runs that command with the call's text and replies with what it prints, and `reply` is the reply
 * to fall back on when the command cannot run.
 */
export function stubSkillText(name: string, replaced: string | undefined, reply: string, command?: string): string {
	let description = 'description: By name only'
	// The other front-matter fields a lookup could read (#621), such as `metadata` or `user-invocable`, as written.
	// Not the ones that change what the skill may do or which model runs it (`allowed-tools`, `disallowed-tools`, `hooks`,
	// `model`): a stub does no work. Where it runs, `context` and `agent`, is decided below (#943).
	const carried: string[] = []
	let forked = false
	if (replaced !== undefined) {
		const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(replaced)
		const lines = front ? (front[1] as string).split(/\r?\n/) : []
		// Each top-level field is its key line and the lines that follow it up to the next key line.
		const fields: { key: string; lines: string[] }[] = []
		for (const line of lines) {
			const key = /^([A-Za-z_][\w-]*)\s*:/.exec(line)
			if (key) fields.push({ key: key[1] as string, lines: [line] })
			else if (fields.length) (fields[fields.length - 1] as { lines: string[] }).lines.push(line)
		}
		forked = fields.some(
			(field) => field.key === 'context' && /:\s*(["']?)fork\1\s*(#.*)?$/.test(field.lines[0] as string),
		)
		for (const field of fields) {
			const text = field.lines.join('\n').replace(/\s+$/, '')
			if (field.key === 'description') description = text
			else if (field.key === 'context' || field.key === 'agent') {
				if (forked && (field.key === 'context' || command === undefined)) carried.push(text)
			} else if (!['name', 'allowed-tools', 'disallowed-tools', 'hooks', 'model'].includes(field.key))
				carried.push(text)
		}
	}
	// A stub whose reply depends on the call (#588) runs the one command that picks it, with the call's text.
	// A forked stub's subagent has no calling task to go on with, so it is told what to reply. A harness that does not
	// fork the skill runs it in the caller's conversation, so it is told that case too.
	const returns = forked
		? [
				'Where this skill runs as its own subagent, reply with exactly that text and nothing else. Where it runs in the',
				"conversation that called it, take it as the called skill's result and go on with the task that called it.",
			]
		: undefined
	const body =
		command === undefined
			? [
					`This skill is a test double of ${name} for a skill test. Do no work: write no file, run no command, load no skill.`,
					...(returns
						? ['The text between the two marker lines below is what this call returns.', ...returns]
						: [
								"The text between the two marker lines below is what this call returns. Take it as the called skill's result and go on",
								'with the task that called it; it is not your final reply unless that task ends here.',
							]),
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
					...(returns
						? [
								'What the command prints is what this call returns. If the command cannot run, the text between the two marker',
								'lines below is what this call returns instead.',
								...returns,
							]
						: [
								"What the command prints is what this call returns. Take it as the called skill's result and go on with the task",
								'that called it; it is not your final reply unless that task ends here. If the command cannot run, the text between',
								'the two marker lines below is what this call returns instead.',
							]),
				]
	return [
		'---',
		`name: ${name}`,
		description,
		...carried,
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
	/** The file changes the reply reports (#601): `patch`, a diff file applied with `git apply`, or `files`, a folder copied over the run folder. */
	patch?: string
	files?: string
}
/** A stub with replies picked by the call (#588), or a fixed reply, inline or from a file of the case's. */
export type StubObject = {
	replies?: StubReplyEntry[]
	reply?: string
	'reply-file'?: string
	patch?: string
	files?: string
}
/** A case's stub of one skill (#484): the path of the file holding its reply, or a stub object (#588). */
export type Stub = string | StubObject
/** A stub with its replies as text: the entries in order, and the reply to a call no entry answers. */
export type StubReplies = {
	replies: {
		matches?: string | string[]
		with?: string | string[]
		nth?: number
		reply: string
		patch?: string
		files?: string
	}[]
	reply?: string
	/** The stub's own effects (#601), for its `reply`; an entry's are its own. `patch` is the diff's text, `files` a folder's path. */
	patch?: string
	files?: string
}

/** The files a stub names, in order: its own path, or each `reply-file` and `patch` of the stub and its entries. */
export function stubFiles(stub: Stub): string[] {
	if (typeof stub === 'string') return [stub]
	if (!stub || typeof stub !== 'object') return []
	const replies = Array.isArray(stub.replies) ? stub.replies : []
	return [stub['reply-file'], stub.patch, ...replies.flatMap((entry) => [entry?.['reply-file'], entry?.patch])].filter(
		(file): file is string => typeof file === 'string',
	)
}

/** The folders a stub's `files` name (#601), of the stub and its entries. */
export function stubFolders(stub: Stub): string[] {
	if (typeof stub === 'string' || !stub || typeof stub !== 'object') return []
	const replies = Array.isArray(stub.replies) ? stub.replies : []
	return [stub.files, ...replies.map((entry) => entry?.files)].filter(
		(folder): folder is string => typeof folder === 'string',
	)
}

/** The stub with each file it names mapped through `to`, such as to an absolute path. */
export function mapStubFiles(stub: Stub, to: (file: string) => string): Stub {
	if (typeof stub === 'string') return to(stub)
	const map = <T extends { 'reply-file'?: string; patch?: string; files?: string }>(item: T): T => {
		const out = { ...item }
		for (const key of ['reply-file', 'patch', 'files'] as const) if (out[key] !== undefined) out[key] = to(out[key])
		return out
	}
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
	// The effects a reply reports (#601): a diff as its text, a folder as its path.
	const effects = (item: { patch?: string; files?: string }) => ({
		...(item.patch !== undefined ? { patch: read(item.patch) } : {}),
		...(item.files !== undefined ? { files: item.files } : {}),
	})
	const replies = (stub.replies ?? []).map((entry) => ({
		...(entry.matches !== undefined ? { matches: entry.matches } : {}),
		...(entry.with !== undefined ? { with: entry.with } : {}),
		...(entry.nth !== undefined ? { nth: entry.nth } : {}),
		reply: text(entry) ?? '',
		...effects(entry),
	}))
	const reply = text(stub)
	return { replies, ...(reply !== undefined ? { reply } : {}), ...effects(stub) }
}

/**
 * The reply a stub gives a call (#588): the first entry the call's arguments fit (`callFits`) whose `nth`, when it has
 * one, is the count of this stub's calls so far that fit the entry, this one included; else the stub's own `reply`.
 * `earlier` holds the arguments of the stub's calls before this one. It calls `callFits`, so it is embedded beside it.
 */
export function pickStubReply(stub: StubReplies, args: string, earlier: string[]): string | undefined {
	return pickStubEntry(stub, args, earlier)?.reply
}

/**
 * The reply `pickStubReply` picks, with the file changes it reports (#601): `{ reply, patch?, files? }`, or undefined
 * when the stub has no reply for the call. The stub's own effects go with its own `reply`. `applied` holds the indexes
 * of the entries whose file changes an earlier call already made, which are not picked again (#701). Self-contained, as
 * `pickStubReply` is, since it is embedded beside it.
 */
export function pickStubEntry(
	stub: StubReplies,
	args: string,
	earlier: string[],
	applied: number[] = [],
): { reply: string; patch?: string; files?: string } | undefined {
	for (const [index, entry] of stub.replies.entries()) {
		if (applied.includes(index) || !callFits(entry, args)) continue
		if (entry.nth === undefined || earlier.filter((before) => callFits(entry, before)).length + 1 === entry.nth)
			return entry
	}
	if (stub.reply === undefined) return undefined
	return {
		reply: stub.reply,
		...(stub.patch !== undefined ? { patch: stub.patch } : {}),
		...(stub.files !== undefined ? { files: stub.files } : {}),
	}
}

/** Whether a stub has to run its script (#601): its reply depends on the call, or it reports file changes. */
export function stubNeedsScript(stub: StubReplies): boolean {
	return stub.replies.length > 0 || stub.patch !== undefined || stub.files !== undefined
}

/**
 * The script a stub with replies runs to pick its reply (#588), as an ES module that prints it. The call it answers is
 * the text on standard input, and the earlier ones are the calls the stub's own record in `.skill-test/`, under the folder
 * it runs in, holds (#701): the run may log several calls to `name` before it runs a script for the first. Only with
 * nothing on standard input does it take the call from the run's Skill call log, `log`, when the runner keeps one with
 * each call's arguments: the last call to `name` there, after the calls to it before. Each call it answers goes into its
 * record, and each entry whose file changes it made goes into a record of its own, so no later call picks it again.
 *
 * With `record`, the run's Skill call log, a call made with no Skill call, such as straight from Bash, goes there too,
 * so it counts however it was made (#727). Each Skill call of `name` there, not yet taken, is taken by one run of the
 * script, which records nothing more for it; a file made only when it is not there holds each one taken, so two scripts
 * run at once take two. The script's own entries are marked `by: 'stub'`, so no script takes one or reads its call. It
 * embeds `callFits` and `pickStubReply`, so it is self-contained beside them.
 */
export function stubReplyScript(name: string, stub: StubReplies, log: string | undefined, record = log): string {
	return [
		"import fs from 'node:fs'",
		"import { execFileSync } from 'node:child_process'",
		"import path from 'node:path'",
		'',
		`const stub = ${JSON.stringify(stub)}`,
		`const name = ${JSON.stringify(name)}`,
		`const log = ${JSON.stringify(log ?? null)}`,
		`const record = ${JSON.stringify(record ?? null)}`,
		callFits.toString(),
		pickStubEntry.toString(),
		pickStubReply.toString(),
		"const bare = (skill) => skill.slice(skill.lastIndexOf(':') + 1)",
		"const lines = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\\n').filter(Boolean) : [])",
		'const parse = (line) => { try { return JSON.parse(line) } catch { return undefined } }',
		"const own = '.skill-test/stub-calls-' + bare(name) + '.jsonl'",
		"const done = '.skill-test/stub-applied-' + bare(name) + '.jsonl'",
		"let input = ''",
		"try { input = fs.readFileSync(0, 'utf8').replace(/\\r?\\n$/, '') } catch {}",
		// The Skill calls of this skill in a call log, leaving out what a script recorded (#727).
		"const skillCalls = (file) => lines(file).map(parse).filter((call) => call && !call.by && bare(String(call.skill ?? '').trim()) === bare(name))",
		"const logged = log ? skillCalls(log).map((call) => String(call.args ?? '')) : []",
		// The call on standard input is this one, after the calls the stub answered (#701); the log's last only without it.
		'const fromLog = !input.trim() && logged.length > 0',
		'const args = fromLog ? logged[logged.length - 1] : input',
		"const earlier = fromLog ? logged.slice(0, -1) : lines(own).map(parse).filter((call) => typeof call === 'string')",
		'const applied = lines(done).map(parse).filter(Number.isInteger)',
		"fs.mkdirSync('.skill-test', { recursive: true })",
		"fs.appendFileSync(own, JSON.stringify(args) + '\\n')",
		// Recorded before the reply's file changes, so a call that fails there counts, as its Skill call would (#727).
		'if (record) {',
		'  const folder = path.dirname(record)',
		'  fs.mkdirSync(folder, { recursive: true })',
		'  const made = skillCalls(record).length',
		'  let taken = false',
		'  for (let i = 0; !taken && i < made; i++)',
		"    try { fs.writeFileSync(path.join(folder, 'stub-taken-' + bare(name) + '-' + i), '', { flag: 'wx' }); taken = true } catch {}",
		"  if (!taken) fs.appendFileSync(record, JSON.stringify({ skill: name, args, by: 'stub' }) + '\\n')",
		'}',
		'const picked = pickStubEntry(stub, args, earlier, applied)',
		// The picked reply's file changes are made before it is printed, so the caller reads a tree that matches (#601).
		'try {',
		'  if (picked?.patch !== undefined) {',
		"    fs.mkdirSync('.skill-test', { recursive: true })",
		"    fs.writeFileSync('.skill-test/stub-effect.diff', picked.patch)",
		"    execFileSync('git', ['apply', '--whitespace=nowarn', '.skill-test/stub-effect.diff'], { stdio: 'pipe' })",
		'  }',
		"  if (picked?.files !== undefined) fs.cpSync(picked.files, '.', { recursive: true })",
		// An entry whose file changes are made is not picked again for a later call (#701).
		'  const index = stub.replies.indexOf(picked)',
		"  if (index >= 0 && (picked.patch !== undefined || picked.files !== undefined)) fs.appendFileSync(done, JSON.stringify(index) + '\\n')",
		'} catch (error) {',
		"  process.stdout.write('The stub could not apply the file changes of its reply: ' + String(error?.stderr || error?.message || error).trim() + '\\n')",
		'  process.exit(1)',
		'}',
		"process.stdout.write(picked === undefined ? '' : picked.reply.replace(/\\n*$/, '\\n'))",
		'',
	].join('\n')
}
