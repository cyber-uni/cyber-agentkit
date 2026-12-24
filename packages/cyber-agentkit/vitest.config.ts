import { defineConfig } from 'vitest/config'

export default defineConfig({
	test: {
		// Gives each run its own temp folder and removes it, so no run leaves test folders behind.
		globalSetup: './scripts/run-folder.mjs',
	},
})
