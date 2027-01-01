import type { HarnessId } from '../harness/harness-id.js'

/** How to run a harness on one prompt with no user present. */
export type HeadlessInvocation = HeadlessMode | HeadlessUnavailable

export interface HeadlessMode {
	readonly harness: HarnessId
	readonly supported: true
	/** The command to run. */
	readonly executable: string
	/** The arguments that put the harness in one-shot mode, such as `['-p']` or `['exec']`. */
	readonly oneShot: readonly string[]
	/**
	 * The flag whose value is the prompt. When absent, the prompt is the last positional argument.
	 */
	readonly promptFlag?: string
	/** The flag that selects the model; absent when the command takes no model. */
	readonly modelFlag?: string
	/** The model each tier names, when the vendor documents a model for each; absent when it does not. */
	readonly modelTiers?: HeadlessModelTiers
	readonly permission: HeadlessPermission
	/** The output formats it can print. The first is the default. */
	readonly outputFormats: readonly HeadlessOutputFormat[]
	/** Where a run's transcript is kept, or `undefined` when the vendor does not say. */
	readonly transcript?: HeadlessTranscript
	/**
	 * The exit codes the vendor documents or its source sets. A code the list does not name means failure. Read each
	 * meaning: on some harnesses zero does not mean the run succeeded.
	 */
	readonly exitCodes: readonly HeadlessExitCode[]
	/** Where a run keeps its config, skills, plugins, and login, when that is verified. */
	readonly isolation?: HeadlessIsolation
	/** What is missing for `isolation`, in words, when the research looked and could not verify it. */
	readonly isolationGap?: { readonly reason: string; readonly research: readonly string[] }
	/** The claim IDs in `.research/harness-detection/evidence.md` that back these facts. */
	readonly research: readonly string[]
}

/** A model tier, from the cheapest to the most capable (civitas 0014). */
export const modelTiers = ['low', 'mid', 'top'] as const
export type ModelTier = (typeof modelTiers)[number]

/** An old tier word still accepted, with a warning, for one release, and the tier it now names (civitas 0014). */
export const deprecatedModelTiers: Readonly<Record<string, ModelTier>> = { small: 'low' }

/** The model value, such as an alias, that each tier names for one harness, with the claim IDs that back it. */
export type HeadlessModelTiers = { readonly [tier in ModelTier]: string } & {
	/** @deprecated The `low` tier's old name (civitas 0014), kept for one release; read `low`. */
	readonly small?: string
	readonly research: readonly string[]
}

export interface HeadlessUnavailable {
	readonly harness: HarnessId
	/** `false` when the harness has no headless mode; `'unknown'` when its facts are not verified. */
	readonly supported: false | 'unknown'
	readonly reason: string
	readonly research: readonly string[]
}

export interface HeadlessPermission {
	/** The flag that takes a permission or approval mode, when there is one. */
	readonly flag?: string
	/** The values `flag` accepts. */
	readonly values: readonly string[]
	/** The arguments that let a run edit files and run commands without asking anyone. */
	readonly unattended: readonly string[]
}

export interface HeadlessOutputFormat {
	/** The harness's own name for the format. */
	readonly name: string
	/** The arguments that select it; empty for the default. */
	readonly args: readonly string[]
	/** Where token usage and cost appear, or `undefined` when the vendor does not document it. */
	readonly usage?: HeadlessUsage
}

export interface HeadlessUsage {
	/** The `type` of the event or message that carries usage; absent when the output is one object. */
	readonly event?: string
	/** The field that holds token counts, as a dotted path. */
	readonly tokens: string
	/** The field that holds the cost in US dollars, when the harness reports one. */
	readonly costUsd?: string
	/** `last`: the final event holds the run's total. `sum`: add the field across every such event. */
	readonly accumulate: 'last' | 'sum'
}

export interface HeadlessTranscript {
	/** The path, with `~` for the home directory and `<placeholders>` for the varying parts. */
	readonly path: string
	/** The environment variable that moves the base directory the path starts from. */
	readonly baseDirEnv?: string
	/** The arguments that keep a run from writing a transcript at all. */
	readonly disable?: readonly string[]
}

/**
 * Where a harness keeps what a run reads, so a run can be cut off from the user's own setup: an empty home
 * folder, the harness's config folder moved where it can be, and the login kept working.
 */
export interface HeadlessIsolation {
	/** The harness's user config folder. */
	readonly configDir: {
		/** The environment variable that moves it. */
		readonly env: string
		/** Where it is without the variable, with `~` for the home folder. */
		readonly default: string
	}
	/** The folder a project's skills load from, relative to the working directory: `<folder>/<skill>/SKILL.md`. */
	readonly projectSkills: string
	/**
	 * The project instruction file the harness loads into every session, relative to the working directory, such as
	 * `CLAUDE.md` or `AGENTS.md`: where a run puts an instruction it is measured with.
	 */
	readonly projectInstructions: string
	/** The flag that loads a plugin from a local folder for one run, when the harness has one. */
	readonly pluginFlag?: string
	readonly login: HeadlessLogin
	/** Environment variables every isolated run sets, such as limits on one shell command. */
	readonly env?: Readonly<Record<string, string>>
	/**
	 * What still reaches an isolated run from the user's config folder while that folder stays, in words; absent when
	 * nothing does. A run whose login comes from a variable (`login.passEnv`) gets an empty config folder, so it does not
	 * reach that run.
	 */
	readonly leaks?: string
	/**
	 * The files in the config folder that `leaks` is about, when it is about files: with none of them holding text,
	 * nothing reaches a run.
	 */
	readonly leakFiles?: readonly string[]
	/** How a run is held to its own folder and to the hosts its case lists; absent when the harness cannot be. */
	readonly containment?: HeadlessContainment
	/**
	 * Where a run records a slash command the harness expanded into the prompt, with no tool call of its own: the
	 * transcripts below `folder`, in the moved config folder, hold `text` with `<command>` the command's resolved name.
	 * Absent when the harness keeps no such record a run can read.
	 */
	readonly slashCommandRecord?: { readonly folder: string; readonly text: string; readonly research: readonly string[] }
	/**
	 * How a run gets the harness's subagent tool, the one that hands a step to a fresh agent: `tool`, the name a run's
	 * list of tools names to offer it, or `always`, when every run has it and no list names it. Absent when that is not
	 * verified.
	 */
	readonly subagents?: HeadlessSubagents
	/** The claim IDs in `.research/harness-detection/evidence.md` that back these facts. */
	readonly research: readonly string[]
}

/** How a run gets the harness's subagent tool (`HeadlessIsolation.subagents`). */
export type HeadlessSubagents =
	| { readonly tool: string; readonly research: readonly string[] }
	| { readonly always: true; readonly research: readonly string[] }

/**
 * How a harness holds a run to its folder: its own sandbox runs the shell commands, and its file tools refuse a path
 * outside the run's folders.
 */
export interface HeadlessContainment {
	/**
	 * The settings that turn it on. `claude-code`: the Agent SDK's `sandbox` option, which runs shell commands in the
	 * OS sandbox (bubblewrap and socat on Linux and WSL, Seatbelt on macOS) and notes each host it denies in the
	 * command's output as `<sandbox_violations>`, plus the `blockReadsOutsideWorkingDirectories` and
	 * `blockWritesOutsideWorkingDirectories` permissions.
	 */
	readonly settings: 'claude-code'
	/** The file tools, each with whether it reads or writes the path it is given. */
	readonly fileTools: Readonly<Record<string, 'read' | 'write'>>
	/**
	 * The paths, relative to a folder, that the harness's sandbox mounts over in the folder the shell is in and in each
	 * folder above it, when they do not exist yet. In a folder the harness holds read-only (a loaded plugin) a missing
	 * one cannot be mounted over, and every shell command fails, so a run makes each of them ahead in every folder of
	 * such a copy. The sandbox does the same in a git repository's folder there, so such a copy keeps its git folder
	 * outside itself. Absent when the harness's sandbox mounts over nothing of the kind.
	 */
	readonly mountPoints?: { readonly files: readonly string[]; readonly folders: readonly string[] }
	readonly research: readonly string[]
}

/**
 * Where the login lives.
 *
 * - `separate`: an environment variable names the folder the credentials are read and written in, so the config
 *   folder can move to an empty one while the login stays where it is. On the listed platforms it cannot: the
 *   credentials are tied to the config folder's path there, and the config folder stays.
 * - `config-dir`: the credentials live in the config folder, so the config folder stays and `args` keep the
 *   user's config in it from loading. When one of `passEnv` is set, that variable is the login, so the config folder
 *   moves to an empty one.
 * - `env`: only a login one of `passEnv` carries reaches a run, which always gets an empty config folder. A stored login
 *   sits beside the user's config, or is not verified to work from an empty folder.
 */
export type HeadlessLogin =
	| {
			readonly store: 'separate'
			readonly env: string
			readonly keepConfigDirOn?: readonly string[]
			/**
			 * Platforms where `env` names the keychain entry the credentials are in, not a folder: empty for the entry of
			 * the default config folder, else the entry of the folder it names. The config folder still moves there.
			 */
			readonly keychainOn?: readonly string[]
			/** Arguments that print the login state as JSON with a `loggedIn` field, making no model call. */
			readonly status?: readonly string[]
			/** Environment variables that carry a login themselves and pass through. */
			readonly passEnv: readonly string[]
	  }
	| {
			readonly store: 'config-dir'
			readonly args: readonly string[]
			/** Environment variables that each carry a login a run uses on its own, without the config folder. */
			readonly passEnv: readonly string[]
			/**
			 * Arguments that exit zero when a run would find the login in the config folder and non-zero when it would not,
			 * making no model call.
			 */
			readonly status?: readonly string[]
			/** The command that logs the harness in, to name when a run is not logged in. */
			readonly signIn?: string
	  }
	| {
			readonly store: 'env'
			/** Arguments a run needs to take its login from `passEnv`. */
			readonly args: readonly string[]
			/** Environment variables that each carry a login a run uses on its own; a run needs one of them. */
			readonly passEnv: readonly string[]
	  }

export interface HeadlessExitCode {
	readonly code: number
	readonly meaning: string
}

const claudeUsage: HeadlessUsage = {
	event: 'result',
	tokens: 'usage',
	costUsd: 'total_cost_usd',
	accumulate: 'last',
}

const qwenUsage: HeadlessUsage = { event: 'result', tokens: 'usage', accumulate: 'last' }

/** OpenCode and Kilo Code, a fork of it, print the same raw events, with usage on each finished step. */
const opencodeFormats: readonly HeadlessOutputFormat[] = [
	{ name: 'default', args: [] },
	{
		name: 'json',
		args: ['--format', 'json'],
		usage: { event: 'step_finish', tokens: 'part.tokens', costUsd: 'part.cost', accumulate: 'sum' },
	},
]

/**
 * How to run a harness non-interactively on one prompt: the command, how to choose the model and
 * permission mode, the output formats and where usage appears in them, the transcript location,
 * and the exit codes.
 *
 * Returns `supported: false` for Copilot in VS Code, which documents no headless mode (E-VSC-H1).
 * Returns `supported: 'unknown'` for OpenCode, Kilo Code, Cline, Crush, OpenHands, and the Auggie
 * CLI: each has a one-shot mode, but the research read it only through a summarizing fetch or from
 * source (E-OC-H1, E-KILO-H1, E-CLINE-H1, E-CRUSH-H1, E-OH-H1, E-AUG-H1). Grok Build's `grok -p` is
 * supported (E-GROK-H1).
 */
export function headlessInvocation(harness: HarnessId): HeadlessInvocation {
	switch (harness) {
		case 'claude-code':
			return {
				harness,
				supported: true,
				executable: 'claude',
				oneShot: ['-p'],
				modelFlag: '--model',
				// Each alias follows the vendor's latest model of its line (E-CC-H13).
				modelTiers: { low: 'haiku', small: 'haiku', mid: 'sonnet', top: 'opus', research: ['E-CC-H13'] },
				permission: {
					flag: '--permission-mode',
					values: ['acceptEdits', 'auto', 'bypassPermissions', 'manual', 'dontAsk', 'plan'],
					unattended: ['--permission-mode', 'bypassPermissions'],
				},
				outputFormats: [
					{ name: 'text', args: [] },
					{ name: 'json', args: ['--output-format', 'json'], usage: claudeUsage },
					// Claude Code rejects `stream-json` in print mode without `--verbose` (E-CC-H4).
					{ name: 'stream-json', args: ['--output-format', 'stream-json', '--verbose'], usage: claudeUsage },
				],
				transcript: {
					path: '~/.claude/projects/<project>/<session-id>.jsonl',
					baseDirEnv: 'CLAUDE_CONFIG_DIR',
					disable: ['--no-session-persistence'],
				},
				// A capped run is told apart by the result message's `subtype`, not by its exit code (E-CC-H6).
				exitCodes: [
					{ code: 0, meaning: 'success' },
					{ code: 143, meaning: 'terminated by SIGTERM' },
				],
				isolation: {
					configDir: { env: 'CLAUDE_CONFIG_DIR', default: '~/.claude' },
					projectSkills: '.claude/skills',
					// The project instruction file Claude Code loads (E-CC-I1).
					projectInstructions: 'CLAUDE.md',
					pluginFlag: '--plugin-dir',
					// The credentials folder is set apart from the config folder by an undocumented variable (E-CC-D11).
					// On macOS the same variable names the keychain entry instead (E-CC-D13). `auth status` answers
					// whether a run is logged in without a model call (E-CC-D16).
					login: {
						store: 'separate',
						env: 'CLAUDE_SECURESTORAGE_CONFIG_DIR',
						keychainOn: ['darwin'],
						passEnv: ['ANTHROPIC_API_KEY', 'CLAUDE_CODE_OAUTH_TOKEN'],
						status: ['auth', 'status'],
					},
					// One shell command stops at 30 s by default and 2 min at most, instead of moving to the background (E-CC-D12).
					env: {
						BASH_DEFAULT_TIMEOUT_MS: '30000',
						BASH_MAX_TIMEOUT_MS: '120000',
						CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: '1',
						// claude.ai connectors are the account's, not the run's (E-CC-D14).
						ENABLE_CLAUDEAI_MCP_SERVERS: 'false',
						// Each shell command starts back in the run's folder (E-CC-D17). A cd that carried into a loaded
						// plugin's folder, which the sandbox holds read-only, would make the sandbox fail every later
						// command before it starts.
						CLAUDE_BASH_MAINTAIN_PROJECT_WORKING_DIR: '1',
					},
					// The OS sandbox and the working-folder permissions (E-CC-D15).
					containment: {
						settings: 'claude-code',
						fileTools: {
							Read: 'read',
							Glob: 'read',
							Grep: 'read',
							Write: 'write',
							Edit: 'write',
							MultiEdit: 'write',
							NotebookEdit: 'write',
						},
						// What the Bash sandbox mounts over in the shell's folder and each one above it (E-CC-D20).
						mountPoints: {
							files: [
								'.mcp.json',
								'.claude/launch.json',
								'.claude/scheduled_tasks.json',
								'.claude/loop.md',
								'.claude/settings.json',
								'.claude/settings.local.json',
							],
							folders: [
								'.claude/workflows',
								'.claude/routines',
								'.claude/output-styles',
								'.claude/skills',
								'.claude/commands',
								'.claude/agents',
								'.claude/hooks',
							],
						},
						research: ['E-CC-D15', 'E-CC-D20'],
					},
					// A typed `/<skill>` is expanded with no Skill call; the session transcript records it (E-CC-H14).
					slashCommandRecord: {
						folder: 'projects',
						text: '<command-name>/<command></command-name>',
						research: ['E-CC-H14'],
					},
					// The subagent tool is `Agent`, `Task` before 2.1.63 (E-CC-H15).
					subagents: { tool: 'Agent', research: ['E-CC-H15'] },
					research: [
						'E-CC-D7',
						'E-CC-D11',
						'E-CC-D12',
						'E-CC-D13',
						'E-CC-D14',
						'E-CC-D16',
						'E-CC-D17',
						'E-CC-L1',
						'E-CC-H7',
						'E-CC-I1',
					],
				},
				research: ['E-CC-H1', 'E-CC-H2', 'E-CC-H3', 'E-CC-H4', 'E-CC-H5', 'E-CC-H6'],
			}
		case 'codex':
			return {
				harness,
				supported: true,
				executable: 'codex',
				oneShot: ['exec'],
				modelFlag: '--model',
				permission: {
					flag: '--sandbox',
					values: ['read-only', 'workspace-write', 'danger-full-access'],
					unattended: ['--dangerously-bypass-approvals-and-sandbox'],
				},
				outputFormats: [
					{ name: 'text', args: [] },
					{
						name: 'jsonl',
						args: ['--json'],
						usage: { event: 'turn.completed', tokens: 'usage', accumulate: 'sum' },
					},
				],
				transcript: {
					path: '~/.codex/sessions/<yyyy>/<mm>/<dd>/rollout-<timestamp>-<thread-id>.jsonl',
					baseDirEnv: 'CODEX_HOME',
					disable: ['--ephemeral'],
				},
				exitCodes: [
					{ code: 0, meaning: 'success' },
					{ code: 1, meaning: 'the run reported a fatal error, or the prompt or options were invalid' },
				],
				isolation: {
					configDir: { env: 'CODEX_HOME', default: '~/.codex' },
					projectSkills: '.agents/skills',
					// Codex reads AGENTS.md from the project root down to the working folder (E-CODEX-I1).
					projectInstructions: 'AGENTS.md',
					// The login lives in CODEX_HOME, and --ignore-user-config keeps it there (E-CODEX-H6). A login given by a
					// variable needs nothing there, so CODEX_HOME can be an empty folder (E-CODEX-H10). `login status` tells
					// whether the folder holds a login without a model call; it reads config.toml, which a run does not, so the
					// check names the credential store a run looks in (E-CODEX-H11).
					login: {
						store: 'config-dir',
						args: ['--ignore-user-config', '--ignore-rules'],
						passEnv: ['CODEX_API_KEY', 'CODEX_ACCESS_TOKEN'],
						status: ['login', 'status', '-c', 'cli_auth_credentials_store="file"'],
						signIn: 'codex login',
					},
					// The first of these that holds text loads, and no flag or setting turns it off (E-CODEX-I1, E-CODEX-H10).
					leaks: 'the global AGENTS.md in the Codex config folder (`$CODEX_HOME/AGENTS.md`)',
					leakFiles: ['AGENTS.override.md', 'AGENTS.md'],
					// Codex turns its subagent tools on by default (E-CODEX-H8).
					subagents: { always: true, research: ['E-CODEX-H8'] },
					research: [
						'E-CODEX-D8',
						'E-CODEX-L1',
						'E-CODEX-H6',
						'E-CODEX-H7',
						'E-CODEX-H10',
						'E-CODEX-H11',
						'E-CODEX-I1',
					],
				},
				research: ['E-CODEX-H1', 'E-CODEX-H2', 'E-CODEX-H3', 'E-CODEX-H4', 'E-CODEX-H5'],
			}
		case 'copilot-cli':
			return {
				harness,
				supported: true,
				executable: 'copilot',
				oneShot: [],
				promptFlag: '-p',
				modelFlag: '--model',
				permission: { values: [], unattended: ['--allow-all'] },
				outputFormats: [
					{ name: 'text', args: [] },
					{ name: 'json', args: ['--output-format', 'json'] },
				],
				transcript: { path: '~/.copilot/session-state/<session-id>/events.jsonl', baseDirEnv: 'COPILOT_HOME' },
				exitCodes: [],
				isolation: {
					configDir: { env: 'COPILOT_HOME', default: '~/.copilot' },
					projectSkills: '.agents/skills',
					// Copilot CLI reads AGENTS.md in the repository (E-COPILOT-I1).
					projectInstructions: 'AGENTS.md',
					pluginFlag: '--plugin-dir',
					// A stored login was not found from an empty COPILOT_HOME on Linux (E-COPILOT-H8); whether one in the
					// macOS or Windows keychain is, is not verified (E-COPILOT-H5). A provider of the user's own needs no login.
					login: {
						store: 'env',
						args: [],
						passEnv: ['COPILOT_GITHUB_TOKEN', 'GH_TOKEN', 'GITHUB_TOKEN', 'COPILOT_PROVIDER_BASE_URL'],
					},
					env: {
						// Only the plugin a run is given loads, and no folder the user added is searched (E-COPILOT-H4, E-COPILOT-I1).
						COPILOT_PLUGIN_DIR_ONLY: 'true',
						COPILOT_CUSTOM_INSTRUCTIONS_DIRS: '',
						COPILOT_SKILLS_DIRS: '',
						// A run's empty cache would download the CLI again (E-COPILOT-H8).
						COPILOT_AUTO_UPDATE: 'false',
					},
					research: ['E-COPILOT-H4', 'E-COPILOT-H5', 'E-COPILOT-H6', 'E-COPILOT-H7', 'E-COPILOT-H8', 'E-COPILOT-I1'],
				},
				research: ['E-COPILOT-H1', 'E-COPILOT-H2', 'E-COPILOT-H3'],
			}
		case 'cursor':
			return {
				harness,
				supported: true,
				executable: 'cursor-agent',
				oneShot: ['-p'],
				modelFlag: '--model',
				// Without `--force`, the headless page says file changes are only proposed (E-CUR-H1).
				permission: { values: [], unattended: ['--force'] },
				outputFormats: [
					{ name: 'text', args: [] },
					{ name: 'json', args: ['--output-format', 'json'] },
					{ name: 'stream-json', args: ['--output-format', 'stream-json'] },
				],
				exitCodes: [
					{ code: 0, meaning: 'success' },
					{ code: 1, meaning: 'failure' },
				],
				isolationGap: {
					reason:
						'whether its output shows that a skill was used is not verified, which needs a run with a working Cursor login',
					research: ['E-CUR-H4', 'E-CUR-H5', 'E-CUR-H6', 'E-CUR-H7'],
				},
				research: ['E-CUR-H1', 'E-CUR-H2', 'E-CUR-H3'],
			}
		case 'grok':
			return {
				harness,
				supported: true,
				executable: 'grok',
				oneShot: ['-p'],
				modelFlag: '--model',
				permission: {
					flag: '--permission-mode',
					values: ['default', 'acceptEdits', 'auto', 'dontAsk', 'bypassPermissions', 'plan'],
					unattended: ['--permission-mode', 'bypassPermissions'],
				},
				outputFormats: [
					{ name: 'plain', args: [] },
					{ name: 'json', args: ['--output-format', 'json'] },
					{ name: 'streaming-json', args: ['--output-format', 'streaming-json'] },
					{ name: 'streaming-messages-json', args: ['--output-format', 'streaming-messages-json'] },
					{ name: 'stream-json', args: ['--output-format', 'stream-json'] },
				],
				exitCodes: [],
				research: ['E-GROK-H1'],
			}
		case 'gemini-cli':
			return {
				harness,
				supported: true,
				executable: 'gemini',
				oneShot: [],
				promptFlag: '-p',
				modelFlag: '--model',
				permission: {
					flag: '--approval-mode',
					values: ['default', 'auto_edit', 'yolo', 'plan'],
					unattended: ['--approval-mode', 'yolo'],
				},
				outputFormats: [
					{ name: 'text', args: [] },
					{ name: 'json', args: ['--output-format', 'json'], usage: { tokens: 'stats', accumulate: 'last' } },
					{
						name: 'stream-json',
						args: ['--output-format', 'stream-json'],
						usage: { event: 'result', tokens: 'stats', accumulate: 'last' },
					},
				],
				transcript: { path: '~/.gemini/tmp/<project_hash>/chats/' },
				exitCodes: [
					{ code: 0, meaning: 'success' },
					{ code: 1, meaning: 'general error or API failure' },
					{ code: 42, meaning: 'input error: an invalid prompt or arguments' },
					{ code: 53, meaning: 'turn limit exceeded' },
				],
				isolation: {
					// The variable names the folder that holds `.gemini`, not `.gemini` itself (E-GEM-H4).
					configDir: { env: 'GEMINI_CLI_HOME', default: '~' },
					projectSkills: '.agents/skills',
					// Gemini CLI loads GEMINI.md and not AGENTS.md (E-GEM-I1, E-GEM-H6).
					projectInstructions: 'GEMINI.md',
					// A Google sign-in is kept in the config folder, and an individual account no longer works (E-GEM-A1).
					login: { store: 'env', args: [], passEnv: ['GEMINI_API_KEY'] },
					// A headless run refuses a folder nobody trusted (E-GEM-H4).
					env: { GEMINI_CLI_TRUST_WORKSPACE: 'true' },
					research: ['E-GEM-H4', 'E-GEM-H5', 'E-GEM-H6', 'E-GEM-A1', 'E-GEM-I1'],
				},
				research: ['E-GEM-H1', 'E-GEM-H2', 'E-GEM-H3'],
			}
		case 'qwen-code':
			return {
				harness,
				supported: true,
				executable: 'qwen',
				oneShot: [],
				promptFlag: '-p',
				modelFlag: '--model',
				permission: {
					flag: '--approval-mode',
					values: ['plan', 'default', 'auto-edit', 'auto', 'yolo'],
					unattended: ['--approval-mode', 'yolo'],
				},
				outputFormats: [
					{ name: 'text', args: [] },
					{ name: 'json', args: ['--output-format', 'json'], usage: qwenUsage },
					{ name: 'stream-json', args: ['--output-format', 'stream-json'], usage: qwenUsage },
				],
				transcript: { path: '~/.qwen/projects/<sanitized-cwd>/chats/' },
				exitCodes: [
					{ code: 53, meaning: 'turn limit exceeded' },
					{ code: 55, meaning: 'tool-call or wall-time budget exceeded' },
					{ code: 130, meaning: 'interrupted by SIGINT' },
				],
				isolation: {
					configDir: { env: 'QWEN_HOME', default: '~/.qwen' },
					projectSkills: '.agents/skills',
					// Qwen Code reads a repository's AGENTS.md beside its own QWEN.md (E-QWEN-I1, E-QWEN-H5).
					projectInstructions: 'AGENTS.md',
					// A key saved in the config folder does not follow an empty one (E-QWEN-H3).
					login: { store: 'env', args: ['--auth-type', 'openai'], passEnv: ['OPENAI_API_KEY'] },
					research: ['E-QWEN-H3', 'E-QWEN-H4', 'E-QWEN-H5', 'E-QWEN-I1'],
				},
				research: ['E-QWEN-H1', 'E-QWEN-H2'],
			}
		case 'vscode-copilot':
			return {
				harness,
				supported: false,
				reason: 'agent mode runs inside the editor; the docs point terminal use to the Copilot CLI',
				research: ['E-VSC-H1'],
			}
		case 'opencode':
			return {
				harness,
				supported: true,
				executable: 'opencode',
				oneShot: ['run'],
				modelFlag: '--model',
				// Without `--auto`, a tool that asks for permission is rejected; one the config allows still runs.
				permission: { values: [], unattended: ['--auto'] },
				outputFormats: opencodeFormats,
				transcript: { path: '~/.local/share/opencode/opencode.db', baseDirEnv: 'XDG_DATA_HOME' },
				exitCodes: [
					{ code: 0, meaning: 'the run ended, including one whose tool call was rejected for lack of permission' },
					{ code: 1, meaning: 'no prompt, an unknown model, or a session error' },
				],
				research: ['E-OC-H1', 'E-OC-H2', 'E-OC-H3'],
			}
		case 'kilo':
			return {
				harness,
				supported: true,
				executable: 'kilo',
				oneShot: ['run'],
				modelFlag: '--model',
				permission: { values: [], unattended: ['--auto'] },
				outputFormats: opencodeFormats,
				transcript: { path: '~/.local/share/kilo/kilo.db', baseDirEnv: 'XDG_DATA_HOME' },
				exitCodes: [
					{ code: 0, meaning: 'success' },
					{ code: 1, meaning: 'error, including a rejected permission without `--auto`' },
					{ code: 124, meaning: 'the task exceeded its time limit' },
				],
				research: ['E-KILO-H1', 'E-KILO-H2', 'E-KILO-H3'],
			}
		case 'cline':
			return {
				harness,
				supported: true,
				executable: 'cline',
				// The prompt alone selects a one-shot run. Cline refuses a prompt that has no whitespace in it (E-CLINE-H2).
				oneShot: [],
				modelFlag: '--model',
				permission: { flag: '--auto-approve', values: ['true', 'false'], unattended: ['--auto-approve', 'true'] },
				outputFormats: [
					{ name: 'text', args: [] },
					{
						name: 'json',
						args: ['--json'],
						usage: {
							event: 'run_result',
							tokens: 'aggregateUsage',
							costUsd: 'aggregateUsage.totalCost',
							accumulate: 'last',
						},
					},
				],
				transcript: { path: '~/.cline/data/db/sessions.db' },
				exitCodes: [
					{ code: 0, meaning: 'success' },
					{ code: 1, meaning: 'a refused argument or a failed run' },
				],
				research: ['E-CLINE-H1', 'E-CLINE-H2', 'E-CLINE-H3'],
			}
		case 'crush':
			return {
				harness,
				supported: true,
				executable: 'crush',
				oneShot: ['run'],
				modelFlag: '--model',
				// `crush run` approves every permission request of its session itself, and rejects `--yolo`.
				permission: { values: [], unattended: [] },
				outputFormats: [{ name: 'text', args: [] }],
				transcript: { path: '<project>/.crush/crush.db' },
				exitCodes: [
					{ code: 0, meaning: 'success' },
					{ code: 1, meaning: 'no prompt, an unknown model or flag, or a failed run' },
				],
				research: ['E-CRUSH-H1', 'E-CRUSH-H2', 'E-CRUSH-H3'],
			}
		case 'openhands':
			return {
				harness,
				supported: true,
				executable: 'openhands',
				// No model flag: `LLM_MODEL` with `--override-with-envs` names one (E-OH-H3).
				oneShot: ['--headless'],
				promptFlag: '-t',
				// A headless run always approves every action.
				permission: { values: [], unattended: [] },
				outputFormats: [
					{ name: 'text', args: [] },
					{ name: 'json', args: ['--json'] },
				],
				transcript: {
					path: '~/.openhands/conversations/<conversation-id>/events/',
					baseDirEnv: 'OPENHANDS_PERSISTENCE_DIR',
				},
				exitCodes: [
					{
						code: 0,
						meaning: 'the run ended, including after a failed model call: look for a ConversationErrorEvent',
					},
					{ code: 1, meaning: 'error or task failed' },
					{ code: 2, meaning: 'invalid arguments' },
				],
				research: ['E-OH-H1', 'E-OH-H2', 'E-OH-H3'],
			}
		case 'augment':
			return {
				harness,
				supported: true,
				executable: 'auggie',
				// Auggie 1.x. Auggie 0.x selects JSON with `--output-format json` instead (E-AUG-H3).
				oneShot: ['--print'],
				modelFlag: '--model',
				// A tool that no permission rule names is allowed (E-AUG-H3).
				permission: { values: [], unattended: [] },
				outputFormats: [
					{ name: 'text', args: [] },
					{ name: 'json', args: ['--mode', 'json'] },
					{ name: 'stream', args: ['--mode', 'stream'] },
				],
				exitCodes: [],
				research: ['E-AUG-H1', 'E-AUG-H2', 'E-AUG-H3'],
			}
	}
}

export interface HeadlessCommandOptions {
	readonly prompt: string
	readonly model?: string
	/** A value for the permission flag, or `'unattended'` for a run nobody watches. */
	readonly permission?: string
	/** The name of one of the harness's output formats. */
	readonly outputFormat?: string
}

export interface HeadlessCommand {
	readonly executable: string
	readonly args: readonly string[]
}

/**
 * The command line for one headless run, built from `headlessInvocation()`. It does not run it.
 *
 * Returns `undefined` when the harness's headless mode is not supported or not verified. Throws
 * when `outputFormat` names a format the harness lacks, `permission` names a mode the harness
 * has no flag for, or `model` is given and the harness has no model flag.
 */
export function headlessCommand(harness: HarnessId, options: HeadlessCommandOptions): HeadlessCommand | undefined {
	const mode = headlessInvocation(harness)
	if (mode.supported !== true) return undefined

	const args = [...mode.oneShot]
	if (options.model !== undefined) {
		if (mode.modelFlag === undefined) throw new Error(`${harness} has no model flag`)
		args.push(mode.modelFlag, options.model)
	}
	if (options.permission === 'unattended') args.push(...mode.permission.unattended)
	else if (options.permission !== undefined) {
		const { flag, values } = mode.permission
		if (flag === undefined || !values.includes(options.permission))
			throw new Error(`${harness} has no permission mode "${options.permission}"`)
		args.push(flag, options.permission)
	}
	if (options.outputFormat !== undefined) {
		const format = mode.outputFormats.find((f) => f.name === options.outputFormat)
		if (format === undefined) throw new Error(`${harness} has no output format "${options.outputFormat}"`)
		args.push(...format.args)
	}
	if (mode.promptFlag === undefined) args.push(options.prompt)
	else args.push(mode.promptFlag, options.prompt)
	return { executable: mode.executable, args }
}
