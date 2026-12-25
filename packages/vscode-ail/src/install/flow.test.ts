import { describe, expect, it } from 'vitest'
import { anotherLabel, type Choice, installInto, type Ui, validateSource } from './flow.js'
import type { Marketplace, Target } from './target.js'

const marketplace = (name: string, source: string, over: Partial<Marketplace> = {}): Marketplace => ({
	name,
	source,
	listsPlugin: true,
	installed: false,
	...over,
})

/** Picks the choices with these labels in turn, types `typed` in turn, and records all it is shown. */
function user(picks: string[], typed: string[] = []) {
	const offered: Choice[][] = []
	const messages: string[] = []
	const ui: Ui = {
		progress: (_, task) => task(),
		async pick(_, choices) {
			offered.push(choices)
			const label = picks.shift()
			return choices.find((one) => one.label === label)
		},
		input: async () => typed.shift(),
		info: (message) => void messages.push(message),
	}
	return { ui, offered, messages }
}

function harness(added: Marketplace[], catalogs: Record<string, Marketplace> = {}) {
	const done: string[] = []
	const target: Target = {
		label: 'Codex',
		inspect: async () => ({ marketplaces: added, unreadable: [] }),
		async add(source) {
			done.push(`add ${source}`)
			const found = catalogs[source]
			if (!found) throw new Error('Repository not found.')
			return found
		},
		async install({ name }) {
			done.push(`install ${name}`)
		},
	}
	return { target, done }
}

const labels = (choices: Choice[] | undefined) => choices?.map((one) => one.label)

describe('installing into a harness', () => {
	it('offers each added marketplace that lists the plugin first, with its source', async () => {
		const { target, done } = harness([
			marketplace('corp', 'corp/plugins'),
			marketplace('other', 'other/plugins', { listsPlugin: false }),
			marketplace('fork', 'fork/plugins'),
		])
		const { ui, offered } = user(['corp'])
		await installInto(target, ui)
		expect(labels(offered[0])).toEqual(['corp', 'fork', 'cyber-uni/marketplace', anotherLabel])
		expect(offered[0]?.[0]?.description).toBe('corp/plugins')
		expect(done).toEqual(['install corp'])
	})

	it('adds nothing and installs nothing when the user chooses nothing', async () => {
		const { target, done } = harness([marketplace('corp', 'corp/plugins')])
		await installInto(target, user([]).ui)
		await installInto(target, user([anotherLabel]).ui)
		expect(done).toEqual([])
	})

	it('does not offer ours as new when it is already added', async () => {
		const { target, done } = harness([marketplace('cyber-uni', 'https://github.com/cyber-uni/marketplace.git')])
		const { ui, offered } = user(['cyber-uni'])
		await installInto(target, ui)
		expect(labels(offered[0])).toEqual(['cyber-uni', anotherLabel])
		expect(done).toEqual(['install cyber-uni'])
	})

	it('adds ours and installs from the name its catalog gives', async () => {
		const { target, done } = harness([], { 'cyber-uni/marketplace': marketplace('cyber-uni', 'x') })
		await installInto(target, user(['cyber-uni/marketplace']).ui)
		expect(done).toEqual(['add cyber-uni/marketplace', 'install cyber-uni'])
	})

	it('says a typed marketplace does not list the plugin, and lets the user choose another', async () => {
		const { target, done } = harness([], {
			'no/plugin': marketplace('empty', 'no/plugin', { listsPlugin: false }),
			'acme/agent-plugins': marketplace('acme', 'acme/agent-plugins'),
		})
		const { ui, messages } = user([anotherLabel, anotherLabel], ['no/plugin', ' acme/agent-plugins '])
		await installInto(target, ui)
		expect(messages).toEqual([expect.stringContaining('does not list cyber-agentkit')])
		expect(done).toEqual(['add no/plugin', 'add acme/agent-plugins', 'install acme'])
	})

	it('says why a source could not be added, and asks again', async () => {
		const { target, done } = harness([])
		const { ui, messages, offered } = user([anotherLabel], ['gone/repo'])
		await installInto(target, ui)
		expect(messages).toEqual([expect.stringContaining('Repository not found.')])
		expect(offered).toHaveLength(2)
		expect(done).toEqual(['add gone/repo'])
	})

	it('says the plugin is already installed, and installs nothing', async () => {
		const { target, done } = harness([marketplace('corp', 'corp/plugins', { installed: true })])
		const { ui, offered, messages } = user(['corp'])
		await installInto(target, ui)
		expect(offered[0]?.[0]?.detail).toContain('already installed')
		expect(messages).toEqual([expect.stringContaining('already installed')])
		expect(done).toEqual([])
	})

	it('passes no unchecked source to a harness', async () => {
		const { target, done } = harness([])
		await installInto(target, user([anotherLabel], ['a/b; id']).ui)
		expect(done).toEqual([])
		expect(validateSource('a/b; id')).toContain('org/repo')
		expect(validateSource('a/b')).toBeUndefined()
	})
})
