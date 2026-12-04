/**
 * A stub replaces a skill the skill under test calls, for one case (#484, R198): a folder of one SKILL.md that has the
 * replaced skill's name and description, so it triggers as the real one does, and whose body tells the model to reply with the
 * case's text and do nothing else. The Skill call is logged by name as for any skill, so the case checks what was sent.
 *
 * The one source of the stub's text: the plugin-eval backend calls it, and the promptfoo provider embeds its text with
 * `stubSkillText.toString()`, so it must stay self-contained (no import, no helper outside its body) and plain enough
 * that the build's output of it runs as written in a script.
 */
export function stubSkillText(name: string, replaced: string | undefined, reply: string): string {
	let description = 'description: By name only'
	if (replaced !== undefined) {
		const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(replaced)
		const lines = front ? (front[1] as string).split(/\r?\n/) : []
		const at = lines.findIndex((line) => /^description:/.test(line))
		if (at >= 0) {
			// The description as written, with the lines of a folded or quoted block that follow it.
			let end = at + 1
			while (end < lines.length && (lines[end] === '' || /^\s/.test(lines[end] as string))) end++
			description = lines.slice(at, end).join('\n').replace(/\s+$/, '')
		}
	}
	return [
		'---',
		`name: ${name}`,
		description,
		'---',
		'',
		`This skill is a test double of ${name} for a skill test. Do no work: write no file, run no command, load no skill.`,
		'Reply with exactly the text between the two marker lines below, and nothing else.',
		'',
		'--- BEGIN STUB REPLY ---',
		reply.replace(/\n*$/, ''),
		'--- END STUB REPLY ---',
		'',
	].join('\n')
}
