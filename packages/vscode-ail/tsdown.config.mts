import { fileURLToPath } from 'node:url'
import { defineConfig, type UserConfig } from 'tsdown'
import { thirdPartyNotices } from './scripts/third-party-notices.mts'

const source = (path: string) => fileURLToPath(new URL(`../cyber-agentkit/src/${path}`, import.meta.url))

// The extension carries everything it runs: the .vsix has no `node_modules`.
const shared: UserConfig = {
	outDir: 'dist',
	dts: false,
	minify: true,
	plugins: [thirdPartyNotices(fileURLToPath(new URL('ThirdPartyNotices.txt', import.meta.url)))],
	deps: { alwaysBundle: [/.*/], neverBundle: 'vscode', onlyBundle: false },
	outputOptions: { codeSplitting: false },
}

export default defineConfig([
	{
		...shared,
		entry: { extension: 'src/extension.ts' },
		format: 'cjs',
		platform: 'node',
		target: 'node22',
		fixedExtension: false,
	},
	{
		...shared,
		entry: { browser: 'src/browser.ts' },
		format: 'cjs',
		platform: 'neutral',
		target: 'es2022',
	},
	{
		...shared,
		entry: { server: 'ail-language-server/bin/ail-language-server.mjs' },
		format: 'esm',
		platform: 'node',
		target: 'node22',
		// From source, since `cyber-agentkit#test` empties and rebuilds the library's `dist` while this may run.
		alias: {
			'cyber-agentkit/instruction-language': source('instruction-language/index.ts'),
			'cyber-agentkit': source('index.ts'),
		},
	},
])
