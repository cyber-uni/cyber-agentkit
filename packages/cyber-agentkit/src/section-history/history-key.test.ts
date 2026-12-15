import { describe, expect, it } from 'vitest'
import { historyKey, isSectionIdPath } from './history-key.js'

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
	it('E4: the id-path rule: no empty, dot or dotdot segment, no whitespace, backslash or colon (R39)', () => {
		for (const ok of ['a', 'a/b', 'commits/refs.v2']) expect(isSectionIdPath(ok)).toBe(true)
		for (const bad of ['', 'a//b', '../a', './a', 'a b', 'a:b', 'a\\b', '/a', 'a/'])
			expect(isSectionIdPath(bad)).toBe(false)
	})
})
