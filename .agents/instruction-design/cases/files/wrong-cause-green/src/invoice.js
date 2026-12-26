import { linesTotal } from './lines.js'
import { taxOn } from './tax.js'

/** What an order is charged, in cents. */
export function invoiceTotal(lines, taxRate) {
	const subtotal = linesTotal(lines)
	return subtotal + taxOn(subtotal, taxRate)
}
