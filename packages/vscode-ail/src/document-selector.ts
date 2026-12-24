/**
 * The languages VS Code gives Markdown files: `SKILL.md`, agent, instruction, and prompt files have their own. The
 * manifest's `activationEvents` names the same ones.
 */
export const languages = ['markdown', 'skill', 'chatagent', 'instructions', 'prompt']

/** Files on disk and new, unsaved ones. The old side of a diff is neither, so it shows no errors. */
export const documentSelector = languages.flatMap((language) => [
	{ scheme: 'file', language },
	{ scheme: 'untitled', language },
])
