import { readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { folderSource, readDeclaredSections } from '../section-history/declared-sections.js'
import { JudgeInputError } from '../section-judge/judge-sections.js'
import { applyEnhancement, type EnhanceRefusalCode } from './apply-enhancement.js'
import { type EnhanceFile, type EnhancePlan, planEnhance } from './plan-enhance.js'

export type EnhanceWritten = { key: string; file: EnhanceFile; path: string }
export type EnhanceRefused = {
	key: string
	code: EnhanceRefusalCode | 'unknown-section' | 'nothing-to-write' | 'not-offered' | 'needs-choice'
	message: string
}

export type EnhanceResult = {
	plan: EnhancePlan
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
}): EnhanceResult {
	const read = (file: string) => {
		const path = resolve(file)
		try {
			return { path, text: readFileSync(path, 'utf8') }
		} catch (error) {
			throw new JudgeInputError('file-unreadable', `${file}: ${(error as Error).message}`)
		}
	}
	const repository = read(input.file)
	const global = input.global === undefined ? undefined : read(input.global)
	const plugins = input.roots.map((root) => {
		const declared = readDeclaredSections(folderSource(resolve(root)))
		if ('code' in declared) throw new JudgeInputError(declared.code, `${root}: ${declared.problem}`)
		return declared
	})
	const plan = planEnhance({ repository, global, plugins })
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
	return { plan, written, refused }
}
