import { execFile } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promptfooPackages } from './promptfoo-config.js'
import { isolatedEnvSource } from './promptfoo-provider-source.js'
import type { SkillTestHarness } from './skill-test-harness.js'

/**
 * The models a harness says each name passed to it stands for (#567): an alias such as `sonnet`, or `default`, by the
 * model ID it runs on now. A name it does not list is left out. `problem` says why it could not be asked.
 */
export type ModelResolve = (
	harness: SkillTestHarness,
	names: readonly string[],
) => Promise<{ models: Record<string, string> } | { problem: string }>

/** One row of the model list a harness answers at session start: the name it takes and the model ID it resolves to. */
export type ListedModel = { value?: unknown; resolvedModel?: unknown }

/**
 * The model ID each name stands for in a harness's model list: the row the name selects, by its value or its own
 * resolved ID. A name no row lists is left out, so its key keeps the name.
 */
export function modelsNamed(listed: readonly ListedModel[], names: readonly string[]): Record<string, string> {
	const found: Record<string, string> = {}
	for (const name of names) {
		const row = listed.find((item) => item.value === name) ?? listed.find((item) => item.resolvedModel === name)
		if (typeof row?.resolvedModel === 'string' && row.resolvedModel) found[name] = row.resolvedModel
	}
	return found
}

/**
 * The probe `resolveModels` runs through the same npx install as a run, with the run's login and an empty config
 * folder (`isolatedEnv`): it starts an Agent SDK session that is never sent a prompt, reads the model list the
 * session's `initialize` answers (each row's `resolvedModel`, the model ID its name runs on), and closes it. No model is
 * called. It prints `{ models }`, or `{ problem }`; a
 * session not started within the milliseconds its second argument gives is a problem.
 *
 * The home folder is made beside the probe, in the folder `resolveModels` deletes. The probe starts the session's
 * process itself, so it can wait for it to exit before deleting the home: Claude Code writes its config after it is
 * told to close, which would make a folder deleted earlier again (E-CC-H20, #911). A process still running 10 seconds
 * later is killed.
 */
export const modelProbeSource = String.raw`import { spawn } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

${isolatedEnvSource}

const isolation = JSON.parse(process.argv[2])
const home = fs.mkdtempSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'home-'))
let child
let session
let limit
const spawnClaudeCodeProcess = ({ command, args, cwd, env, signal }) => {
  child = spawn(command, args, { cwd, env, signal, stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true })
  return child
}
const exited = () => new Promise((done) => {
  if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return done()
  const force = setTimeout(() => child.kill('SIGKILL'), 10000)
  child.once('exit', () => { clearTimeout(force); done() })
})
try {
  const bin = (process.env.PATH ?? '').split(path.delimiter).find((dir) => fs.existsSync(path.join(dir, 'promptfoo')))
  if (!bin) throw new Error('the npx install holds no promptfoo')
  const req = createRequire(fs.realpathSync(path.join(bin, 'promptfoo')))
  const { query } = await import(pathToFileURL(req.resolve('@anthropic-ai/claude-agent-sdk')).href)
  const never = (async function* () { await new Promise(() => {}) })()
  session = query({ prompt: never, options: { cwd: home, settingSources: [], env: { ...process.env, ...isolatedEnv(isolation, home) }, spawnClaudeCodeProcess } })
  const ms = Number(process.argv[3])
  const late = new Promise((_, fail) => { limit = setTimeout(() => fail(new Error('the session did not start in ' + ms / 1000 + ' seconds')), ms) })
  const started = await Promise.race([session.initializationResult(), late])
  console.log(JSON.stringify({ models: (started.models ?? []).map((row) => ({ value: row.value, resolvedModel: row.resolvedModel })) }))
} catch (error) {
  console.log(JSON.stringify({ problem: String(error?.message ?? error).split('\n')[0] }))
} finally {
  clearTimeout(limit)
  try { session?.close?.() } catch {}
  await exited()
  try { fs.rmSync(home, { recursive: true, force: true }) } catch {}
}
process.exit(0)
`

/**
 * Asks the harness which model each name stands for (#567). Claude Code answers at session start, before any model
 * call (E-CC-H17), so the probe spends nothing. A harness that reports no model, as Codex's events do not (E-CODEX-H9), answers none, and its
 * runs are recorded by the name passed.
 */
export function modelResolver(startLimitMs = 60_000): ModelResolve {
	return (harness, names) =>
		new Promise((done) => {
			if (harness.id !== 'claude-code' || !names.length) return done({ models: {} })
			const folder = mkdtempSync(join(tmpdir(), 'skill-test-probe-'))
			writeFileSync(join(folder, 'probe.mjs'), modelProbeSource)
			const args = ['-y', ...promptfooPackages.flatMap((name) => ['-p', name]), 'node', 'probe.mjs']
			args.push(JSON.stringify(harness.isolation), String(startLimitMs))
			execFile(
				process.platform === 'win32' ? 'npx.cmd' : 'npx',
				args,
				{ cwd: folder, timeout: 120_000, maxBuffer: 16 * 1024 * 1024 },
				(error, stdout) => {
					try {
						rmSync(folder, { recursive: true, force: true })
					} catch (failed) {
						process.stderr.write(`warning: could not delete ${folder}: ${(failed as Error).message}\n`)
					}
					const line = stdout.trim().split('\n').pop() ?? ''
					try {
						const answer = JSON.parse(line) as { models?: ListedModel[]; problem?: string }
						if (Array.isArray(answer.models)) return done({ models: modelsNamed(answer.models, names) })
						if (answer.problem) return done({ problem: answer.problem })
					} catch {}
					done({ problem: error?.message.split('\n')[0] ?? 'the probe printed no model list' })
				},
			)
		})
}

export const resolveModels: ModelResolve = modelResolver()
