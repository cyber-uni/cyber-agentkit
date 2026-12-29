import { runGuard } from './guard.js'

// The sibling is a second compiled script. The path is built at run time so the bundler leaves it out of this one.
const sibling = './instruction-opt-in.mjs'

async function main(): Promise<void> {
	let text = ''
	process.stdin.setEncoding('utf8')
	for await (const chunk of process.stdin) text += chunk
	const answer = await runGuard(JSON.parse(text), {
		env: process.env,
		loadOptIn: async () => (await import(new URL(sibling, import.meta.url).href)).isOptedIn,
	})
	if (answer) process.stdout.write(`${JSON.stringify(answer)}\n`)
}

// Copilot CLI refuses the tool call when a preToolUse command fails (research: E-COP-3), so an error allows it.
main().catch(() => {})
