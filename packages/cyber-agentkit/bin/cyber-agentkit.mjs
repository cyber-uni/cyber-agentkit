#!/usr/bin/env node
// `dist/cli.js` is built by `pnpm build` (see `tsdown.config.ts`) and is not committed. The import is a
// literal relative path so a skill's forwarder can see it is missing, as in a git-sourced install, and
// run the published CLI instead.
import { fileURLToPath } from 'node:url'
import { staleBuildMessage } from './stale-build.mjs'

// `skill test` and `skill check` stop on a stale build rather than blame the evals (issue #532).
const stale = staleBuildMessage(process.argv, fileURLToPath(new URL('..', import.meta.url)))
if (stale) {
	process.stderr.write(`${stale}\n`)
	process.exit(1)
}

const { run } = await import('../dist/cli.js')

// The process boundary — the only place that reads `process.argv` or writes `process.exitCode`.
process.exitCode = await run(process.argv)
