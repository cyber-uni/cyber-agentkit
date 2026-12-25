import { describe, expect, it } from 'vitest'
import { type CliId, cliTarget, type Run } from './cli-target.js'

/** Answers as the harness does, by the command's words, and records what the user is shown. */
const fake = (answers: Record<string, unknown>, shown: string[][] = []): Run => ({
	async read(args) {
		const answer = answers[args.filter((one) => !one.startsWith('--')).join(' ')]
		if (answer === undefined) throw new Error(`unexpected: ${args.join(' ')}`)
		return JSON.stringify(typeof answer === 'function' ? answer() : answer)
	},
	async show(args) {
		shown.push(args)
	},
})

const listed = (id: string, scope?: string) => ({ pluginId: id, id, ...(scope && { scope }) })

describe('Claude Code', () => {
	const answers = (installed: unknown[]) => ({
		'plugin marketplace list': [
			{ name: 'cyber-uni', source: 'github', repo: 'cyber-uni/marketplace' },
			{ name: 'acme', source: 'git', url: 'git@git.example.com:acme/plugins.git' },
			{ name: 'other', source: 'github', repo: 'other/plugins' },
		],
		'plugin list': {
			installed,
			available: [listed('cyber-agentkit@acme'), listed('agentkit-seo@other')],
		},
	})

	it('finds each marketplace that lists the plugin, also one only an install shows', async () => {
		const { marketplaces } = await cliTarget(
			'claude',
			fake(answers([{ id: 'cyber-agentkit@cyber-uni', scope: 'user' }])),
		).inspect()
		expect(marketplaces.map((one) => [one.name, one.source, one.listsPlugin, one.installed])).toEqual([
			['cyber-uni', 'cyber-uni/marketplace', true, true],
			['acme', 'git@git.example.com:acme/plugins.git', true, false],
			['other', 'other/plugins', false, false],
		])
	})

	it("does not count another folder's install as the user's", async () => {
		const { marketplaces } = await cliTarget(
			'claude',
			fake(answers([{ id: 'cyber-agentkit@cyber-uni', scope: 'project' }])),
		).inspect()
		expect(marketplaces[0]).toMatchObject({ listsPlugin: true, installed: false })
	})
})

describe('Codex', () => {
	const marketplace = (name: string, source: string) => ({ name, root: '/r', marketplaceSource: { source } })

	it('adds a source, reads the name its catalog gives back, and installs from that name', async () => {
		const shown: string[][] = []
		const run = fake(
			{
				'plugin marketplace list': () => ({
					marketplaces: shown.length ? [marketplace('acme', 'https://github.com/acme/agent-plugins.git')] : [],
				}),
				'plugin list': () => ({ installed: [], available: shown.length ? [listed('cyber-agentkit@acme')] : [] }),
			},
			shown,
		)
		const target = cliTarget('codex', run)
		const added = await target.add('acme/agent-plugins')
		expect(added).toMatchObject({ name: 'acme', listsPlugin: true })
		await target.install(added)
		expect(shown).toEqual([
			['plugin', 'marketplace', 'add', 'acme/agent-plugins'],
			['plugin', 'add', 'cyber-agentkit@acme'],
		])
	})

	it('does not add a source that is already added', async () => {
		const shown: string[][] = []
		const target = cliTarget(
			'codex',
			fake(
				{
					'plugin marketplace list': {
						marketplaces: [marketplace('cyber-uni', 'https://github.com/cyber-uni/marketplace.git')],
					},
					'plugin list': { installed: [listed('cyber-agentkit@cyber-uni')], available: [] },
				},
				shown,
			),
		)
		expect(await target.add('cyber-uni/marketplace')).toMatchObject({ name: 'cyber-uni', installed: true })
		expect(shown).toEqual([])
	})
})

describe('Copilot CLI', () => {
	it('browses each marketplace, and names the one it cannot read', async () => {
		const { marketplaces, unreadable } = await cliTarget(
			'copilot',
			fake({
				'plugin marketplace list': [
					{ name: 'cyber-uni', source: 'GitHub: cyber-uni/marketplace' },
					{ name: 'acme', source: 'URL: git@git.example.com:acme/plugins.git' },
					{ name: 'gone', source: 'GitHub: gone/plugins' },
				],
				'plugin list': [{ name: 'cyber-agentkit', marketplace: 'cyber-uni' }],
				'plugin marketplace browse cyber-uni': [{ name: 'cyber-agentkit' }],
				'plugin marketplace browse acme': [{ name: 'other' }],
			}),
		).inspect()
		expect(marketplaces.map((one) => [one.source, one.listsPlugin, one.installed])).toEqual([
			['cyber-uni/marketplace', true, true],
			['git@git.example.com:acme/plugins.git', false, false],
			['gone/plugins', false, false],
		])
		expect(unreadable).toEqual(['gone'])
	})
})

describe.each([
	['claude', 'install'],
	['codex', 'add'],
	['copilot', 'install'],
] satisfies [CliId, string][])('%s', (id, verb) => {
	it(`installs with \`plugin ${verb}\``, async () => {
		const shown: string[][] = []
		await cliTarget(id, fake({}, shown)).install({ name: 'acme', source: '', listsPlugin: true, installed: false })
		expect(shown).toEqual([['plugin', verb, 'cyber-agentkit@acme']])
	})
})
