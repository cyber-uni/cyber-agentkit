import { describe, expect, it } from 'vitest'
import { isMarketplaceSource, sameSource } from './marketplace-source.js'

describe('a typed marketplace source', () => {
	it.each([
		'acme/agent-plugins',
		'https://git.example.com/team/marketplace.git',
		'https://git.example.com:8443/team/marketplace',
		'git@git.example.com:team/marketplace.git',
	])('takes %s', (source) => {
		expect(isMarketplaceSource(source)).toBe(true)
	})

	it.each([
		'',
		'acme',
		'acme/..',
		'--upload-pack=x/y',
		'ext::sh -c id',
		'acme/repo; rm -rf ~',
		'acme/repo && id',
		'$(id)/repo',
		'`id`/repo',
		'https://git.example.com/a.git|id',
		'https://git.example.com/%PATH%',
		'https://user:token@git.example.com/a.git',
		'http://git.example.com/a.git',
		'git@-oProxyCommand=id:a.git',
		'-oProxyCommand=id@host:a.git',
		'git@host:-a',
		'file:///etc',
		'./local',
		'acme/repo\nid',
	])('refuses %j', (source) => {
		expect(isMarketplaceSource(source)).toBe(false)
	})

	it('knows the forms of one GitHub repository as one', () => {
		for (const other of [
			'https://github.com/cyber-uni/marketplace.git',
			'git@github.com:cyber-uni/marketplace.git',
			'https://github.com/Cyber-Uni/Marketplace',
		]) {
			expect(sameSource('cyber-uni/marketplace', other)).toBe(true)
		}
		expect(sameSource('cyber-uni/marketplace', 'https://git.example.com/cyber-uni/marketplace.git')).toBe(false)
	})
})
