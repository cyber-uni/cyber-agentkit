import { readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { folderSource, readDeclaredSections } from '../section-history/declared-sections.js'
import { JudgeInputError, refuseRepeatedDeclaration } from '../section-judge/judge-sections.js'
import { type AdoptRefusalCode, adoptSections } from './adopt-sections.js'
import { applyEnhancement, type EnhanceRefusalCode } from './apply-enhancement.js'
import { type EnhanceFile, type EnhancePlan, planEnhance } from './plan-enhance.js'

export type EnhanceWritten = { key: string; file: EnhanceFile; path: string }
export type EnhanceRefused = {
	key: string
	code:
		| EnhanceRefusalCode
		| AdoptRefusalCode
		| 'unknown-section'
		| 'nothing-to-write'
		| 'not-offered'
		| 'needs-choice'
		| 'nothing-to-adopt'
		| 'needs-adopt'
	message: string
}

/** One file the owner approved opting in or tagging: whether the marker was added, and the keys given an id (R64, R68). */
export type EnhanceAdopted = { file: EnhanceFile; path: string; optedIn: boolean; tagged: string[] }

export type EnhanceResult = {
	/**
	 * The plan. When the owner approved an opt-in or a tagging, it is the plan made over the files as they are after it,
	 * so each approval after it is taken against the opted-in file.
	 */
	plan: EnhancePlan
	/** The opt-in and tagging written for each file the owner approved (R64, R68); empty when none was. */
	adopted: EnhanceAdopted[]
	/** What was written, for each key the owner approved; empty when nothing was approved. */
	written: EnhanceWritten[]
	refused: EnhanceRefused[]
}

/**
 * Plans the enhancement of an `AGENTS.md` (and a global agent instructions file) from each plugin root's declared
 * sections, then writes only what the owner approved (instruction-enhance#R19). `approve` names the sections whose
 * planned `offer` or `add` is written; `resolve` gives, for a section the owner had to choose about (`ask`) or chose
 * to word differently, the body to write. `to` names, for a section that belongs in a global file that does not opt
 * in (`tell-where`), the file the owner picks instead, the repository's `AGENTS.md`; naming it is the owner's
 * approval of that write (R56). Nothing else is written. Throws `JudgeInputError` when a file or a plugin
 * cannot be read.
 */
export function enhanceInstructionFiles(input: {
	file: string
	global?: string | undefined
	roots: readonly string[]
	approve?: readonly string[]
	resolve?: Readonly<Record<string, string>>
	to?: Readonly<Record<string, EnhanceFile>>
	/** The files whose opt-in, or whose tagging of recognised sections, the owner approved (R64, R68, R72). */
	adopt?: readonly EnhanceFile[]
	/** The sections that match a plugin section by heading only, which the owner confirmed are the plugin's (R67). */
	confirm?: readonly { file: EnhanceFile; key: string }[]
}): EnhanceResult {
	const read = (file: string) => {
		const path = resolve(file)
		let text: string
		try {
			text = readFileSync(path, 'utf8')
		} catch (error) {
			throw new JudgeInputError('file-unreadable', `${file}: ${(error as Error).message}`)
		}
		refuseRepeatedDeclaration(file, text)
		return { path, text }
	}
	const repository = read(input.file)
	const global = input.global === undefined ? undefined : read(input.global)
	const plugins = input.roots.map((root) => {
		const declared = readDeclaredSections(folderSource(resolve(root)))
		if ('code' in declared) throw new JudgeInputError(declared.code, `${root}: ${declared.problem}`)
		return declared
	})
	let plan = planEnhance({ repository, global, plugins })
	const adopted: EnhanceAdopted[] = []
	const written: EnhanceWritten[] = []
	const refused: EnhanceRefused[] = []
	const texts = { repository: repository.text, global: global?.text ?? '' }
	const paths = { repository: repository.path, global: global?.path ?? '' }
	// the repository file and the global file may be one file (a symlink); a write to either lands in one text
	const real = (path: string) => {
		try {
			return realpathSync(path)
		} catch {
			return path
		}
	}
	const sameFile = global !== undefined && real(global.path) === real(repository.path)
	const dirty = new Set<EnhanceFile>()
	const adoptions = [...new Set(input.adopt ?? [])]
	for (const { file } of input.confirm ?? [])
		if (!adoptions.includes(file))
			refused.push({
				key: `adopt:${file}`,
				code: 'needs-adopt',
				message: `a confirmation for the ${file} file needs the owner's approval of its opt-in or tagging`,
			})
	for (const file of adoptions) {
		const offer = plan.adopt.find((one) => one.file === file)
		const slot = sameFile ? 'repository' : file
		if (!offer || (file === 'global' && global === undefined)) {
			refused.push({
				key: `adopt:${file}`,
				code: 'nothing-to-adopt',
				message: `the ${file} file offers no opt-in or tagging`,
			})
			continue
		}
		const confirm = (input.confirm ?? []).filter((one) => one.file === file).map((one) => one.key)
		const done = adoptSections({ text: texts[slot], path: paths[slot], plugins, confirm })
		if (done.status === 'refused') {
			refused.push({ key: `adopt:${file}`, code: done.code, message: done.message })
			continue
		}
		if (done.text !== texts[slot]) dirty.add(slot)
		texts[slot] = done.text
		adopted.push({ file, path: paths[slot], optedIn: done.optedIn, tagged: done.tagged })
	}
	// plan again over the files as the approval left them, so what follows is judged in the opted-in file
	if (adopted.length > 0)
		plan = planEnhance({
			repository: { text: texts.repository, path: paths.repository },
			global:
				global === undefined ? undefined : { text: texts[sameFile ? 'repository' : 'global'], path: paths.global },
			plugins,
		})
	const keys = [
		...new Set([...(input.approve ?? []), ...Object.keys(input.resolve ?? {}), ...Object.keys(input.to ?? {})]),
	]
	for (const key of keys) {
		const item = plan.items.find((one) => one.key === key)
		if (!item) {
			refused.push({ key, code: 'unknown-section', message: `${key} is no plugin section of the files` })
			continue
		}
		const chosen = input.resolve?.[key]
		const picked = input.to?.[key]
		if (picked !== undefined && !(item.action === 'tell-where' && item.alternative === picked)) {
			refused.push({
				key,
				code: 'not-offered',
				message: `${key} offers no write to the ${picked} file${item.alternative ? `; the alternative is the ${item.alternative} file` : ''}`,
			})
			continue
		}
		const file = picked ?? item.file
		// a present section the plan leaves as it is (`nothing`, `already-global`) takes the owner's chosen text, for the
		// newer wording the skill's agent offered on its `staleWhen` test (R57), whatever the verdict; an approval alone writes nothing
		// the owner's own section (`leave`) never takes one: "Stale when" applies to sections the plugin wrote (R17)
		const writable =
			['offer', 'add', 'ask'].includes(item.action) ||
			(chosen !== undefined && ['nothing', 'already-global'].includes(item.action))
		if (file === undefined || !(picked !== undefined || writable)) {
			refused.push({
				key,
				code: 'nothing-to-write',
				message: `${key} has nothing to write: ${item.action}${item.reason ? `, ${item.reason}` : ''}`,
			})
			continue
		}
		if (item.action === 'ask' && chosen === undefined) {
			refused.push({
				key,
				code: 'needs-choice',
				message: `${key} needs the owner's choice of what to keep; give it as the resolved text`,
			})
			continue
		}
		const change =
			(item.action === 'add' || picked !== undefined) && chosen === undefined
				? ({ kind: 'add', key, section: item.text ?? '' } as const)
				: item.action === 'add' || picked !== undefined
					? ({ kind: 'add', key, section: chosen as string } as const)
					: ({ kind: 'replace', key, body: chosen ?? item.merged ?? '' } as const)
		const slot = sameFile ? 'repository' : file
		const applied = applyEnhancement({ text: texts[slot], path: paths[slot], change })
		if (applied.status === 'refused') {
			refused.push({ key, code: applied.code, message: applied.message })
			continue
		}
		texts[slot] = applied.text
		dirty.add(slot)
		written.push({ key, file, path: paths[slot] })
	}
	for (const file of dirty) writeFileSync(paths[file], texts[file])
	return { plan, adopted, written, refused }
}
