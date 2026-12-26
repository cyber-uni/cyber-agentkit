const entries = new Map()

export function cached(key, load) {
	if (!entries.has(key)) entries.set(key, load())
	return entries.get(key)
}

export function invalidate(key) {
	entries.delete(key)
}
