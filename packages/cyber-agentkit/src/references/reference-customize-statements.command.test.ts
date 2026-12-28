import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
	customize,
	errors,
	fakeHome,
	json,
	load,
	plugins,
	readSansNotice,
	repo,
	stdout,
	write,
	written,
} from './reference-command.fixtures.js'
import { printOf } from './reference-statements.js'

const ail = '<!-- ail 1.0 -->\n\n'
const statements = '- **R1** Test.\n- **R2** Email.\n- **R3** No Friday.\n'
const guide = `${ail}## Release\n\n${statements}\n## After\n\n- **A1** Rest.\n`
const house = `${ail}## Release\n\n- **H1** Ours.\n`
const file = (root: string) => join(root, '.agents/references/name.md')
const picked = (list: string) => `---\nmetadata:\n  ail: "1.0"\n  ail.extends: ${list}\n---\n`
const steps = (root: string, text: string) => write(root, 'steps.yml', text)

describe('customize writes picks as a laid-over list (statement-override R285, R288, UC40)', () => {
	it('R285: a new file over a guide that has opted in holds the list, each pick with its merge operation', async () => {
		const root = repo()
		plugins(root, { a: { name: guide }, b: { name: house } })

		expect(await customize('name', { root, extends: ['a', 'b:combine'], format: 'json' })).toBe(0)
		expect(readSansNotice(file(root))).toBe(picked('ref:a/name, [combine, ref:b/name]'))
		expect(json()).toMatchObject({ list: 'ref:a/name, [combine, ref:b/name]', status: 'found', stack: ['a', 'b'] })
		stdout.mockClear()
		expect(await load(['name'], { root })).toBe(0)
		expect(written()).toContain(statements)
		expect(written()).toContain('**H1** Ours.')
	})

	it('R285: no-base stands where the pick asks for it, and a section is taken by its address', async () => {
		const root = repo()
		plugins(root, { a: { name: guide }, b: { name: `---\nextends: [a]\n---\n\n${house}` } })
		const text = '- b: { merge: combine, extends: [] }\n- a: { sections: [After, { Release: replace }] }\n'

		expect(await customize('name', { root, 'extends-file': steps(root, text) })).toBe(0)
		expect(readSansNotice(file(root))).toContain(
			'ail.extends: "[combine, [no-base, ref:b/name]], ref:a/name#after, [replace, ref:a/name#release]"',
		)
	})

	it('R285: a guide that has not opted in, and a file that has not, take the front matter extends', async () => {
		const root = repo()
		plugins(root, { a: { name: '## Create\n\na\n' }, b: { name: house } })
		expect(await customize('name', { root, extends: ['a'] })).toBe(0)
		expect(readSansNotice(file(root))).toBe('---\nextends: [a]\ndeclined: [b]\n---\n')
		expect(await customize('name', { root, extends: ['b'] })).toBe(0)
		expect(readSansNotice(file(root))).toBe('---\nextends: [b]\ndeclined: [a]\n---\n')
	})

	it('R269, reference/write R114: a plugin the picks leave out is recorded as declined beside the list, so a load is quiet', async () => {
		const root = repo()
		plugins(root, { a: { name: guide }, b: { name: house } })
		expect(await customize('name', { root, extends: ['a'] })).toBe(0)
		expect(readSansNotice(file(root))).toContain('ail.extends: ref:a/name')
		expect(readSansNotice(file(root))).toContain('declined: [b]\n')
		stdout.mockClear()
		expect(await load(['name'], { root })).toBe(0)
		expect(written()).toBe(guide)
		expect(errors()).toBe('')
	})

	it('R285: a file that opts in by a comment holds the list there, by the short key it declares', async () => {
		const root = repo()
		plugins(root, { a: { name: guide }, b: { name: house } })
		const text = '<!-- ail 1.0; imports.base: ref:a/name -->\n\n## Release\n\n- **AC1** See [base#R1].\n'
		write(root, '.agents/references/name.md', `---\nextends: [b]\n---\n\n${text}`)

		expect(await customize('name', { root, extends: ['a', 'b'] })).toBe(0)
		expect(readSansNotice(file(root))).toContain(
			'<!-- ail 1.0; imports.base: ref:a/name; extends: base, ref:b/name -->\n\n## Release',
		)
		expect(readSansNotice(file(root))).not.toContain('extends: [')
		expect(await customize('name', { root, extends: ['b'] })).toBe(0)
		expect(readSansNotice(file(root))).toContain('imports.base: ref:a/name; extends: ref:b/name -->')
	})

	it.each([
		['a list of its own to build on (R288)', '- b: { extends: [a] }\n', 'extends:\n  - b:'],
		['a file twice (R270)', '- a\n- a: { sections: [After] }\n', 'extends:\n  - a\n  - a:'],
	])('R285, R288: a pick a list has no form for goes in the front matter: %s', async (_, text, expected) => {
		const root = repo()
		plugins(root, { a: { name: guide }, b: { name: house } })
		write(root, '.agents/references/name.md', `${picked('ref:a/name')}\n## Mine\n\nm\n`)

		expect(await customize('name', { root, 'extends-file': steps(root, text) })).toBe(0)
		expect(readSansNotice(file(root))).toContain(expected)
		expect(readSansNotice(file(root))).not.toContain('ail.extends')
		expect(readSansNotice(file(root))).toContain('ail: "1.0"')
	})

	it('R285: --extends none removes the list, and the file when nothing else is left', async () => {
		const root = repo()
		plugins(root, { a: { name: guide } })
		for (const text of [picked('ref:a/name'), '<!-- ail 1.0; extends: ref:a/name -->\n']) {
			write(root, '.agents/references/name.md', text)
			expect(await customize('name', { root, extends: ['none'] })).toBe(0)
			expect(existsSync(file(root))).toBe(false)
		}
		write(root, '.agents/references/name.md', '<!-- ail 1.0; extends: ref:a/name -->\n\n## Mine\n\nm\n')
		expect(await customize('name', { root, extends: ['none'] })).toBe(0)
		expect(readSansNotice(file(root))).toBe(`${ail}## Mine\n\nm\n`)
	})

	it('R285: setting and removing the list leaves every other byte of a hand-written front matter', async () => {
		const root = repo()
		plugins(root, { a: { name: guide } })
		const front = (list: string) =>
			`---\n# Ours.\ntitle: 'Release' # quoted\nmetadata:\n  # The language.\n  ail: "1.0"\n${list}  # Kept for the site.\n  other: 1.0 # a version\n  owners: [ops, "web"]\n  nested:\n    at: 0x10\nlast: 2.50\n---\n\n## Mine\n\nm\n`
		// What the command itself records beside the picks.
		const withoutOwn = (text: string) => text.replace(/^(?:declined|notice): .*\n/gm, '')
		const list = '  ail.extends: ref:b/name # ours\n'
		write(root, '.agents/references/name.md', front(list))

		expect(await customize('name', { root, extends: ['a'] })).toBe(0)
		expect(withoutOwn(readSansNotice(file(root)))).toBe(front(list.replace('ref:b', 'ref:a')))
		expect(await customize('name', { root, extends: ['none'] })).toBe(0)
		expect(withoutOwn(readSansNotice(file(root)))).toBe(front(''))
		expect(await customize('name', { root, extends: ['a'] })).toBe(0)
		const added = withoutOwn(readSansNotice(file(root)))
		expect(added).toContain('  ail.extends: ref:a/name\n')
		expect(added.replace('  ail.extends: ref:a/name\n', '')).toBe(front(''))
	})

	it('reference/write R114: a step that names another file of a plugin does not place its file of the name (K35)', async () => {
		const root = repo()
		plugins(root, {
			a: { name: guide, strict: '<!-- ail 1.0; extends: ref:b/name -->\n\n## Strict\n\n- **S1** s\n' },
			b: { name: house },
			c: { name: house },
		})
		expect(
			await customize('name', {
				root,
				'extends-file': steps(root, '- a/strict: { extends: [b/name] }\n'),
				format: 'json',
			}),
		).toBe(0)
		expect(json()).toMatchObject({ stack: ['b', 'a/strict'] })
		expect(readSansNotice(file(root))).toContain('declined: [a, c]\n')
	})
})

describe('customize records what an override was written over (statement-override R276, R286, UC41)', () => {
	const generate = async (body: string, args: Record<string, unknown> = {}) => {
		const root = repo()
		plugins(root, { a: { name: guide } })
		const request = write(root, 'request.md', 'Change it.\n')
		expect(await customize('name', { root, request, body: write(root, 'body.md', body), ...args })).toBe(0)
		return { root, text: readSansNotice(file(root)) }
	}

	it('R276: each statement it replaces says so, and one it adds does not', async () => {
		const { root, text } = await generate(
			`${ail}## Release\n\n- **R2** (decided) Post.\n  <!-- ail from: us -->\n- **R3** Any day.\n- **AC1** Page.\n`,
		)
		expect(text).toContain(`- **R2** (decided) Post.\n  <!-- ail from: us; over: ${printOf('- **R2** Email.')} -->\n`)
		expect(text).toContain(
			`- **R3** Any day.\n  <!-- ail over: ${printOf('- **R3** No Friday.')} -->\n- **AC1** Page.\n`,
		)
		expect(await load(['name'], { root })).toBe(0)
		expect(written()).not.toContain('over:')
	})

	it('R276: it corrects a value the body holds, and marks the right one of two sections that share an ID', async () => {
		const root = repo()
		plugins(root, { a: { name: `${ail}## One\n\n- **R1** First.\n\n## Two\n\n- **R1** Second.\n` } })
		const body = `${ail}## Two\n\n- **R1** Mine.\n  <!-- ail over: 00000000 -->\n\n## One\n\n- **R1** Also mine.\n`
		const request = write(root, 'request.md', 'Change it.\n')
		expect(await customize('name', { root, request, body: write(root, 'body.md', body) })).toBe(0)
		const text = readSansNotice(file(root))
		expect(text).toContain(`Mine.\n  <!-- ail over: ${printOf('- **R1** Second.')} -->`)
		expect(text).toContain(`Also mine.\n  <!-- ail over: ${printOf('- **R1** First.')} -->`)
	})

	it('R276, R278: it records the author’s text, not what a user file made of it', async () => {
		const root = repo()
		plugins(root, { a: { name: guide } })
		write(fakeHome.value, '.agents/references/name.md', `${ail}## Release\n\n- **R3** Weekdays.\n`)
		const request = write(root, 'request.md', 'Change it.\n')
		const body = write(root, 'body.md', `${ail}## Release\n\n- **R3** Any day.\n`)
		expect(await customize('name', { root, request, body })).toBe(0)
		expect(readSansNotice(file(root))).toContain(`<!-- ail over: ${printOf('- **R3** No Friday.')} -->`)
		stdout.mockClear()
		expect(await load(['name'], { root })).toBe(0)
		expect(written()).toContain('Any day.')
		expect(errors()).not.toContain('statement-changed')
	})

	it('R286: a removal says so too, with a value for each ID', async () => {
		const { text } = await generate(`${ail}## Release\n\n<!-- ail remove: #{R1, R3} -->\n`)
		expect(text).toContain(
			`<!-- ail remove: #{R1, R3}; over: ${printOf('- **R1** Test.')}, ${printOf('- **R3** No Friday.')} -->`,
		)
	})

	it('R286: a statement lost with the whole text of a section has no record', async () => {
		const { text } = await generate(`${ail}## Release\n<!-- merge: replace -->\n\n- **R2** Post.\n`)
		expect(text).not.toContain('over:')
	})

	it('R285: a generated body given picks holds them in its list', async () => {
		const { text } = await generate(`${ail}## Release\n\n- **R2** Post.\n`, { extends: ['a'] })
		expect(text).toContain('<!-- ail 1.0; extends: ref:a/name -->')
		expect(text).not.toContain('extends: [')
	})
})
