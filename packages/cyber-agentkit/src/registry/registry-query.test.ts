import { describe, expect, it } from 'vitest'
import { filterRows, resolveRow, searchRows } from './registry-query.js'
import { capabilityRow, interfaceRow } from './registry-row.js'

const rows = [
	interfaceRow({
		id: 'project-tracker',
		description: 'Where a project files and tracks its issues.',
		tags: ['tracker'],
		status: 'draft',
		plugins: [{ name: 'repobuddy' }],
	}),
	capabilityRow({
		system: 'github',
		description: 'GitHub, a code host with issues.',
		tags: ['host'],
		plugins: [{ name: 'repobuddy' }],
		blueprints: [{ name: 'project-tracker.blueprints.github.issues' }],
	}),
	capabilityRow({ system: 'jira', description: 'Jira, an issue tracker.', status: 'stable' }),
]

describe('filterRows', () => {
	it('keeps every row for an empty filter', () => {
		expect(filterRows(rows, {})).toHaveLength(3)
	})
	it('filters by kind, tag, status, and plugin', () => {
		expect(filterRows(rows, { kind: 'capability' }).map((row) => row.name)).toEqual(['github', 'jira'])
		expect(filterRows(rows, { tag: 'Tracker' }).map((row) => row.name)).toEqual(['project-tracker'])
		expect(filterRows(rows, { status: 'STABLE' }).map((row) => row.name)).toEqual(['jira'])
		expect(filterRows(rows, { plugin: 'repobuddy' }).map((row) => row.name)).toEqual(['project-tracker', 'github'])
	})
})

describe('searchRows', () => {
	it('ranks a name equal to the query first, across kinds', () => {
		expect(searchRows(rows, 'github').map(({ row }) => row.name)[0]).toBe('github')
		expect(searchRows(rows, 'github.capabilities')[0]?.row.name).toBe('github')
	})
	it('matches on description, tag, plugin, and blueprint, and says where', () => {
		const found = searchRows(rows, 'issue tracker')
		expect(found.map(({ row }) => row.name)).toContain('jira')
		expect(found.find(({ row }) => row.name === 'jira')?.match).toContain('description')
		expect(searchRows(rows, 'repobuddy')[0]?.match).toContain('plugin')
	})
	it('matches nothing for an unrelated query', () => {
		expect(searchRows(rows, 'zzzz')).toEqual([])
	})
})

describe('resolveRow', () => {
	it('resolves a system by its capability reference or by its bare name', () => {
		expect(resolveRow(rows, 'github.capabilities').found?.kind).toBe('capability')
		expect(resolveRow(rows, 'GitHub').found?.reference).toBe('github.capabilities')
	})
	it('resolves an interface id, reading `-`, `_`, and `.` alike', () => {
		expect(resolveRow(rows, 'project_tracker').found?.kind).toBe('interface')
	})
	it('names both candidates when a bare name is an interface and a system, until a kind says which', () => {
		const both = [...rows, interfaceRow({ id: 'jira' })]
		expect(resolveRow(both, 'jira')).toMatchObject({ ambiguous: expect.any(Array) })
		expect(resolveRow(both, 'jira', 'interface').found?.kind).toBe('interface')
		expect(resolveRow(both, 'jira.capabilities').found?.kind).toBe('capability')
	})
	it('gives near rows, never a guess, for a name that is not registered', () => {
		const resolved = resolveRow(rows, 'gitlab.capabilities')
		expect(resolved.found).toBeUndefined()
		expect(resolved).toMatchObject({ near: [] })
		expect(resolveRow(rows, 'project-trackers')).toMatchObject({
			near: [expect.objectContaining({ name: 'project-tracker' }), expect.anything()],
		})
	})
})
