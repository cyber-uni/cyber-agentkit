import type { HarnessId } from '../harness/harness-id.js'

/**
 * How a harness reads a subagent (custom agent) definition file.
 *
 * `markdown` is a Markdown file whose YAML frontmatter holds the fields and whose body is the agent's
 * prompt; `toml` is a TOML file holding every field, the prompt among them.
 */
export type SubagentFileFormat = 'markdown' | 'toml'

/**
 * What a harness keys an agent on: the `name` field, the file name without its extension, or the
 * `name` field when set and else the file name.
 */
export type SubagentNameSource = 'name-field' | 'file-name' | 'name-field-or-file-name'

export interface SubagentDefinitions {
	/**
	 * Folders relative to the project root, each holding definition files; the harness's own folder
	 * first, then the folders it also reads, in its order.
	 */
	readonly project: readonly string[]
	/** Folders relative to the home directory, in the same order. */
	readonly user: readonly string[]
	/** The file extensions the harness reads, the one to write first. */
	readonly extensions: readonly string[]
	readonly format: SubagentFileFormat
	/** The fields a definition must set, in the frontmatter or, for `toml`, the file. */
	readonly required: readonly string[]
	readonly name: SubagentNameSource
	/** The claim IDs that back this entry, in `.research/subagent-definitions/evidence.md`. */
	readonly research: readonly string[]
}

/**
 * The harnesses whose subagent definitions are verified against vendor documentation
 * (`.research/subagent-definitions`). Cline documents its folders but not their format (E-SA-CLINE-2),
 * and Crush documents no folder (E-SA-CRUSH-1), so neither is listed.
 */
export const subagentDefinitionsVerified: readonly HarnessId[] = [
	'claude-code',
	'cursor',
	'codex',
	'copilot-cli',
	'vscode-copilot',
	'opencode',
	'kilo',
	'gemini-cli',
	'qwen-code',
	'openhands',
	'augment',
]

const markdown = { extensions: ['.md'], format: 'markdown' } as const

/**
 * Where a harness reads subagent definitions from, their file format, the fields a definition must
 * set, and what names an agent; `undefined` when the harness's subagent definitions are not verified.
 *
 * Lists project and user folders read by default. Plugin, extension, and managed agents, and agents
 * defined inline in a config file, are left out. Cursor's legacy CLI reads no user folder, and VS
 * Code's Local harness keeps user agents in profile storage (E-SA-CUR-1, E-SA-VSC-1).
 */
export function subagentDefinitions(harness: HarnessId): SubagentDefinitions | undefined {
	switch (harness) {
		case 'claude-code':
			return {
				project: ['.claude/agents'],
				user: ['.claude/agents'],
				...markdown,
				required: ['name', 'description'],
				name: 'name-field',
				research: ['E-SA-CC-1', 'E-SA-CC-2'],
			}
		case 'cursor':
			// `.cursor/` wins over `.claude/` and `.grok/` when names collide (E-SA-CUR-2).
			return {
				project: ['.cursor/agents', '.claude/agents', '.grok/agents'],
				user: ['.cursor/agents', '.claude/agents', '.grok/agents'],
				...markdown,
				required: [],
				name: 'name-field-or-file-name',
				research: ['E-SA-CUR-1', 'E-SA-CUR-2', 'E-SA-CUR-3'],
			}
		case 'codex':
			return {
				project: ['.codex/agents'],
				user: ['.codex/agents'],
				extensions: ['.toml'],
				format: 'toml',
				required: ['name', 'description', 'developer_instructions'],
				name: 'name-field',
				research: ['E-SA-CODEX-1', 'E-SA-CODEX-2', 'E-SA-CODEX-3'],
			}
		case 'copilot-cli':
			return {
				project: ['.github/agents'],
				user: ['.copilot/agents'],
				extensions: ['.agent.md', '.md'],
				format: 'markdown',
				required: ['description'],
				name: 'file-name',
				research: ['E-SA-COPILOT-1', 'E-SA-COPILOT-2', 'E-SA-COPILOT-4'],
			}
		case 'vscode-copilot':
			// `.claude/agents` holds Claude-format files, which also require `name` (E-SA-VSC-3).
			return {
				project: ['.github/agents', '.claude/agents'],
				user: ['.copilot/agents', '.claude/agents'],
				extensions: ['.agent.md', '.md'],
				format: 'markdown',
				required: ['description'],
				name: 'name-field-or-file-name',
				research: ['E-SA-VSC-1', 'E-SA-VSC-3'],
			}
		case 'opencode':
			// Without `name`, the path under `agents/` is the ID: `team/reviewer.md` is `team/reviewer` (E-SA-OC-2).
			return {
				project: ['.opencode/agents'],
				user: ['.config/opencode/agents'],
				...markdown,
				required: [],
				name: 'name-field-or-file-name',
				research: ['E-SA-OC-1', 'E-SA-OC-2'],
			}
		case 'kilo':
			return {
				project: ['.kilo/agents'],
				user: ['.config/kilo/agents'],
				...markdown,
				required: [],
				name: 'file-name',
				research: ['E-SA-KILO-1', 'E-SA-KILO-2'],
			}
		case 'gemini-cli':
			return {
				project: ['.gemini/agents'],
				user: ['.gemini/agents'],
				...markdown,
				required: ['name', 'description'],
				name: 'name-field',
				research: ['E-SA-GEM-1', 'E-SA-GEM-2'],
			}
		case 'qwen-code':
			return {
				project: ['.qwen/agents'],
				user: ['.qwen/agents'],
				...markdown,
				required: ['name', 'description'],
				name: 'name-field',
				research: ['E-SA-QWEN-1', 'E-SA-QWEN-2'],
			}
		case 'openhands':
			return {
				project: ['.agents/agents', '.openhands/agents'],
				user: ['.agents/agents', '.openhands/agents'],
				...markdown,
				required: ['name'],
				name: 'name-field',
				research: ['E-SA-OH-1', 'E-SA-OH-2'],
			}
		case 'augment':
			return {
				project: ['.augment/agents'],
				user: ['.augment/agents'],
				...markdown,
				required: [],
				name: 'name-field-or-file-name',
				research: ['E-SA-AUG-1', 'E-SA-AUG-2'],
			}
		case 'cline':
		case 'crush':
		case 'grok':
			return undefined
	}
}
