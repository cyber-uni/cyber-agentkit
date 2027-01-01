/** One source text, installed as an instruction file section or as a SessionStart hook. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import type { HarnessId } from '../harness/harness-id.js'
import { linkRefusal } from '../references/reference-write-location.js'
import { writeJsonFile } from '../repository-format/write-json-file.js'
import { buildHookCommand } from './hook-command.js'
import { HookFileError, hasHook, withHook } from './hook-file.js'
import { type HookHarness, hookHarnesses, type InstallScope, unsupportedHookMessage } from './hook-harnesses.js'
import { carriesInstruction, instructionText, sectionHeading } from './instruction-text.js'
import { loadedInstructionFiles } from './loaded-instructions.js'
import { RecordError, readRecord, recordPath, withSection, writeRecord } from './section-record.js'

export type InstallForm = 'section' | 'hook'

export type InstallRequest = {
	source: string
	heading?: string | undefined
	/** Absent: plan both ways and write nothing. */
	as?: InstallForm | undefined
	scope: InstallScope
	harness: HarnessId | 'unknown'
	/** The instruction file of the section. */
	file?: string | undefined
	name?: string | undefined
	/** The project folder. */
	root: string
	cwd: string
	home: string
	env: Readonly<Record<string, string | undefined>>
	/** The version the hook command pins. */
	version: string
}

export type InstallOption = {
	as: InstallForm
	default: boolean
	/** The files it writes; none when it is not open to this harness. */
	writes: string[]
	unavailable?: string
}

export type InstallReport = {
	name: string
	/** `planned` writes nothing: the user picks with `--as`. */
	status: 'planned' | 'installed' | 'already-present'
	written: string[]
	options?: InstallOption[]
	notes: string[]
}

export type InstallErrorCode =
	| 'source-unreadable'
	| 'heading-not-found'
	| 'bad-name'
	| 'unsupported-harness'
	| 'hook-file-invalid'
	| 'record-invalid'
	| 'link-refused'
	| 'conflict'

export class InstallError extends Error {
	constructor(
		readonly code: InstallErrorCode,
		message: string,
	) {
		super(message)
	}
}

export function checkName(name: string, hint = '.'): void {
	if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name))
		throw new InstallError('bad-name', `"${name}" is not a name of lowercase letters, digits, and \`-\`${hint}`)
}

const slug = (value: string) =>
	value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')

/** Where the hook's own copy of a text is kept: beside the project's, or the user's, agent files. */
export const snapshotPath = (base: string, name: string) => join(base, '.agents', 'instructions', `${name}.md`)

export function guard(path: string, request: Pick<InstallRequest, 'scope' | 'root'>): void {
	const refusal = linkRefusal(path, request.scope === 'user' ? 'user' : 'project', request.root)
	if (refusal !== undefined) throw new InstallError('link-refused', `${refusal} Nothing is changed.`)
}

function sourceText(request: InstallRequest): string {
	let source: string
	try {
		source = readFileSync(resolve(request.cwd, request.source), 'utf8')
	} catch (error) {
		throw new InstallError('source-unreadable', `${request.source}: ${(error as Error).message}`)
	}
	const text = instructionText(source, request.heading)
	if (text !== undefined) return text
	throw new InstallError(
		'heading-not-found',
		request.heading === undefined
			? `${request.source} holds no text.`
			: `${request.source} has no heading "${request.heading}".`,
	)
}

function sectionTarget(request: InstallRequest, harness: HookHarness | undefined): string | undefined {
	if (request.file !== undefined) return resolve(request.cwd, request.file)
	if (request.scope === 'project') return join(request.root, 'AGENTS.md')
	return harness?.globalFile(request)
}

const noGlobalFile = 'No global instruction file is known for this harness; name it with `--file`. Nothing is written.'

/** The files the harness loads that already carry the text. */
function carriers(request: InstallRequest, text: string): string[] {
	if (request.harness === 'unknown') return []
	return loadedInstructionFiles(request.harness, request)
		.filter(({ content }) => carriesInstruction(content, text))
		.map(({ path }) => path)
}

function installSection(request: InstallRequest, name: string, text: string): InstallReport {
	const harness = request.harness === 'unknown' ? undefined : hookHarnesses[request.harness]
	const target = sectionTarget(request, harness)
	if (target === undefined) throw new InstallError('unsupported-harness', noGlobalFile)
	const created = !existsSync(target)
	const before = created ? '' : readFileSync(target, 'utf8')
	const written: string[] = []
	const notes: string[] = []
	let status: InstallReport['status'] = 'installed'
	if (carriesInstruction(before, text)) {
		status = 'already-present'
		const heading = sectionHeading(text)
		notes.push(
			heading === undefined
				? `${target} already holds this text.`
				: `${target} already has this text, or a section headed "${heading}", and it is left as it is.`,
		)
	} else {
		const base = request.scope === 'user' ? request.home : request.root
		const record = recordPath(base, name)
		guard(target, request)
		guard(record, request)
		const sections = readRecord(record)
		mkdirSync(dirname(target), { recursive: true })
		const gap = before === '' ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n'
		writeFileSync(target, `${before}${gap}${text}`)
		writeRecord(record, withSection(sections, base, target, { text, gap, created, version: request.version }))
		written.push(target, record)
	}
	if (harness && !carriers(request, text).length)
		notes.push(
			`${request.harness} does not load ${target} here, so the text does not reach the agent until a file it does load imports it.`,
		)
	if (harness && hasHook(harness.hookFile(request.scope, { ...request, name }), harness, name))
		notes.push(
			`The hook \`${name}\` is installed too. It stays silent while a file the harness loads carries the text.`,
		)
	return { name, status, written, notes }
}

/** The paths of a hook install, and the command its entry runs. */
function hookPlan(request: InstallRequest, harness: HookHarness, name: string) {
	const base = request.scope === 'user' ? request.home : request.root
	const source = resolve(request.cwd, request.source)
	const inProject = relative(request.root, source)
	// A source the project holds is read live; any other, such as a plugin's cached file, moves with updates.
	const live = request.scope === 'project' && !inProject.startsWith('..') && !isAbsolute(inProject)
	const snapshot = live ? undefined : snapshotPath(base, name)
	const command = buildHookCommand({
		version: request.version,
		name,
		harness: request.harness,
		scope: request.scope,
		...(live ? { source: inProject.replaceAll('\\', '/'), heading: request.heading } : {}),
	})
	return { file: harness.hookFile(request.scope, { ...request, name }), snapshot, command }
}

function installHook(request: InstallRequest, name: string, text: string): InstallReport {
	const harness = request.harness === 'unknown' ? undefined : hookHarnesses[request.harness]
	if (!harness) throw new InstallError('unsupported-harness', unsupportedHookMessage(request.harness))
	const plan = hookPlan(request, harness, name)
	for (const path of [plan.file, plan.snapshot]) if (path !== undefined) guard(path, request)
	const next = withHook(plan.file, harness, name, plan.command)
	const written: string[] = []
	if (plan.snapshot !== undefined && (!existsSync(plan.snapshot) || readFileSync(plan.snapshot, 'utf8') !== text)) {
		mkdirSync(dirname(plan.snapshot), { recursive: true })
		writeFileSync(plan.snapshot, text)
		written.push(plan.snapshot)
	}
	if (next.changed) written.push(writeJsonFile(plan.file, next.value).path)
	const notes = [...harness.notes]
	const carried = carriers(request, text)
	if (carried.length)
		notes.push(`${carried.join(', ')} already carries this text, so the hook stays silent while it does.`)
	if (text.length > 10_000)
		notes.push('The text is over 10,000 characters, more than a harness passes to the model in full.')
	return { name, status: written.length ? 'installed' : 'already-present', written, notes }
}

function plan(request: InstallRequest, name: string, text: string): InstallReport {
	const harness = request.harness === 'unknown' ? undefined : hookHarnesses[request.harness]
	const target = sectionTarget(request, harness)
	const hook = harness && hookPlan(request, harness, name)
	const carried = carriers(request, text)
	return {
		name,
		status: 'planned',
		written: [],
		options: [
			{
				as: 'section',
				default: true,
				writes:
					target === undefined
						? []
						: [target, recordPath(request.scope === 'user' ? request.home : request.root, name)],
				...(target === undefined ? { unavailable: noGlobalFile } : {}),
			},
			{
				as: 'hook',
				default: false,
				writes: hook ? [hook.file, ...(hook.snapshot === undefined ? [] : [hook.snapshot])] : [],
				...(hook ? {} : { unavailable: unsupportedHookMessage(request.harness) }),
			},
		],
		notes: [
			'Nothing is written. Ask the user which way to install it, then pass `--as section` (the default, which works where hooks are banned) or `--as hook`.',
			...(carried.length ? [`${carried.join(', ')} already carries this text.`] : []),
		],
	}
}

export function installInstruction(request: InstallRequest): InstallReport {
	const text = sourceText(request)
	const name =
		request.name ??
		slug(
			sectionHeading(text) ??
				request.heading ??
				request.source
					.split(/[\\/]/)
					.pop()!
					.replace(/\.[^.]*$/, ''),
		)
	checkName(name, '; pass `--name`.')
	try {
		if (request.as === 'section') return installSection(request, name, text)
		if (request.as === 'hook') return installHook(request, name, text)
		return plan(request, name, text)
	} catch (error) {
		if (error instanceof HookFileError) throw new InstallError('hook-file-invalid', error.message)
		if (error instanceof RecordError) throw new InstallError('record-invalid', error.message)
		throw error
	}
}
