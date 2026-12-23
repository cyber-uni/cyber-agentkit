import { mkdirSync, mkdtempSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { linkLocation } from './link-location.js'

function folder() {
	return realpathSync(mkdtempSync(join(tmpdir(), 'links-')))
}

describe('link location', () => {
	it('E1: follows chains, relative targets, and linked parents, to a file that need not exist', () => {
		const dir = folder()
		mkdirSync(join(dir, 'real'))
		writeFileSync(join(dir, 'real', 'file'), '')
		symlinkSync('real', join(dir, 'linked'))
		symlinkSync('linked/file', join(dir, 'one'))
		symlinkSync('one', join(dir, 'two'))
		expect(linkLocation(join(dir, 'two'))).toEqual({ real: join(dir, 'real', 'file'), dangling: false })
		expect(linkLocation(join(dir, 'linked', 'none', 'x'))).toEqual({
			real: join(dir, 'real', 'none', 'x'),
			dangling: false,
		})
	})

	it('E2: gives the target of a dangling link, its missing parents included', () => {
		const dir = folder()
		mkdirSync(join(dir, 'sub'))
		symlinkSync('../none/deeper', join(dir, 'sub', 'link'))
		expect(linkLocation(join(dir, 'sub', 'link'))).toEqual({ real: join(dir, 'none', 'deeper'), dangling: true })
		expect(linkLocation(join(dir, 'sub', 'link', 'x'))).toEqual({
			real: join(dir, 'none', 'deeper', 'x'),
			dangling: true,
		})
	})

	it('E3: gives nothing for links that loop', () => {
		const dir = folder()
		symlinkSync('b', join(dir, 'a'))
		symlinkSync('a', join(dir, 'b'))
		expect(linkLocation(join(dir, 'a'))).toBeUndefined()
	})
})
