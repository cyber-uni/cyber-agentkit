import { defineConfig } from 'vitest/config'

export default defineConfig({
	test: {
		// Gives each run its own temp folder and removes it, so no run leaves test folders behind.
		globalSetup: './scripts/run-folder.mjs',
		// Keeps git calls in tests independent of the developer's git config.
		setupFiles: ['@repobuddy/vitest/setup/git'],
	},
})
