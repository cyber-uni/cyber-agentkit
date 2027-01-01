import { describe, expect, it } from 'vitest'
import {
	checkContract,
	checkContractReport,
	checkContractVersion,
	contractExcerpt,
	contractVersionLine,
	readContract,
} from './reference-contract.js'

const block = { contract: { id: 'delegation', version: 1, parties: ['Delegator', 'Delegatee'] } }
const body = '## Delegator\n\nbrief it\n\n## Delegatee\n\nDo the work.\n\n### The report\n\nReport back.\n'
const file = (version: number, text = body) =>
	`---\ndescription: d\ncontract:\n  id: delegation\n  version: ${version}\n  parties: [Delegator, Delegatee]\n---\n\n${text}`

describe('readContract', () => {
	it('reads the block', () => {
		expect(readContract(block).value).toEqual({ id: 'delegation', version: 1, parties: ['Delegator', 'Delegatee'] })
	})

	it('R156: names each problem of a malformed block', () => {
		expect(readContract({}).problems).toEqual(['has no `contract:` block in its frontmatter'])
		expect(readContract({ contract: { id: 'Bad Id', version: 0, parties: ['A', 'a'] } }).problems).toEqual([
			'id is "Bad Id"; it is one kebab-case segment, such as delegation',
			'version is 0; it is a positive integer',
			'party "a" is listed more than once',
		])
	})
})

describe('a contract: that is not a mapping', () => {
	it('says how to migrate it', () => {
		const { problems } = readContract({ contract: 1 })
		expect(problems).toEqual([expect.stringContaining('is not a mapping')])
		expect(problems[0]).toContain('move any other use of the field to another name')
	})
})

describe('checkContract', () => {
	it('passes a contract whose parties are top-level sections in order', () => {
		expect(checkContract('delegation.contract', block, body)).toEqual([])
	})

	it('R156: fails a name that is not <id>.contract', () => {
		expect(checkContract('other.contract', block, body)).toEqual([
			{ check: 'contract', message: 'name other.contract is not delegation.contract' },
		])
	})

	it('R157: fails a party with no section, and parties out of order', () => {
		expect(checkContract('delegation.contract', block, '## Delegator\n\nx\n')).toEqual([
			{ check: 'parties', message: 'party Delegatee has no top-level section' },
		])
		expect(checkContract('delegation.contract', block, '## Delegatee\n\nx\n\n## Delegator\n\ny\n')).toEqual([
			{
				check: 'parties',
				message: 'section Delegatee comes before Delegator; the parties are in the order the block lists them',
			},
		])
	})

	it('R158: fails a version line left in the body, but not one in a code fence', () => {
		expect(checkContract('delegation.contract', block, `Version: delegation-contract 1\n\n${body}`)).toEqual([
			{
				check: 'version-line',
				message:
					'the body carries a version line, "Version: delegation-contract 1"; the version lives only in the `contract:` block',
			},
		])
		expect(
			checkContract('delegation.contract', block, `${body}\n\`\`\`\nVersion: delegation-contract 1\n\`\`\`\n`),
		).toEqual([])
	})
})

describe('contractExcerpt', () => {
	const contract = { id: 'delegation', version: 1, parties: ['Delegator', 'Delegatee'] }

	it('contracts R159: gives the version line, then the party section word for word, with its subsections', () => {
		expect(contractVersionLine(contract)).toBe('Version: delegation-contract 1')
		expect(contractExcerpt(contract, body, 'delegatee').text).toBe(
			'Version: delegation-contract 1\n\n## Delegatee\n\nDo the work.\n\n### The report\n\nReport back.\n',
		)
	})

	it('contracts R160: names a party the contract does not list', () => {
		expect(contractExcerpt(contract, body, 'Reviewer').problem).toBe(
			'Reviewer is not a party of the contract; its parties are Delegator, Delegatee',
		)
	})

	const opted = {
		metadata: { ail: '0.1' },
		contract: { id: 'delegation', version: 1, parties: ['Delegator', 'Delegatee'] },
	}
	const optedBody = '## Delegator\n\nbrief it\n\n## Delegatee\n\nDo the work.\n\n### The report\n\nReport back.\n'
	const reworded = '## Delegator\n\nbrief it\n\n## The worker\n\nDo the work.\n\n### The report\n\nReport back.\n'

	it('R1, R2: an opted-in contract is excerpted by the id of a reworded heading, which the old party name no longer finds', () => {
		expect(contractExcerpt(contract, reworded, 'the-worker', opted).text).toBe(
			'Version: delegation-contract 1\n\n## The worker\n\nDo the work.\n\n### The report\n\nReport back.\n',
		)
		expect(contractExcerpt(contract, reworded, 'delegatee', opted).problem).toBe(
			'the contract has no top-level section Delegatee',
		)
	})

	it('R3: an unknown id, and an id of a nested section, are refused', () => {
		expect(contractExcerpt(contract, optedBody, 'missing', opted).problem).toBe(
			'missing is not a party of the contract; its parties are Delegator, Delegatee',
		)
		expect(contractExcerpt(contract, optedBody, 'the-report', opted).problem).toBe(
			'the-report is not a top-level section',
		)
	})

	it('R8: an id two sections declare in bold is the first of them, and one two headings share is refused', () => {
		const bold = '## **P1** — Delegator\n\nbrief it\n\n## **P1** — Delegatee\n\nDo the work.\n'
		expect(contractExcerpt(contract, bold, 'P1', opted).text).toContain('brief it')
		const shared = '## Notes\n\none\n\n## Notes\n\ntwo\n'
		expect(contractExcerpt(contract, shared, 'notes', opted).problem).toContain('names more than one section')
	})

	it('R4: a contract that does not opt in is still excerpted by the party heading', () => {
		expect(contractExcerpt(contract, body, 'Delegatee').text).toBe(
			'Version: delegation-contract 1\n\n## Delegatee\n\nDo the work.\n\n### The report\n\nReport back.\n',
		)
	})

	it('R5, R6: an opted-in contract is excerpted by party name while the heading matches, and refused after it does not', () => {
		expect(contractExcerpt(contract, optedBody, 'Delegatee', opted).text).toContain('## Delegatee')
		expect(contractExcerpt(contract, reworded, 'Delegatee', opted).problem).toBe(
			'the contract has no top-level section Delegatee',
		)
	})
})

describe('checkContractVersion', () => {
	it('R162: passes a file the baseline lacks, and unchanged text', () => {
		expect(checkContractVersion('f', file(1), undefined, 'main')).toEqual([])
		expect(checkContractVersion('f', file(1), file(1), 'main')).toEqual([])
	})

	it('passes changed text with a higher version', () => {
		expect(checkContractVersion('f', file(2, `${body}More.\n`), file(1), 'main')).toEqual([])
	})

	it('R162: fails changed text that keeps its version, and a lower version', () => {
		expect(checkContractVersion('f', file(1, `${body}More.\n`), file(1), 'main')).toEqual([
			{ check: 'contract-version', message: 'f: the text changed since main but the version is still 1; raise it' },
		])
		expect(checkContractVersion('f', file(1), file(2), 'main')).toEqual([
			{ check: 'contract-version', message: 'f: version 1 is lower than 2 at main' },
		])
	})

	it('R162: ignores trailing whitespace and a frontmatter change', () => {
		const touched = file(1, body.replace('brief it', 'brief it   ')).replace('description: d', 'description: e')
		expect(checkContractVersion('f', touched, file(1), 'main')).toEqual([])
	})
})

describe('checkContractReport', () => {
	const contract = { id: 'delegation', version: 1 }

	it('R163: passes a report that opens with the version line, Model, and Status', () => {
		expect(
			checkContractReport(contract, '\nVersion: delegation-contract 1\nModel: m\nStatus: blocked\n\nrest'),
		).toEqual({ status: 'blocked' })
	})

	it('R163: names the first wrong line', () => {
		expect(checkContractReport(contract, 'Version: delegation-contract 2\nModel: m\nStatus: done\n')).toEqual({
			failure: { line: 1, expected: 'Version: delegation-contract 1', found: 'Version: delegation-contract 2' },
		})
		expect(checkContractReport(contract, 'Version: delegation-contract 1\nModel: m\nStatus: finished\n')).toEqual({
			failure: { line: 3, expected: 'Status: done or Status: blocked', found: 'Status: finished' },
		})
		expect(checkContractReport(contract, 'Version: delegation-contract 1')).toEqual({
			failure: { line: 2, expected: 'Model: <the model that ran the work>' },
		})
	})
})
