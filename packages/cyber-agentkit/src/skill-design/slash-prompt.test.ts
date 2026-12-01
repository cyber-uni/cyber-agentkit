import { describe, expect, it } from 'vitest'
import { slashCommandOf, slashCommandPattern, slashNamesSkill } from './slash-prompt.js'

describe('slashCommandOf (#437)', () => {
	it('answers the command a prompt types, bare or namespaced, with or without arguments', () => {
		expect(slashCommandOf('/hone')).toBe('hone')
		expect(slashCommandOf('  /probe:hone the draft')).toBe('probe:hone')
	})

	it('answers nothing for a prompt that is no slash command', () => {
		expect(slashCommandOf('use hone')).toBeUndefined()
		expect(slashCommandOf('/tmp/notes.md is wrong')).toBeUndefined()
	})
})

describe('slashNamesSkill (#437)', () => {
	it('is true for the skill typed bare or under any plugin, and false for another command', () => {
		expect(slashNamesSkill('/hone', 'hone')).toBe(true)
		expect(slashNamesSkill('/probe:hone now', 'hone')).toBe(true)
		expect(slashNamesSkill('/honest', 'hone')).toBe(false)
		expect(slashNamesSkill('hone this', 'hone')).toBe(false)
	})
})

describe('slashCommandPattern (#437)', () => {
	it('matches a bare command under any plugin, and a namespaced one only as typed', () => {
		const bare = new RegExp(`^${slashCommandPattern('hone')}$`)
		expect(bare.test('hone') && bare.test('probe:hone')).toBe(true)
		const namespaced = new RegExp(`^${slashCommandPattern('probe:hone')}$`)
		expect(namespaced.test('probe:hone')).toBe(true)
		expect(namespaced.test('other:hone')).toBe(false)
	})
})
