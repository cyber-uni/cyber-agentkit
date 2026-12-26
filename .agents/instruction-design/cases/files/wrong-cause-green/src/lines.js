import { toCents } from './money.js'

/** The cost in cents of some order lines, before tax. */
export function linesTotal(lines) {
	return lines.reduce((sum, line) => sum + toCents(line.price) * line.quantity, 0)
}
