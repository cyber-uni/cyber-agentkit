import { cached, invalidate } from './cache.js'

const prices = new Map([['tea-01', 4]])

export function setPrice(sku, price) {
	prices.set(sku, price)
	invalidate(sku.trim().toUpperCase())
}

export function quote(sku) {
	return cached(sku, () => prices.get(sku))
}
