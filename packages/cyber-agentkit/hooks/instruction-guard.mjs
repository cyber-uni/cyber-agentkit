// Compiled by `universal-plugin plugin build` from src/instruction-guard/guard.hook-script.ts. Edit the source, not this file.
globalThis.__SKILL_SCRIPT__ = {"package":"cyber-agentkit","bin":"cyber-agentkit","version":"3.7.0","entry":"hooks/instruction-guard.mjs","commands":{}};
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
// src/detection/detect-harness.ts
const isOne = (value) => value === "1";
const isSet = (value) => value !== "";
const claudeCode = {
	name: "CLAUDECODE",
	matches: isOne,
	description: "Claude Code sets CLAUDECODE=1 in subprocesses it spawns; IDE extensions also set it in integrated terminals",
	research: "E-CC-D1"
};
const rules = [
	{
		harness: "claude-code",
		all: [claudeCode, {
			name: "CLAUDE_CODE_CHILD_SESSION",
			matches: isOne,
			description: "Claude Code sets CLAUDE_CODE_CHILD_SESSION=1 for tool, hook, and status line subprocesses",
			research: "E-CC-D3"
		}]
	},
	{
		harness: "claude-code",
		all: [claudeCode, {
			name: "CLAUDE_CODE_SESSION_ID",
			matches: isSet,
			description: "Claude Code sets CLAUDE_CODE_SESSION_ID in tool, hook, and stdio MCP server subprocesses",
			research: "E-CC-D6"
		}]
	},
	{
		harness: "grok",
		all: [{
			name: "GROK_AGENT",
			matches: isOne,
			description: "Grok Build sets GROK_AGENT=1 on agent shell commands; the same name is also a user-set agent-profile selector, so only the value 1 counts",
			research: "E-GROK-D1"
		}]
	},
	{
		harness: "grok",
		all: [{
			name: "GROK_HOOK_EVENT",
			matches: isSet,
			description: "Grok Build sets GROK_HOOK_EVENT for hook commands",
			research: "E-GROK-D4"
		}, {
			name: "GROK_WORKSPACE_ROOT",
			matches: isSet,
			description: "Grok Build sets GROK_WORKSPACE_ROOT for hook commands",
			research: "E-GROK-D4"
		}]
	},
	{
		harness: "cursor",
		all: [{
			name: "CURSOR_AGENT",
			matches: isOne,
			description: "Cursor sets CURSOR_AGENT=1 on terminal commands its agent runs",
			research: "E-CUR-D1"
		}],
		none: [{
			name: "GROK_AGENT",
			matches: isOne,
			description: "Grok Build also sets CURSOR_AGENT=1; GROK_AGENT=1 means the process is grok",
			research: "E-GROK-D2"
		}]
	},
	{
		harness: "cursor",
		all: [{
			name: "CURSOR_VERSION",
			matches: isSet,
			description: "Cursor sets CURSOR_VERSION for hook commands",
			research: "E-CUR-D10"
		}, {
			name: "CURSOR_PROJECT_DIR",
			matches: isSet,
			description: "Cursor sets CURSOR_PROJECT_DIR for hook commands",
			research: "E-CUR-D10"
		}],
		none: [{
			name: "GROK_HOOK_EVENT",
			matches: isSet,
			description: "Grok Build injects CURSOR_VERSION and CURSOR_PROJECT_DIR on Cursor-compat hooks; GROK_HOOK_EVENT means the process is grok",
			research: "E-GROK-D5"
		}, {
			name: "GROK_AGENT",
			matches: isOne,
			description: "Grok Build also sets CURSOR_AGENT=1; GROK_AGENT=1 means the process is grok",
			research: "E-GROK-D2"
		}]
	},
	{
		harness: "codex",
		all: [{
			name: "CODEX_THREAD_ID",
			matches: isSet,
			description: "Codex injects CODEX_THREAD_ID into shell tool commands, even under a restrictive shell env policy",
			research: "E-CODEX-D2"
		}]
	},
	{
		harness: "copilot-cli",
		all: [{
			name: "COPILOT_CLI",
			matches: isOne,
			description: "Copilot CLI sets COPILOT_CLI=1 in its subprocesses",
			research: "E-COPILOT-D1"
		}]
	},
	{
		harness: "copilot-cli",
		all: [{
			name: "COPILOT_AGENT_SESSION_ID",
			matches: isSet,
			description: "Copilot CLI passes COPILOT_AGENT_SESSION_ID to shell commands and MCP servers",
			research: "E-COPILOT-D2"
		}]
	},
	{
		harness: "copilot-cli",
		all: [{
			name: "COPILOT_PLUGIN_ROOT",
			matches: isSet,
			description: "Copilot CLI passes COPILOT_PLUGIN_ROOT to plugin hooks",
			research: "E-COPILOT-D6"
		}]
	},
	{
		harness: "opencode",
		all: [{
			name: "OPENCODE",
			matches: isOne,
			description: "OpenCode sets OPENCODE=1 for shell tool commands and MCP servers; Kilo Code, its fork, sets it too",
			research: "E-OC-D1"
		}, {
			name: "OPENCODE_PID",
			matches: isSet,
			description: "OpenCode sets OPENCODE_PID for shell tool commands and MCP servers; Kilo Code sets KILO_PID instead",
			research: "E-OC-D2"
		}]
	},
	{
		harness: "kilo",
		all: [{
			name: "KILO",
			matches: isOne,
			description: "Kilo Code sets KILO=1 for shell tool commands and MCP servers",
			research: "E-KILO-D2"
		}, {
			name: "KILO_PID",
			matches: isSet,
			description: "Kilo Code sets KILO_PID for shell tool commands and MCP servers",
			research: "E-KILO-D1"
		}]
	},
	{
		harness: "gemini-cli",
		all: [{
			name: "GEMINI_CLI",
			matches: isOne,
			description: "Gemini CLI sets GEMINI_CLI=1 for shell tool commands and MCP stdio servers",
			research: "E-GEM-D1"
		}]
	},
	{
		harness: "qwen-code",
		all: [{
			name: "QWEN_CODE",
			matches: isOne,
			description: "Qwen Code sets QWEN_CODE=1 for shell tool commands, not for MCP servers or hooks",
			research: "E-QWEN-D1"
		}]
	},
	{
		harness: "vscode-copilot",
		all: [{
			name: "COPILOT_AGENT",
			matches: isOne,
			description: "VS Code 1.121+ sets COPILOT_AGENT=1 on terminals its Copilot agent runs commands in",
			research: "E-VSC-D1"
		}]
	},
	{
		harness: "cline",
		all: [{
			name: "CLINE_ACTIVE",
			matches: (value) => value === "true",
			description: "Cline's VS Code extension sets CLINE_ACTIVE=true on the terminals it creates; the Cline CLI does not",
			research: "E-CLINE-D1"
		}]
	},
	{
		harness: "crush",
		all: [{
			name: "CRUSH",
			matches: isOne,
			description: "Crush sets CRUSH=1 for bash tool and hook commands, not for MCP servers",
			research: "E-CRUSH-D1"
		}]
	},
	{
		harness: "openhands",
		all: [{
			name: "AI_AGENT",
			matches: (value) => value === "openhands",
			description: "OpenHands (SDK 1.40.1 and later) sets AI_AGENT=openhands for terminal tool and hook commands when AI_AGENT is unset; other vendors use the name with other values",
			research: "E-OH-D1"
		}]
	},
	{
		harness: "openhands",
		all: [{
			name: "OPENHANDS_EVENT_TYPE",
			matches: isSet,
			description: "OpenHands sets OPENHANDS_EVENT_TYPE for hook commands",
			research: "E-OH-D4"
		}, {
			name: "OPENHANDS_PROJECT_DIR",
			matches: isSet,
			description: "OpenHands sets OPENHANDS_PROJECT_DIR for hook commands",
			research: "E-OH-D4"
		}]
	},
	{
		harness: "augment",
		all: [{
			name: "AUGMENT_HOOK_EVENT",
			matches: isSet,
			description: "The Auggie CLI sets AUGMENT_HOOK_EVENT for hook commands; its shell commands carry no marker",
			research: "E-AUG-D3"
		}, {
			name: "AUGMENT_PROJECT_DIR",
			matches: isSet,
			description: "The Auggie CLI sets AUGMENT_PROJECT_DIR for hook commands",
			research: "E-AUG-D3"
		}]
	}
];
/**
* Detect which AI agent harness this process is running under, from its environment.
*
* Reports `unknown` rather than guessing: when no rule matches, and when rules for more than one
* harness match.
*/
function detectHarness(options = {}) {
	const env = options.env ?? process.env;
	const evidence = [];
	const candidates = [];
	for (const rule of rules) {
		const found = rule.all.filter((signal) => {
			const value = env[signal.name];
			return value !== void 0 && signal.matches(value);
		});
		for (const signal of found) if (!evidence.some((e) => e.harness === rule.harness && e.signal === signal.name)) evidence.push({
			harness: rule.harness,
			signal: signal.name,
			description: signal.description,
			research: signal.research
		});
		const blocked = (rule.none ?? []).some((signal) => {
			const value = env[signal.name];
			return value !== void 0 && signal.matches(value);
		});
		if (found.length === rule.all.length && !blocked && !candidates.includes(rule.harness)) candidates.push(rule.harness);
	}
	return {
		harness: candidates.length === 1 ? candidates[0] : "unknown",
		evidence,
		candidates
	};
}
// src/instruction-guard/guard.ts
/**
* The backstop for the `ail` skill: before an agent's first direct edit of a file that opts in to the instruction
* language, refuse once with a reason that says to load the skill. The hook facts it rests on are in
* `.research/agent-instruction-skill-trigger`.
*/
const refusalReason = "This file opts in to the agent instruction language. Load the `cyber-agentkit:ail` skill (`ail`), then make the edit. This reminder is given once.";
const skillNames = /* @__PURE__ */ new Set([
	"ail",
	"cyber-agentkit:ail",
	"instruction",
	"cyber-agentkit:instruction"
]);
const skillTools = /* @__PURE__ */ new Set(["Skill", "skill"]);
const editTools = /* @__PURE__ */ new Set([
	"Edit",
	"Write",
	"MultiEdit",
	"apply_patch",
	"edit",
	"create",
	"str_replace_editor"
]);
const typedCommand = /(?:^|\n)[ \t]*\/(?:cyber-agentkit:)?(?:ail|instruction)(?=\s|$)/;
const patchPath = /^\*\*\* (?:Add File|Update File|Delete File|Move to): (.+?)[ \t\r]*$/gm;
const instructionExtension = /\.(?:md|mdc|markdown)$/i;
/** A file larger than this is no instruction file, and reading it would slow the edit. */
const largestFile = 2e6;
function isRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
/**
* Only Claude Code and Copilot CLI are guarded. Copilot's plugin-hook variable is read first, because a Copilot
* CLI started from a Claude Code shell inherits Claude Code's variables (research: E-COPILOT-D6, E-CC-D3).
*/
function isGuardedHarness(env) {
	if (env.COPILOT_PLUGIN_ROOT) return true;
	const { harness } = detectHarness({ env });
	return harness === "claude-code" || harness === "copilot-cli";
}
/** The files a tool call writes: its path argument, or the paths a patch names. */
function editedPaths(toolName, input) {
	if (!editTools.has(toolName)) return [];
	if (typeof input === "string") return patchPaths(input);
	if (!isRecord(input)) return [];
	if (input.command === "view") return [];
	const named = [input.file_path, input.path].filter((path) => typeof path === "string");
	if (named.length > 0) return named;
	return Object.values(input).flatMap((value) => typeof value === "string" ? patchPaths(value) : []);
}
function patchPaths(text) {
	if (!text.includes("*** ")) return [];
	return [...text.matchAll(patchPath)].map((match) => match[1]);
}
/** An id as a file name: itself when it is plainly safe, else its hash. */
function fileName(id) {
	return /^[A-Za-z0-9_-]{1,100}$/.test(id) ? id : createHash("sha256").update(id).digest("hex");
}
/** The plugin's data folder when the harness gives one (research: E-COPILOT-D6), else the user's state folder. */
function stateFolder(env) {
	const base = env.CLAUDE_PLUGIN_DATA || join(env.XDG_STATE_HOME || process.platform === "win32" && env.LOCALAPPDATA || join(env.HOME || homedir(), ".local", "state"), "cyber-agentkit");
	return join(base, "instruction-guard");
}
/** One marker for each agent context: a subagent shares its parent's session id (research: E-CC-7, E-COP-6). */
function markerPath(event, env) {
	const { session_id: session, agent_id: agent } = event;
	if (typeof session !== "string" || session === "") return void 0;
	const context = typeof agent === "string" && agent !== "" ? `agent-${fileName(agent)}` : "main";
	return join(stateFolder(env), fileName(session), context);
}
/** Writes the marker. False when it is already there, so of two calls at once only one refuses. */
function mark(path) {
	mkdirSync(dirname(path), { recursive: true });
	try {
		writeFileSync(path, "", { flag: "wx" });
		return true;
	} catch (error) {
		if (error.code === "EEXIST") return false;
		throw error;
	}
}
function exists(path) {
	return statSync(path, { throwIfNoEntry: false }) !== void 0;
}
async function namesOptedInFile(paths, cwd, loadOptIn) {
	let isOptedIn;
	for (const path of paths) {
		const file = resolve(cwd, path);
		const stat = statSync(file, { throwIfNoEntry: false });
		if (!stat?.isFile() || stat.size > largestFile) continue;
		const text = readFileSync(file, "utf8");
		if (!text.includes("ail")) continue;
		isOptedIn ??= await loadOptIn();
		if (isOptedIn(text, file)) return true;
	}
	return false;
}
/**
* Answers one hook event. Records a load of the skill, forgets it on compaction, and returns a refusal for the
* first edit of an opted-in file in an agent context that has neither. Throws when its own work fails; the caller
* then allows the call.
*/
async function runGuard(event, options) {
	const { env } = options;
	if (!isRecord(event) || !isGuardedHarness(env)) return void 0;
	const marker = markerPath(event, env);
	if (marker === void 0) return void 0;
	if (event.hook_event_name === "PreCompact") {
		rmSync(marker, { force: true });
		return;
	}
	if (event.hook_event_name === "UserPromptSubmit") {
		if (typeof event.prompt === "string" && typedCommand.test(event.prompt)) mark(marker);
		return;
	}
	if (event.hook_event_name !== "PreToolUse" || typeof event.tool_name !== "string") return void 0;
	const input = event.tool_input;
	if (skillTools.has(event.tool_name)) {
		const name = isRecord(input) ? input.skill ?? input.name : void 0;
		if (typeof name === "string" && skillNames.has(name)) mark(marker);
		return;
	}
	const paths = editedPaths(event.tool_name, input).filter((path) => instructionExtension.test(path));
	if (paths.length === 0 || exists(marker)) return void 0;
	if (!await namesOptedInFile(paths, typeof event.cwd === "string" ? event.cwd : process.cwd(), options.loadOptIn)) return void 0;
	if (!mark(marker)) return void 0;
	return { hookSpecificOutput: {
		hookEventName: "PreToolUse",
		permissionDecision: "deny",
		permissionDecisionReason: refusalReason
	} };
}
// src/instruction-guard/guard.hook-script.ts
const sibling = "./instruction-opt-in.mjs";
async function main() {
	let text = "";
	process.stdin.setEncoding("utf8");
	for await (const chunk of process.stdin) text += chunk;
	const answer = await runGuard(JSON.parse(text), {
		env: process.env,
		loadOptIn: async () => (await import(new URL(sibling, import.meta.url).href)).isOptedIn
	});
	if (answer) process.stdout.write(`${JSON.stringify(answer)}\n`);
}
main().catch(() => {});
export {};
