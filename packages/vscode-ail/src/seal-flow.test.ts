import { expect, it } from 'vitest'
import { type SealPreview, type SealSteps, sealText } from './seal-flow.js'

const settled: SealPreview<string> = {
	name: 'R1',
	covered: '(approved) One.',
	confirms: true,
	ask: 'who',
	edits: ['seal'],
	version: 1,
}
const { ask: _, ...answered } = settled

/** The steps of a user who answers and confirms all, and what they saw and got. */
function user(changes: Partial<SealSteps<string>> = {}) {
	const seen: string[] = []
	const steps: SealSteps<string> = {
		preview: async (from) => (from === undefined ? settled : { ...answered, from, edits: [`seal from ${from}`] }),
		askFrom: async () => 'Ada',
		confirm: async ({ covered, from }) => {
			seen.push(`confirm: ${covered} from ${from}`)
			return true
		},
		version: () => 1,
		apply: async (edits) => {
			seen.push(`write: ${edits}`)
			return true
		},
		say: (message) => void seen.push(`say: ${message}`),
		...changes,
	}
	return { seen, steps }
}

it('asks who, shows the text, and then writes', async () => {
	const { seen, steps } = user()
	expect(await sealText(steps)).toBe(true)
	expect(seen).toEqual(['confirm: (approved) One. from Ada', 'write: seal from Ada'])
})

it('seals without a `from` when the answer is empty', async () => {
	const { seen, steps } = user({ askFrom: async () => ' ' })
	expect(await sealText(steps)).toBe(true)
	expect(seen).toEqual(['confirm: (approved) One. from undefined', 'write: seal'])
})

it.each<[string, Partial<SealSteps<string>>, string[]]>([
	['the user leaves the question', { askFrom: async () => undefined }, []],
	['the user does not confirm', { confirm: async () => false }, []],
	[
		'the file changed since the text was shown',
		{ version: () => 2 },
		[
			'confirm: (approved) One. from Ada',
			'say: The file changed after you read the text, so nothing is sealed. Try again.',
		],
	],
	[
		'the server refuses',
		{
			preview: async () => {
				throw new Error('No state.')
			},
		},
		['say: No state.'],
	],
	['there is nothing to seal', { preview: async () => undefined }, []],
	[
		'it is sealed as it is',
		{ preview: async () => ({ ...answered, edits: [] }) },
		['say: R1 is sealed already, and its text has not changed since.'],
	],
])('writes nothing when %s', async (_, changes, said) => {
	const { seen, steps } = user(changes)
	expect(await sealText(steps)).toBe(false)
	expect(seen).toEqual(said)
})
