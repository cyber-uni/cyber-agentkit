import { readFileSync } from 'node:fs'

export function health() {
	const version = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim()
	return { status: 'ok', version }
}
