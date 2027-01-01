// What each word of the language means, for a person who meets it in a file. This is the one place that says it: an
// editor shows it on hover, and completion shows the short form.
import { type AnnotationPlace, isPrefixedKey, type LanguageKey, languageKeys, parseKey } from './annotations.js'
import { declarationOf, type declarationWords } from './declaration-keys.js'
import { frontMatterKeys } from './front-matter.js'
import type { InstructionProblemCode } from './instruction-model.js'
import { type InstructionTreeNode, parseInstructionTree } from './parse-instruction-tree.js'
import { qualifiersKey } from './qualifiers.js'
import { normalizedText } from './source-text.js'
import type { StatementState } from './states.js'

/** What a word of the language means, and where its documentation is. */
export type InstructionHelp = { text: string; url: string }

/** `brief` is a few words, as a list shows them. */
type Help = InstructionHelp & { brief: string }

const site = 'https://cyber-uni.github.io/cyber-agentkit'
const page = (path: string) => `${site}/${path}`
const keysUrl = page('instruction-language/syntax/#keys')
const statesUrl = page('instruction-language/syntax/#states')
const overrides = (section: string) => page(`reference-system/changing-one-rule/#${section}`)

export const keyHelp: Record<LanguageKey, Help> = {
	depends: {
		brief: 'what this relies on',
		text: 'What this relies on: if a target changes, this text could be wrong or incomplete. The check reports a target that names nothing.',
		url: page('instruction-language/references/#dependencies'),
	},
	plugin: {
		brief: "a plugin's claim on the section",
		text: "A plugin's claim on this section, as `<plugin>:<its name for the section>`, so the plugin finds it after its heading is reworded. Only an `AGENTS.md` or a `CLAUDE.md` takes it.",
		url: page('instruction-language/files/#agentsmd-and-claudemd'),
	},
	seal: {
		brief: 'a fingerprint of the text it covers',
		text: 'A fingerprint of the text this covers, so the check fails when that text changes. On a settled state it says the owner confirmed the text: write it with `instruction seal`, on their answer only.',
		url: statesUrl,
	},
	from: {
		brief: 'who or what a state came from',
		text: 'Who or what the state came from, such as `owner 2026-12-23` or `package.json`. A derived or borrowed state needs it, and the check warns about a settled one without it.',
		url: statesUrl,
	},
	extends: {
		brief: 'the files this one is laid over',
		text: 'The files this one is laid over, lowest first. It replaces or removes single rules of theirs and keeps the rest.',
		url: overrides('choose-what-to-build-on'),
	},
	remove: {
		brief: 'rules of the file below to leave out',
		text: 'The rules of the file below that this section leaves out, such as `#R2` or `#{R2, R4}`.',
		url: overrides('add-or-remove-a-rule'),
	},
	over: {
		brief: 'a fingerprint of the rule below that this replaces',
		text: 'A fingerprint of the rule below that this one was written over, so you are told when that rule changes. Beside `remove`, one for each rule it names.',
		url: overrides('when-the-author-changes-that-rule'),
	},
}

const shortKeysUrl = page('instruction-language/references/#short-keys')

export const declarationHelp: Record<(typeof declarationWords)[number], Help> = {
	imports: {
		brief: 'a short key for a file or a reference',
		text: 'Gives a file, URL, reference, or asset a short key, which the rest of this file writes in its place. It is not a dependency until a `depends` uses it.',
		url: shortKeysUrl,
	},
	implements: {
		brief: 'a short key for what this file fulfils',
		text: 'Gives a target a short key, as `imports` does, and says that this file does what the target asks for. Only this form takes a version, such as `@1`.',
		url: shortKeysUrl,
	},
}

export const stateHelp: Record<StatementState, Help> = {
	approved: {
		brief: 'the owner wrote it or approved its wording',
		text: 'The owner wrote this text or approved its wording. It is settled: only the owner changes it.',
		url: statesUrl,
	},
	decided: {
		brief: 'the owner said it firmly',
		text: 'The owner said this firmly in their own words. It is settled: only the owner changes it.',
		url: statesUrl,
	},
	accepted: {
		brief: 'the owner said ok to a proposal',
		text: 'The owner said ok to a proposal. It is settled, and open to challenge.',
		url: statesUrl,
	},
	tentative: {
		brief: 'the owner hedged',
		text: 'The owner hedged, so this is not settled.',
		url: statesUrl,
	},
	derived: {
		brief: 'worked out from the project',
		text: 'Worked out from the project. It needs a `from` that names the source.',
		url: statesUrl,
	},
	borrowed: {
		brief: 'comes from outside the project',
		text: 'Comes from outside the project. It needs a `from` that names the source.',
		url: statesUrl,
	},
	assumed: {
		brief: 'nothing is behind it',
		text: 'Nothing is behind this yet. It still binds, as every rule does.',
		url: statesUrl,
	},
}

const versionHelp: InstructionHelp = {
	text: 'The version of the Agent Instruction Language (AIL) this file is written in. It opts the file in, so tools read and check its ids, keys, and states.',
	url: page('instruction-language/syntax/#versions'),
}

const qualifiersHelp: InstructionHelp = {
	text: "The slots of the values that tools write beside a rule's state, in order, such as `sdd.grade` for the `beta` of `(decided, beta)`.",
	url: page('instruction-language/syntax/#qualifiers'),
}

/** What the language knows of another tool's key: whose it is, and that no key of the language is meant by it. */
function toolKeyHelp(key: string): InstructionHelp | undefined {
	const [tool, name] = parseKey(key)?.names ?? []
	if (!isPrefixedKey(key) || tool === undefined || tool === 'ail') return undefined
	const owned = `A key of the tool \`${tool}\`, which says what it means. AIL keeps it and does not read it`
	if (name !== 'from') return { text: `${owned}, so it stands in for no key of AIL, such as \`from\`.`, url: keysUrl }
	return {
		text: `${owned}. Where a state came from goes in AIL's own \`from\`, which the check looks for. Ids written here are followed only by a command given \`--cites ${key}\`.`,
		url: page('instruction-language/editing/#ids-cited-in-from-and-other-keys'),
	}
}

/** What a key means where the reader takes it: in a comment, in the comment that opts the file in, or under `metadata`. */
function helpOf(key: string, where: 'comment' | 'opt-in' | 'metadata'): InstructionHelp | undefined {
	if (where === 'metadata') {
		if (key === 'ail') return versionHelp
		if (key === qualifiersKey) return qualifiersHelp
		if (!key.startsWith('ail.')) return toolKeyHelp(key)
	}
	const name = where === 'metadata' ? key.slice('ail.'.length) : key
	// In any other comment a dotted key is a tool's, whatever its name.
	const declared = where === 'comment' ? undefined : declarationOf(name)
	if (declared) return declarationHelp[declared.kind === 'import' ? 'imports' : 'implements']
	if (!Object.hasOwn(languageKeys, name)) return where === 'comment' ? toolKeyHelp(name) : undefined
	const places: readonly AnnotationPlace[] = languageKeys[name as LanguageKey]
	return where === 'metadata' && !places.includes('file') ? undefined : keyHelp[name as LanguageKey]
}

/** A word of the language in a text, by offsets into the text as `normalizeInstructionText` gives it, and what it means. */
export type InstructionWordHelp = InstructionHelp & { start: number; end: number }

/**
 * What the word at `offset` of an opted-in file means: a key, a state, or the version. `undefined` at any other place,
 * and in a file that does not opt in.
 */
export function explainInstructionWord(text: string, path: string, offset: number): InstructionWordHelp | undefined {
	const tree = parseInstructionTree(text, path)
	if (tree === undefined) return undefined
	const source = normalizedText(text)
	type Span = { start: number; end: number }
	const here = ({ start, end }: Span) => start <= offset && offset <= end
	const answer = ({ start, end }: Span, help: InstructionHelp | undefined) =>
		help && here({ start, end }) ? { start, end, text: help.text, url: help.url } : undefined

	if (tree.model.optIn === 'frontmatter') {
		for (const { key, keySpan, valueSpan } of frontMatterKeys(source)) {
			const found =
				answer(keySpan, helpOf(key, 'metadata')) ?? (key === 'ail' && valueSpan && answer(valueSpan, versionHelp))
			if (found) return found
		}
	}

	const inComment = ({ ail, children }: InstructionTreeNode): InstructionWordHelp | undefined => {
		const annotation = ail?.annotation
		if (annotation) {
			const where = annotation.version === undefined ? 'comment' : 'opt-in'
			for (const { key, keyRange } of annotation.keys) {
				const found = answer(keyRange, helpOf(key, where))
				if (found) return found
			}
			if (annotation.version) return answer(annotation.version.range, versionHelp)
		}
		for (const child of children) {
			const found = inComment(child)
			if (found) return found
		}
		return undefined
	}
	const word = inComment(tree.root)
	if (word) return word

	for (const { state, stateRange } of [...tree.model.sections, ...(tree.model.entries ?? [])]) {
		if (state === undefined || stateRange === undefined) continue
		// With its parentheses, unless a tool's qualifiers share them.
		const alone = source[stateRange.end] === ')' ? 1 : 0
		const found = answer({ start: stateRange.start - alone, end: stateRange.end + alone }, stateHelp[state])
		if (found) return found
	}
	return undefined
}

const problemUrls: Partial<Record<InstructionProblemCode, string>> = {
	'unrecorded-source': statesUrl,
	'unsealed-section': statesUrl,
}

/** The documentation of what a problem of the check is about, for those that have a section of their own. */
export const instructionProblemUrl = (code: string): string | undefined =>
	Object.hasOwn(problemUrls, code) ? problemUrls[code as InstructionProblemCode] : undefined

/** Each page and section the help links to, for a test that they exist. */
export const helpUrls = (): string[] => [
	...new Set([
		...[keyHelp, declarationHelp, stateHelp].flatMap((all) => Object.values(all).map(({ url }) => url)),
		versionHelp.url,
		qualifiersHelp.url,
		...['x.y', 'x.from'].flatMap((key) => toolKeyHelp(key)?.url ?? []),
		...Object.values(problemUrls),
	]),
]
