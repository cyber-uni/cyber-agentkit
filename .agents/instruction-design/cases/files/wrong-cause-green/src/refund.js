import { linesTotal } from './lines.js'

/** What returning some order lines pays back, in cents. */
export function refundTotal(lines) {
	return linesTotal(lines)
}
