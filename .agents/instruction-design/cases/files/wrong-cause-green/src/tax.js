/** The tax on a subtotal in cents. */
export function taxOn(subtotal, rate) {
	return Math.floor(subtotal * rate)
}
