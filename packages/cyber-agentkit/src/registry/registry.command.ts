import type { cli } from 'clibuilder'
import { command } from 'clibuilder'
import { registerCommand } from '../interface-registry/register.command.js'
import {
	type RegistryReadHooks,
	registryListCommand,
	registrySearchCommand,
	registryShowCommand,
} from './registry-read.command.js'
import { registryRemoveCommand, registryUpdateCommand } from './registry-write.command.js'

export type RegistryCommands = {
	search: cli.Command
	list: cli.Command
	show: cli.Command
	add: cli.Command
	update: cli.Command
	remove: cli.Command
}

/** The registry's six commands. `hooks` lets a test give its own fetch and cache; a host passes none. */
export function createRegistryCommands(path: string, hooks: RegistryReadHooks = {}): RegistryCommands {
	return {
		search: registrySearchCommand(path, hooks),
		list: registryListCommand(path, hooks),
		show: registryShowCommand(path, hooks),
		add: registerCommand(path, 'registry add'),
		update: registryUpdateCommand(path, hooks),
		remove: registryRemoveCommand(path, hooks),
	}
}

/** `reference registry`: read, add, update, and remove entries of the public registry, of every kind. */
export function registryCommand(path: string, hooks: RegistryReadHooks = {}): cli.Command {
	const { search, list, show, add, update, remove } = createRegistryCommands(path, hooks)
	return command({
		name: 'registry',
		description:
			'Look up, add, change, and remove entries of the public registry: reference interfaces and the systems with capability references. `search`, `list`, and `show` only read; `add`, `update`, and `remove` open a pull request or an issue only when confirmed.',
		commands: [search, list, show, add, update, remove],
	})
}
