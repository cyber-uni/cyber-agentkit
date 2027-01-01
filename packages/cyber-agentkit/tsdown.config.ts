import { defineConfig } from 'tsdown'

// The library build inlines `yaml` and keeps `clibuilder` external:
// `createReferenceCommand` must compose into the host CLI's own `clibuilder` instance, not a
// private inlined copy that breaks command-registry identity. It is an optional peer, so a
// consumer of `.` or `./worktrees` installs no runtime dependency. The bin build inlines both.
// The inlined `yaml` gets a chunk of its own: package.json `sideEffects` then lets a consumer's
// bundler drop the whole file when nothing it imports uses `yaml`, which it cannot do for code that
// shares a chunk with what it does use (`yaml` keeps a few top-level side effects; #462).
// tsdown 0.23 defaults to `.mjs`/`.d.mts` on the node platform; `fixedExtension: false`
// keeps the `.js`/`.d.ts` names the package.json `exports` map points at.
const shared = {
	outDir: 'dist',
	format: 'esm',
	platform: 'node',
	fixedExtension: false,
} as const

export default defineConfig([
	{
		...shared,
		entry: {
			index: 'src/index.ts',
			commands: 'src/commands.ts',
			exec: 'src/package-exec/index.ts',
			'content-hash': 'src/content-hash/index.ts',
			worktrees: 'src/worktrees/index.ts',
			'instruction-language': 'src/instruction-language/index.ts',
		},
		dts: true,
		clean: true,
		deps: { alwaysBundle: ['@cyberuni/upx', 'yaml', 'mdast-util-from-markdown', 'micromark'], onlyBundle: false },
		outputOptions: {
			codeSplitting: {
				groups: [
					{ name: 'yaml', test: /[\\/]node_modules[\\/]yaml[\\/]/ },
					{
						name: 'markdown',
						test: /[\\/]node_modules[\\/](mdast-util-|micromark|decode-named-character-reference|character-entities)/,
					},
				],
			},
		},
	},
	{
		// The bin's entry; nothing imports it, so it ships no declarations.
		...shared,
		entry: { cli: 'src/cli.ts' },
		dts: false,
		// `bin` installs with no `clibuilder` beside it, so the CLI carries its own copy.
		deps: { alwaysBundle: [/.*/], onlyBundle: false },
		outputOptions: { codeSplitting: false },
	},
])
