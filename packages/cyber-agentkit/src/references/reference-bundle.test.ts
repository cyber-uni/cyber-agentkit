import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { stringify } from 'yaml'
import { bundleDefaults, bundledCopy, pluginRootOf } from './reference-bundle.js'
import { referenceNotice } from './reference-notice.js'

let root: string

/** The `notice:` frontmatter line a file of the reference `name` carries (#589). */
const noticeLine = (name: string) => stringify({ notice: referenceNotice(name) }, { lineWidth: 0 }).trimEnd()

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'bundle-'))
})

afterEach(() => {
	rmSync(root, { recursive: true, force: true })
})

function put(path: string, text: string): void {
	mkdirSync(join(path, '..'), { recursive: true })
	writeFileSync(path, text)
}

/** A plugin with a manifest and one canonical reference; a skill inside it that loads `name`. */
function plugin(
	name: string,
	canonical: string,
	skillText = `Load \`${name}\` with the \`reference\` skill of \`cyber-agentkit\`.\n`,
) {
	put(join(root, 'plugin.json'), '{"name":"demo","version":"1.0.0"}')
	put(join(root, 'references', `${name}.md`), canonical)
	put(join(root, 'skills', 'demo', 'SKILL.md'), `---\nname: demo\ndescription: d\n---\n${skillText}`)
	return join(root, 'skills', 'demo')
}

describe('bundledCopy', () => {
	it('takes default out of an inline extends list, keeping the other plugins', () => {
		expect(bundledCopy('---\nextends: [default, base]\n---\n## A\n\nx\n', 'x')).toBe(
			`---\nextends: [base]\n${noticeLine('x')}\n---\n## A\n\nx\n`,
		)
	})

	it('drops extends when default was its only entry', () => {
		expect(bundledCopy('---\nextends: [default]\nmerge: patch\n---\n## A\n', 'x')).toBe(
			`---\nmerge: patch\n${noticeLine('x')}\n---\n## A\n`,
		)
	})

	it('takes default out of a block extends list', () => {
		expect(bundledCopy('---\nextends:\n  - default\n  - base\n---\n## A\n', 'x')).toBe(
			`---\nextends:\n  - base\n${noticeLine('x')}\n---\n## A\n`,
		)
	})

	it('keeps the blank line between the frontmatter and the body', () => {
		expect(bundledCopy('---\nextends: [default, base]\n---\n\n## A\n\nx\n', 'x')).toBe(
			`---\nextends: [base]\n${noticeLine('x')}\n---\n\n## A\n\nx\n`,
		)
		expect(bundledCopy('---\nmerge: patch\n---\n\n## A\n', 'x')).toBe(
			`---\nmerge: patch\n${noticeLine('x')}\n---\n\n## A\n`,
		)
	})

	it('keeps only the notice as frontmatter when default was all there was', () => {
		expect(bundledCopy('---\nextends: [default]\n---\n\n## A\n', 'x')).toBe(`---\n${noticeLine('x')}\n---\n\n## A\n`)
	})

	it('gives a document with no frontmatter one holding only the notice', () => {
		expect(bundledCopy('## A\n', 'x')).toBe(`---\n${noticeLine('x')}\n---\n\n## A\n`)
	})

	it('names the reference by its last segment, so a plugin-qualified name reads as the bare one', () => {
		expect(bundledCopy('## A\n', 'demo/x')).toBe(bundledCopy('## A\n', 'x'))
	})

	it('replaces a notice the canonical already carries, leaving one notice line', () => {
		const text = bundledCopy('---\nnotice: stale\nextends: [default, base]\n---\n## A\n', 'x')
		expect(text).toBe(`---\n${noticeLine('x')}\nextends: [base]\n---\n## A\n`)
		expect(text.match(/^notice:/gm)).toHaveLength(1)
	})
})

describe('bundleDefaults', () => {
	const canonical = '---\nextends: [default]\n---\n## Title\n\n[Bug] <summary>\n'
	const expectedCopy = `---\n${noticeLine('bug-title')}\n---\n\n## Title\n\n[Bug] <summary>\n`

	it('R322: writes a missing copy in --write mode, and it then checks current', () => {
		const folder = plugin('bug-title', canonical)
		const written = bundleDefaults({ folder, pluginRoot: root, write: true })
		expect(written.entries).toEqual([
			{ name: 'bug-title', state: 'current', file: 'references/bug-title.default.md', written: true },
		])
		expect(readFileSync(join(folder, 'references/bug-title.default.md'), 'utf8')).toBe(
			bundledCopy(canonical, 'bug-title'),
		)
		expect(bundleDefaults({ folder, pluginRoot: root, write: false }).ok).toBe(true)
	})

	it('writes the notice into a copy whose canonical already carries one, keeping a single notice line', () => {
		const withNotice = '---\nnotice: old words\nextends: [default]\n---\n## Title\n'
		const folder = plugin('bug-title', withNotice)
		bundleDefaults({ folder, pluginRoot: root, write: true })
		const copy = readFileSync(join(folder, 'references/bug-title.default.md'), 'utf8')
		expect(copy).toContain(noticeLine('bug-title'))
		expect(copy.match(/^notice:/gm)).toHaveLength(1)
	})

	it('writes the notice into a copy whose canonical has no frontmatter', () => {
		const folder = plugin('bug-title', '## Title\n')
		bundleDefaults({ folder, pluginRoot: root, write: true })
		expect(readFileSync(join(folder, 'references/bug-title.default.md'), 'utf8')).toBe(
			`---\n${noticeLine('bug-title')}\n---\n\n## Title\n`,
		)
	})

	it('reports a copy without the notice as stale', () => {
		const folder = plugin('bug-title', canonical)
		put(join(folder, 'references/bug-title.default.md'), '## Title\n\n[Bug] <summary>\n')
		const report = bundleDefaults({ folder, pluginRoot: root, write: false })
		expect(report.entries[0]).toMatchObject({ name: 'bug-title', state: 'stale' })
	})

	it('R323: reports a missing copy without writing it when only checking', () => {
		const folder = plugin('bug-title', canonical)
		const report = bundleDefaults({ folder, pluginRoot: root, write: false })
		expect(report.ok).toBe(false)
		expect(report.entries[0]).toEqual({ name: 'bug-title', state: 'missing', file: 'references/bug-title.default.md' })
	})

	it('R322: rewrites a stale copy in --write mode', () => {
		const folder = plugin('bug-title', canonical)
		put(join(folder, 'references/bug-title.default.md'), 'old text\n')
		const report = bundleDefaults({ folder, pluginRoot: root, write: true })
		expect(report.entries[0]).toMatchObject({ state: 'current', written: true })
		expect(readFileSync(join(folder, 'references/bug-title.default.md'), 'utf8')).toBe(expectedCopy)
	})

	it('R321, R322: flags a copy held under the wrong name, and leaves it alone', () => {
		const folder = plugin('bug-title', canonical)
		put(join(folder, 'references/bug-title.md'), 'copy\n')
		const report = bundleDefaults({ folder, pluginRoot: root, write: true })
		expect(report.entries).toEqual([{ name: 'bug-title', state: 'misnamed', file: 'references/bug-title.md' }])
		expect(report.ok).toBe(false)
	})

	it('R321, R322: reports a copy the skill no longer loads as an orphan, and never deletes it', () => {
		const folder = plugin('bug-title', canonical)
		put(join(folder, 'references/retired.default.md'), 'gone\n')
		const report = bundleDefaults({ folder, pluginRoot: root, write: true })
		expect(report.entries).toContainEqual({
			name: 'retired',
			state: 'orphan',
			file: 'references/retired.default.md',
		})
		expect(report.ok).toBe(false)
		expect(readFileSync(join(folder, 'references/retired.default.md'), 'utf8')).toBe('gone\n')
	})

	it('R321: treats a name with no canonical reference in the plugin as unbundled, not a failure', () => {
		const folder = plugin('bug-title', canonical, 'Load `triage` with the `reference` skill of `cyber-agentkit`.\n')
		const report = bundleDefaults({ folder, pluginRoot: root, write: true })
		expect(report.entries).toEqual([{ name: 'triage', state: 'unbundled', file: 'references/triage.default.md' }])
		expect(report.ok).toBe(true)
	})
})

describe('bundleDefaults: how a skill names its loads', () => {
	const canonical = '## Title\n\n[Bug] <summary>\n'

	it('bundles the names a skill declares under `metadata.references`', () => {
		put(join(root, 'plugin.json'), '{"name":"demo","version":"1.0.0"}')
		put(join(root, 'references', 'bug-title.md'), canonical)
		const folder = join(root, 'skills', 'demo')
		put(
			join(folder, 'SKILL.md'),
			'---\nname: demo\ndescription: d\nmetadata:\n  references: bug-title\n---\nWrite the title.\n',
		)
		expect(bundleDefaults({ folder, pluginRoot: root, write: false }).entries).toEqual([
			{ name: 'bug-title', state: 'missing', file: 'references/bug-title.default.md' },
		])
	})

	it('bundles a backticked name the plugin holds when the skill declares none, in any language', () => {
		const folder = plugin('bug-title', canonical, '`bug-title` を読み込んでからタイトルを書く。\n')
		expect(bundleDefaults({ folder, pluginRoot: root, write: false }).entries).toEqual([
			{ name: 'bug-title', state: 'missing', file: 'references/bug-title.default.md' },
		])
	})
})

describe('bundleDefaults: an interface the skill loads', () => {
	const iface = '## Steps\n\nRequired.\n'
	const load = 'Load the implementations of the `recipe` interface with the `reference` skill of `cyber-agentkit`.\n'

	it('bundles the interface document as <id>.interface.default.md', () => {
		const folder = plugin('recipe.interface', iface, load)
		const written = bundleDefaults({ folder, pluginRoot: root, write: true })

		expect(written.entries).toEqual([
			{ name: 'recipe.interface', state: 'current', file: 'references/recipe.interface.default.md', written: true },
		])
		expect(readFileSync(join(folder, 'references/recipe.interface.default.md'), 'utf8')).toBe(
			`---\n${noticeLine('recipe.interface')}\n---\n\n${iface}`,
		)
	})

	it('reads a skill copy named <id>.interface.md as misnamed, and leaves it alone', () => {
		const folder = plugin('recipe.interface', iface, load)
		put(join(folder, 'references/recipe.interface.md'), iface)
		const report = bundleDefaults({ folder, pluginRoot: root, write: true })

		expect(report.entries).toEqual([
			{ name: 'recipe.interface', state: 'misnamed', file: 'references/recipe.interface.md' },
		])
		expect(report.ok).toBe(false)
	})

	it('reports the interface copy as an orphan once the skill stops loading it', () => {
		const folder = plugin('recipe.interface', iface, load)
		put(join(folder, 'references/recipe.interface.default.md'), iface)
		put(join(folder, 'SKILL.md'), '---\nname: demo\ndescription: d\n---\nNo load line.\n')
		const report = bundleDefaults({ folder, pluginRoot: root, write: false })

		expect(report.entries).toEqual([
			{ name: 'recipe.interface', state: 'orphan', file: 'references/recipe.interface.default.md' },
		])
	})
})

describe('bundleDefaults: dotted names', () => {
	const load = [
		'Load `project-tracker.levels` with the `reference` skill of `cyber-agentkit`.',
		'Load the implementations of the `project-tracker.capabilities` interface with the `reference` skill of `cyber-agentkit`.',
		'',
	].join('\n')

	it('treats the copies of dotted names as current, not orphans, and finds the interface copy', () => {
		const folder = plugin('project-tracker.levels', '## Levels\n', load)
		put(join(root, 'references', 'project-tracker.capabilities.interface.md'), '## Capabilities\n')
		put(
			join(folder, 'references/project-tracker.levels.default.md'),
			bundledCopy('## Levels\n', 'project-tracker.levels'),
		)
		put(
			join(folder, 'references/project-tracker.capabilities.interface.default.md'),
			bundledCopy('## Capabilities\n', 'project-tracker.capabilities.interface'),
		)
		const report = bundleDefaults({ folder, pluginRoot: root, write: false })

		expect(report.entries).toEqual([
			{
				name: 'project-tracker.capabilities.interface',
				state: 'current',
				file: 'references/project-tracker.capabilities.interface.default.md',
			},
			{ name: 'project-tracker.levels', state: 'current', file: 'references/project-tracker.levels.default.md' },
		])
		expect(report.ok).toBe(true)
	})
})

describe('pluginRootOf', () => {
	it('finds the nearest folder above a skill that carries a plugin manifest', () => {
		plugin('bug-title', '## Title\n')
		expect(pluginRootOf(join(root, 'skills', 'demo'))).toBe(root)
	})

	it('finds none when no manifest is above the skill', () => {
		put(join(root, 'skills', 'demo', 'SKILL.md'), '---\nname: demo\n---\n')
		expect(pluginRootOf(join(root, 'skills', 'demo'))).toBeUndefined()
	})
})

describe('bundleDefaults: a folder that is not a skill', () => {
	it('bundles the copies an agent definition folder loads, with no SKILL.md', () => {
		put(join(root, 'plugin.json'), '{"name":"demo","version":"1.0.0"}')
		put(join(root, 'references', 'bug-title.md'), '## Title\n\nx\n')
		put(join(root, 'agents', 'filer.md'), 'Load `bug-title` with the `reference` skill of `cyber-agentkit`.\n')
		const folder = join(root, 'agents')
		const report = bundleDefaults({ folder, pluginRoot: root, write: true })
		expect(report.folder).toBe(folder)
		expect(report.entries).toEqual([
			{ name: 'bug-title', state: 'current', file: 'references/bug-title.default.md', written: true },
		])
	})
})

describe('bundleDefaults: data-file references', () => {
	const json = '{\n  "labels": ["bug"]\n}\n'
	const load = [
		'Load `acme.labels` with the `reference` skill of `cyber-agentkit`.',
		'Load `acme.cfg` with the `reference` skill of `cyber-agentkit`.',
		'',
	].join('\n')

	function triage() {
		const folder = plugin('acme.labels', '## Labels\n', load)
		put(join(root, 'references', 'acme.cfg.json'), json)
		return folder
	}

	it('lists a loaded data reference and writes its copy byte for byte under its own extension', () => {
		const folder = triage()
		const written = bundleDefaults({ folder, pluginRoot: root, write: true })
		expect(written.entries).toEqual([
			{ name: 'acme.cfg', state: 'current', file: 'references/acme.cfg.default.json', written: true },
			{ name: 'acme.labels', state: 'current', file: 'references/acme.labels.default.md', written: true },
		])
		expect(readFileSync(join(folder, 'references/acme.cfg.default.json'), 'utf8')).toBe(json)
		expect(bundleDefaults({ folder, pluginRoot: root, write: false }).ok).toBe(true)
	})

	it('fails the check when the data copy is missing or stale', () => {
		const folder = triage()
		put(join(folder, 'references/acme.labels.default.md'), '## Labels\n')
		expect(bundleDefaults({ folder, pluginRoot: root, write: false }).entries[0]).toEqual({
			name: 'acme.cfg',
			state: 'missing',
			file: 'references/acme.cfg.default.json',
		})
		put(join(folder, 'references/acme.cfg.default.json'), '{}\n')
		const report = bundleDefaults({ folder, pluginRoot: root, write: false })
		expect(report.entries[0]).toMatchObject({ name: 'acme.cfg', state: 'stale' })
		expect(report.ok).toBe(false)
	})

	it('finds a loaded name the skill holds only as a data copy', () => {
		const folder = plugin(
			'acme.labels',
			'## Labels\n',
			'Load `acme.cfg` with the `reference` skill of `cyber-agentkit`.\n',
		)
		put(join(folder, 'references/acme.cfg.default.yaml'), 'a: 1\n')
		expect(bundleDefaults({ folder, pluginRoot: root, write: false }).entries).toEqual([
			{ name: 'acme.cfg', state: 'unbundled', file: 'references/acme.cfg.default.yaml' },
		])
	})

	it('reads a copy under another extension than the canonical as misnamed', () => {
		const folder = triage()
		put(join(folder, 'references/acme.labels.default.md'), '## Labels\n')
		put(join(folder, 'references/acme.cfg.default.yaml'), 'labels: [bug]\n')
		expect(bundleDefaults({ folder, pluginRoot: root, write: true }).entries[0]).toEqual({
			name: 'acme.cfg',
			state: 'misnamed',
			file: 'references/acme.cfg.default.yaml',
		})
	})

	it("copies a data reference's metadata file as <name>.default.meta.md, with default taken out of extends", () => {
		const folder = triage()
		put(join(root, 'references', 'acme.cfg.meta.md'), '---\nextends: [default, base]\n---\n')
		const written = bundleDefaults({ folder, pluginRoot: root, write: true })
		expect(written.entries).toContainEqual({
			name: 'acme.cfg',
			state: 'current',
			file: 'references/acme.cfg.default.meta.md',
			written: true,
		})
		expect(readFileSync(join(folder, 'references/acme.cfg.default.meta.md'), 'utf8')).toBe(
			`---\nextends: [base]\n${noticeLine('acme.cfg')}\n---\n`,
		)
		expect(bundleDefaults({ folder, pluginRoot: root, write: false }).ok).toBe(true)
	})

	it('keeps only the notice in the metadata copy when default was all the metadata file held', () => {
		const folder = triage()
		put(join(root, 'references', 'acme.cfg.meta.md'), '---\nextends: [default]\n---\n')
		const written = bundleDefaults({ folder, pluginRoot: root, write: true })
		expect(written.entries.map(({ file }) => file)).toContain('references/acme.cfg.default.meta.md')
		expect(readFileSync(join(folder, 'references/acme.cfg.default.meta.md'), 'utf8')).toBe(
			`---\n${noticeLine('acme.cfg')}\n---\n`,
		)
	})

	it('writes no metadata copy when the data reference has no metadata file', () => {
		const folder = triage()
		const written = bundleDefaults({ folder, pluginRoot: root, write: true })
		expect(written.entries.map(({ file }) => file)).not.toContain('references/acme.cfg.default.meta.md')
	})

	it('reports an orphan metadata copy by its name', () => {
		const folder = plugin('acme.labels', '## Labels\n')
		put(join(folder, 'references/acme.labels.default.md'), '## Labels\n')
		put(join(folder, 'references/retired.default.meta.md'), '---\ndescription: d\n---\n')
		expect(bundleDefaults({ folder, pluginRoot: root, write: false }).entries).toContainEqual({
			name: 'retired',
			state: 'orphan',
			file: 'references/retired.default.meta.md',
		})
	})

	it('reports a data copy the skill no longer loads as an orphan', () => {
		const folder = plugin('acme.labels', '## Labels\n')
		put(join(folder, 'references/acme.labels.default.md'), '## Labels\n')
		put(join(folder, 'references/retired.default.toml'), 'a = 1\n')
		const report = bundleDefaults({ folder, pluginRoot: root, write: false })
		expect(report.entries).toContainEqual({ name: 'retired', state: 'orphan', file: 'references/retired.default.toml' })
		expect(report.ok).toBe(false)
	})
})
