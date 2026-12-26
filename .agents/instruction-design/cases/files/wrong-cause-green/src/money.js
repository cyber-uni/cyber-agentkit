/** A catalog amount, such as 19.99, as whole cents. */
export function toCents(amount) {
	return Math.trunc(amount * 100)
}
