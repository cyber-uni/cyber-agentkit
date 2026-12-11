import { describe, expect, it } from 'vitest'
import { createReferenceCommand, createReferenceCommands } from './reference.command.js'

type Node = { name: string; examples?: { command: string; description: string }[] }

describe('reference command', () => {
	it('groups every subcommand under `reference`', () => {
		const command = createReferenceCommand() as unknown as { name: string; commands: { name: string }[] }

		expect(command.name).toBe('reference')
		expect(command.commands.map(({ name }) => name)).toEqual([
			'load',
			'list',
			'search',
			'docs',
			'where',
			'create',
			'customize',
			'delete',
			'migrate',
			'implementations',
			'advise',
			'uses',
			'audit',
			'check',
			'check-report',
			'excerpt',
			'defaults',
			'registry',
			'register',
		])
	})

	it('gives every subcommand examples that start with `cyber-agentkit reference` by default', () => {
		for (const command of Object.values(createReferenceCommands()) as unknown as Node[]) {
			// A group, such as `registry`, holds the commands that carry the examples, each under its group's name.
			const children = (command as unknown as { commands?: Node[] }).commands
			for (const each of children ?? [command]) {
				expect(each.examples?.length, each.name).toBeGreaterThan(0)
				const prefix = children ? `${command.name} ${each.name}` : each.name
				for (const { command: line } of each.examples ?? [])
					expect(line).toMatch(new RegExp(`^cyber-agentkit reference ${prefix}\\b`))
			}
		}
	})

	it('starts every example with the path the host mounts the commands at', () => {
		const path = 'buddy-agent-harness reference'
		const group = createReferenceCommand({ path }) as unknown as { commands: Node[] }
		for (const command of group.commands)
			for (const { command: line } of command.examples ?? [])
				expect(line).toMatch(new RegExp(`^${path} ${command.name}\\b`))
	})
})
