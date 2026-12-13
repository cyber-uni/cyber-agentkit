import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { lookupSavedResult } from './skill-test.js'

/** Two saved results in one folder: an earlier file and a newer `latest.json`. */
function saved() {
	const folder = mkdtempSync(join(tmpdir(), 'saved-result-'))
	mkdirSync(folder, { recursive: true })
	const earlier = {
		at: '2026-12-01T10:00:00.000Z',
		cases: [{ case: 'two-prs' }, { case: 'only-earlier' }],
		trigger: [],
	}
	const latest = {
		at: '2026-12-04T10:00:00.000Z',
		cases: [{ case: 'other' }],
		trigger: [{ case: 'two-prs' }],
	}
	writeFileSync(join(folder, '2026-12-01T10-00-00.000Z.json'), JSON.stringify(earlier))
	writeFileSync(join(folder, 'latest.json'), JSON.stringify(latest))
	writeFileSync(join(folder, '2026-12-04T10-00-00.000Z.replies.json'), '[]')
	return { folder, earlier, latest }
}

describe('lookupSavedResult', () => {
	it('uses the newest saved result that ran the case', () => {
		const { folder } = saved()
		expect(lookupSavedResult(folder, { caseId: 'two-prs' })).toMatchObject({
			ok: true,
			saved: { result: { at: '2026-12-04T10:00:00.000Z' } },
		})
		expect(lookupSavedResult(folder, { caseId: 'only-earlier' })).toMatchObject({
			ok: true,
			saved: { result: { at: '2026-12-01T10:00:00.000Z' } },
		})
		const onlyEarlier = lookupSavedResult(folder, { caseId: 'absent' })
		expect(onlyEarlier).toEqual({ ok: false, code: 'case-not-in-result' })
	})

	it('reads the file --result names, including one that is not the newest', () => {
		const { folder } = saved()
		expect(lookupSavedResult(folder, { caseId: 'two-prs', file: '2026-12-01T10-00-00.000Z.json' })).toMatchObject({
			ok: true,
			saved: { result: { at: '2026-12-01T10:00:00.000Z' } },
		})
		expect(lookupSavedResult(folder, { file: 'missing.json' })).toEqual({ ok: false, code: 'result-missing' })
		writeFileSync(join(folder, 'notes.json'), 'not json')
		expect(lookupSavedResult(folder, { file: 'notes.json' })).toEqual({ ok: false, code: 'result-unreadable' })
	})
})
