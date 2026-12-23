import { describe, expect, it } from 'vitest'
import { applyEnhancement } from '../section-enhance/apply-enhancement.js'
import { annotateInstructionId } from './annotate-instruction-id.js'
import { deleteInstructionId, deleteInstructionIdAcross } from './delete-instruction-id.js'
import { findInstructionSection } from './find-section.js'
import { proposeInstructionInit } from './init-instruction-file.js'
import { mergeInstructionSection, mergeInstructionSectionAcross } from './merge-instruction-section.js'
import { moveInstructionSection, moveInstructionSectionAcross } from './move-instruction-section.js'
import { renameInstructionId, renameInstructionIdAcross } from './rename-instruction-id.js'
import { splitInstructionSection, splitInstructionSectionAcross } from './split-instruction-section.js'
import { traceInstructionId, traceInstructionIdAcross } from './trace-instruction-id.js'

const home =
	'<!-- ail 1.0 -->\n\n# H\n\n## A\n\n<!-- ail id: a -->\n\n### More\n\nx\n\n## B\n\n<!-- ail id: b -->\n\nx\n'
const twice = '---\nmetadata:\n  ail: "1.0"\n  ail.imports.k: home.md\n  ail.imports.k: home.md\n'
const other = { path: 'o.md', text: `${twice}  ail.depends: "k#a"\n---\n\n# O\n` }
/** `home`, with front matter that writes a declaration twice. */
const broken = `${twice}---\n\n${home}`
const choice = { at: 'More', nextId: 'more', edges: {} }

describe('a file whose front matter writes a declaration twice, in the library (instruction-model/imports R5, R15)', () => {
	it('E27: is named by every function that reads its declarations, which does not say it did not opt in', () => {
		for (const answer of [
			findInstructionSection(broken, 'home.md', 'a'),
			traceInstructionId(broken, 'home.md', 'a'),
			renameInstructionId(broken, 'home.md', 'a', 'c'),
			deleteInstructionId(broken, 'home.md', 'a'),
			moveInstructionSection(broken, 'home.md', 'a', 'b'),
			splitInstructionSection(broken, 'home.md', 'a', choice),
			mergeInstructionSection(broken, 'home.md', 'a', 'b'),
			annotateInstructionId(broken, 'home.md', 'a', 'depends', ['#b']),
		])
			expect(answer).toEqual({
				status: 'repeated-declaration',
				path: 'home.md',
				line: 5,
				message: expect.stringContaining('`ail.imports.k` twice'),
			})
	})

	it('E28: refuses a change and a trace when another named file has none that reads, and names that file', () => {
		const ok = { path: 'ok.md', text: '<!-- ail 1.0; depends: home.md#a -->\n\n# K\n' }
		const others = [ok, other]
		for (const answer of [
			traceInstructionIdAcross(home, 'home.md', 'a', others),
			renameInstructionIdAcross(home, 'home.md', 'a', 'c', others),
			deleteInstructionIdAcross(home, 'home.md', 'a', others),
			moveInstructionSectionAcross(home, 'home.md', 'a', 'b', others),
			splitInstructionSectionAcross(
				home,
				'home.md',
				'a',
				choice,
				others.map((one) => ({ ...one, edges: {} })),
			),
			mergeInstructionSectionAcross(home, 'home.md', 'b', 'a', others),
		])
			expect(answer).toMatchObject({ status: 'repeated-declaration', path: 'o.md', line: 5 })
	})

	it('E27: is no file that did not opt in for a proposal to opt in or for an approved change to a section', () => {
		expect(proposeInstructionInit(broken, 'home.md')).toMatchObject({
			status: 'blocked',
			reason: expect.stringContaining('`ail.imports.k` twice'),
		})
		const change = { kind: 'replace', key: 'a', body: 'y' } as const
		expect(applyEnhancement({ text: broken, path: 'home.md', change })).toMatchObject({
			status: 'refused',
			code: 'repeated-declaration',
		})
	})
})
