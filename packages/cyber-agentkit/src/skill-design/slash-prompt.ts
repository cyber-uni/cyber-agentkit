/**
 * A trigger case whose prompt is a typed slash command. A harness expands `/<skill>` or `/<plugin>:<skill>` into the
 * prompt itself, with no Skill tool call (#437), so such a case is graded by the harness's record of the expansion.
 */

/** The command a prompt types, `hone` or `probe:hone`, or `undefined` for a prompt that is no slash command. */
export function slashCommandOf(prompt: string): string | undefined {
	return /^\/([\w.-]+(?::[\w.-]+)?)(?:\s|$)/.exec(prompt.trim())?.[1]
}

/** Whether a prompt types the slash command of the skill, bare or under any plugin. */
export function slashNamesSkill(prompt: string, skillName: string): boolean {
	const command = slashCommandOf(prompt)
	return command !== undefined && command.replace(/^[\w.-]+:/, '') === skillName
}

/**
 * A pattern that matches the command's resolved name, `<plugin>:<skill>` or `<skill>`: the bare name a prompt types
 * resolves under any plugin, and a namespaced one only as typed.
 */
export function slashCommandPattern(command: string): string {
	const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
	return command.includes(':') ? literal(command) : `(?:[\\w.-]+:)?${literal(command)}`
}
