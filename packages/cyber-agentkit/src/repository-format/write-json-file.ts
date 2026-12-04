import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import { editorconfigIndent } from './editorconfig-indent.js'
import { findFormatterConfig, formatInPlace, type RepositoryFormatter } from './repository-formatter.js'

export type { RepositoryFormatter } from './repository-formatter.js'

export interface WriteJsonFileOptions {
	/**
	 * Called with each warning: the formatter is configured but not installed, or it could not format the file.
	 * By default each one is printed to stderr with `console.warn`.
	 */
	onWarning?: ((message: string) => void) | undefined
}

export interface JsonFileWrite {
	/** The absolute path of the file written. */
	path: string
	/**
	 * The formatter the repository configures for the file and that ran on it, or `undefined` when none is configured,
	 * it is not installed, or it failed. A file the formatter's configuration excludes is left as written before it ran.
	 */
	formatter: RepositoryFormatter | undefined
	/** The warnings `onWarning` received. */
	warnings: string[]
}

/**
 * Writes `value` as JSON to `path` the way the repository's own formatter would, so the file passes its format check
 * as written. It writes `value` with the indentation `.editorconfig` gives the file, else tabs, ending with a newline.
 * Then, when Biome, Prettier, or dprint is configured for the file, it runs that formatter on the file in place, which
 * applies the repository's settings and leaves a file its configuration excludes as written.
 *
 * It never fails for the formatter: when the formatter is configured but not installed, or errors, the file keeps the
 * text written before it ran, and a warning says so. It creates the file's folder when missing, and throws only when
 * `value` has no JSON form or the file cannot be written.
 */
export function writeJsonFile(path: string, value: unknown, options: WriteJsonFileOptions = {}): JsonFileWrite {
	const absolute = resolve(path)
	const warnings: string[] = []
	const warn = (message: string) => {
		warnings.push(message)
		;(options.onWarning ?? ((text: string) => console.warn(`warning: ${text}`)))(message)
	}
	const json = JSON.stringify(value, null, editorconfigIndent(absolute) ?? '\t') as string | undefined
	if (json === undefined) throw new TypeError(`${absolute}: the value has no JSON form`)
	const text = `${json}\n`
	mkdirSync(dirname(absolute), { recursive: true })
	writeFileSync(absolute, text)
	const config = findFormatterConfig(absolute)
	if (!config) return { path: absolute, formatter: undefined, warnings }
	const outcome = formatInPlace(config, absolute)
	if (outcome.status === 'formatted') return { path: absolute, formatter: config.formatter, warnings }
	if (outcome.status === 'not-installed')
		warn(`${config.file} configures ${config.formatter}, which is not installed; ${absolute} is written unformatted`)
	else {
		writeFileSync(absolute, text)
		warn(`${config.formatter} could not format ${absolute} (${outcome.message}); it is written unformatted`)
	}
	return { path: absolute, formatter: undefined, warnings }
}
