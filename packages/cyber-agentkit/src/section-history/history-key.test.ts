import { describe, expect, it } from 'vitest'
import { historyKey } from './history-key.js'

describe('history key', () => {
	it('E1: is the plugin name, a colon, and the id path', () => {
		expect(historyKey('plugin', 'commits/refs')).toBe('plugin:commits/refs')
	})
	it('E2: differs between two plugins with the same id path', () => {
		expect(historyKey('a', 'x')).not.toBe(historyKey('b', 'x'))
	})
	it('E3: differs for a renamed id', () => {
		expect(historyKey('a', 'old')).not.toBe(historyKey('a', 'new'))
	})
})
