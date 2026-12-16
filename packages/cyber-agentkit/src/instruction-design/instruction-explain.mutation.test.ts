import { readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { InstructionModel } from '../instruction-language/instruction-model.js'
import { parseInstructionFile } from '../instruction-language/parse-instruction-file.js'
import { referenceLayers } from '../references/reference-layers.js'
import { bodyStartOf, frontKeySpans, modelText } from '../skill-design/dependency-closure.js'
import { type InputOptions, inputHashes } from '../skill-design/input-hashes.js'
import { makeSkill } from '../skill-design/skill-design.fixtures.js'
import { criteriaItems, readSkill, type SkillFiles } from '../skill-design/skill-files.js'
import type { InputHashes } from '../skill-design/test-result.js'
import {
	definitionSkillFiles,
	explainSkillFiles,
	nestedSkills,
	referenceSkillFiles,
	titledSkillFiles,
} from './instruction-explain.fixtures.js'
import {
	type ExplainedSection,
	explainInstruction,
	type SectionsExplanation,
	type SkillContext,
	skillContexts,
} from './instruction-explain.js'

/**
 * R28 by mutation: in each fixture skill, edit one place of an opted-in file at a time, rehash every skill that holds
 * the file as `skill test` hashes it, and check that every case whose hash changed is among what `instruction explain`
 * says a change to the entry that holds the place would make stale; where it lists more, it says it may.
 */

const layers = () =>
	referenceLayers({ cwd: process.cwd(), home: homedir(), platform: process.platform, env: process.env })

/** Every case of a skill whose scope hash or own hash differs between two hashings, by case ID. */
function staleCases(before: InputHashes, after: InputHashes | undefined): string[] {
	return Object.keys(before.cases)
		.filter((id) => {
			const scope = before.scopeOf?.[id] as string
			return before.cases[id] !== after?.cases[id] || before.scopes[scope] !== after?.scopes[scope]
		})
		.sort()
}

const hashOf = (folder: string, inputs: InputOptions) => {
	const skill = readSkill(folder) as SkillFiles
	const criteria = (criteriaItems(skill)?.ids ?? []).filter((id): id is string => id !== undefined)
	return inputHashes(skill, criteria, inputs) as InputHashes
}

/** The entry of a model whose own text holds the offset: a section with an id by its name, else the file root. */
function entryAt(model: InstructionModel, at: number): string {
	const owner = model.owned.sections.find((item) => item.ranges.some((range) => at >= range.start && at < range.end))
	return owner ? `${model.path}#${model.sections[owner.section]?.idPath}` : model.path
}

type Edit = { what: string; text: string; at: number }

/** The places to edit in a file: each entry's own text, the front matter's keys, a router row, and a criterion id. */
function editsOf(text: string, model: InstructionModel): Edit[] {
	const words = '\nMutated words zebra quux.\n\n'
	const insert = (at: number, what: string): Edit => ({
		what,
		text: `${text.slice(0, at)}${words}${text.slice(at)}`,
		at,
	})
	const edits: Edit[] = []
	const bodyStart = bodyStartOf(text)
	if (bodyStart) edits.push(insert(bodyStart, 'the text before the first heading'))
	for (const range of model.owned.root) edits.push(insert(range.end, 'the end of a root range'))
	for (const owned of model.owned.sections)
		for (const range of owned.ranges)
			edits.push(insert(range.end, `the own text of ${model.sections[owned.section]?.idPath}`))
	const keys = frontKeySpans(text) ?? {}
	for (const key of ['description', 'argument-hint']) {
		const span = keys[key]
		if (span) {
			// Inside a quoted value, so the front matter still reads.
			const line = text.indexOf('\n', span.start)
			const end = /["']$/.test(text.slice(span.start, line)) ? line - 1 : line
			edits.push({ what: `the ${key}`, text: `${text.slice(0, end)} Mutated zebra.${text.slice(end)}`, at: span.start })
		}
	}
	const merge = keys['merge']
	if (merge) {
		// How a named reference's layers merge: a key of the front matter that changes what the reference resolves to.
		const line = text.indexOf('\n', merge.start)
		edits.push({
			what: 'the merge key',
			text: `${text.slice(0, merge.start)}merge: remove${text.slice(line)}`,
			at: merge.start,
		})
	}
	if (bodyStart) {
		const close = text.lastIndexOf('---', bodyStart)
		edits.push({
			what: 'another front matter key',
			text: `${text.slice(0, close)}license: zebra\n${text.slice(close)}`,
			at: 0,
		})
	}
	const row = /^\|.*\]\(references\/[^)]+\.md\).*\|$/m.exec(text)
	if (row) {
		const end = row.index + row[0].length - 1
		edits.push({ what: 'a router row', text: `${text.slice(0, end)} zebra ${text.slice(end)}`, at: row.index })
	}
	const criterion = /\*\*C(\d+)\.\*\*/.exec(text)
	if (criterion)
		edits.push({
			what: 'a criterion id',
			text: `${text.slice(0, criterion.index)}**C9${criterion[1]}.**${text.slice(criterion.index + criterion[0].length)}`,
			at: criterion.index,
		})
	return edits
}

type Outcome = { skill: string; edits: number; failed: string[]; missed: string[]; unsaid: string[]; more: string[] }

/** Runs every edit of every opted-in Markdown file of `skill` and checks explain's lists against the rehashing. */
async function mutate(skill: SkillFiles): Promise<Outcome> {
	const outcome: Outcome = { skill: skill.folderName, edits: 0, failed: [], missed: [], unsaid: [], more: [] }
	for (const rel of skill.files.filter((path) => /\.md$/.test(path))) {
		const path = join(skill.folder, rel)
		const original = readFileSync(path, 'utf8')
		// Only a file that opts in has a model to explain; every one of them is explained and edited.
		if (!parseInstructionFile(modelText(original), rel)) continue
		const contexts: SkillContext[] = await skillContexts(path, layers, async () => [])
		const [own, ...enclosing] = contexts
		// A file of a skill nested inside this one is mutated as that skill's.
		if (own && own.skill.folder !== skill.folder) continue
		if (!own) {
			outcome.failed.push(`${skill.folderName}/${rel}: in no skill`)
			continue
		}
		const explained = explainInstruction({
			file: rel,
			path,
			text: original,
			skill: own.skill,
			inputs: own.inputs,
			sourcesOf: own.sourcesOf,
			enclosing,
		})
		if ('problem' in explained || !('sections' in explained)) {
			outcome.failed.push(`${skill.folderName}/${rel}: ${'problem' in explained ? explained.problem : 'not sections'}`)
			continue
		}
		const sections = (explained as SectionsExplanation).sections
		const before = contexts.map((context) => hashOf(context.skill.folder, context.inputs))
		const text = modelText(original)
		const model = explained.model
		for (const edit of editsOf(text, model)) {
			writeFileSync(path, edit.text)
			let after: InputHashes[]
			try {
				after = contexts.map((context) => hashOf(context.skill.folder, context.inputs))
			} finally {
				writeFileSync(path, original)
			}
			const went = contexts.flatMap((context, index) =>
				staleCases(before[index] as InputHashes, after[index]).map((id) =>
					index ? `${context.skill.folderName}:${id}` : id,
				),
			)
			// The entry that holds the edit, as the edited file reads.
			const edited = parseInstructionFile(edit.text, model.path)
			if (!edited) {
				outcome.missed.push(`${skill.folderName}/${rel}: ${edit.what}: the edit made the file not opt in`)
				continue
			}
			const name = entryAt(edited, edit.at + 1)
			const entry = sections.find((item) => item.name === name) as ExplainedSection
			if (!entry) {
				outcome.missed.push(`${skill.folderName}/${rel}: ${edit.what}: no entry ${name}`)
				continue
			}
			const listed = [
				...(entry.stale.cases ?? []),
				...(entry.stale.enclosing ?? []).flatMap((other) => other.cases.map((id) => `${other.skill}:${id}`)),
			]
			outcome.edits++
			const missed = went.filter((id) => !listed.includes(id))
			if (missed.length)
				outcome.missed.push(`${skill.folderName}/${rel}: ${edit.what} (entry ${name}) staled ${missed.join(', ')}`)
			const more = listed.filter((id) => !went.includes(id))
			if (more.length && !entry.stale.mayListMore?.length)
				outcome.unsaid.push(`${skill.folderName}/${rel}: ${edit.what} (entry ${name}) lists ${more.join(', ')} more`)
			if (more.length)
				outcome.more.push(`${skill.folderName}/${rel}: ${edit.what}: ${entry.stale.mayListMore?.join(', ')}`)
		}
	}
	return outcome
}

/** The edits made in each fixture skill, in order: a skipped file or edit changes a count. */
const EDITS: [string, number][] = [
	['explain-demo', 21],
	['titled-demo', 24],
	['reference-demo', 19],
	['reference-demo', 14],
	['definition-demo', 24],
	['outer', 5],
	['inner', 7],
]

describe('instruction explain against the hashing, one edit at a time (R28)', () => {
	it('E26: lists every case an edit stales, in every fixture shape, and says so where it lists more', async () => {
		const nested = nestedSkills()
		const skills = [
			makeSkill(explainSkillFiles, 'explain-demo'),
			makeSkill(titledSkillFiles, 'titled-demo'),
			makeSkill(referenceSkillFiles(true), 'reference-demo'),
			makeSkill(referenceSkillFiles(false), 'reference-demo'),
			makeSkill(definitionSkillFiles, 'definition-demo'),
			nested.outer,
			nested.inner,
		]
		const outcomes = []
		for (const skill of skills) outcomes.push(await mutate(skill))
		expect(outcomes.flatMap((item) => item.failed)).toEqual([])
		expect(outcomes.flatMap((item) => item.missed)).toEqual([])
		expect(outcomes.flatMap((item) => item.unsaid)).toEqual([])
		// Every edit of every opted-in file was made and checked: none was skipped.
		expect(outcomes.map((item) => [item.skill, item.edits])).toEqual(EDITS)
		if (process.env['EXPLAIN_MUTATION_REPORT'])
			console.info(
				outcomes.reduce((sum, item) => sum + item.edits, 0),
				outcomes.flatMap((item) => item.more).join('\n'),
			)
	}, 60_000)
})
