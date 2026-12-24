import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { type InputOptions, inputHashes } from './input-hashes.js'
import { makeSkill, runReference, tempFolder } from './skill-design.fixtures.js'
import { readSkill, type SkillFiles } from './skill-files.js'
import type { InputHashes } from './test-result.js'

/**
 * The input hashes of files that declare no short key, recorded with the code before short keys (skill-design/test
 * R256). A changed hash here makes the recorded results of real skills stale, so never update one to pass: a
 * declaration is left out only of a file that has one. The texts are written out so no other fixture changes them.
 */

const evals = `trigger:
  - { id: fire, prompt: write release notes, expect: fire }
  - { id: skip, prompt: write a commit message, expect: skip }
outcome:
  - { id: both, prompt: write then audit, criteria: [C1] }
rubrics:
  C1:
    - contains: "x"
`
const writeEvals = 'outcome:\n  - { id: write-one, prompt: write, criteria: [C1] }\n'
const auditEvals = 'outcome:\n  - { id: audit-one, prompt: audit, criteria: [C1] }\n'

const router = `
# Release notes

Route the request. See [the guide](references/guide.md) and \`references/plain.md\`. Follow the \`voice.guide\` reference.

| Command | File |
| --- | --- |
| \`write\` | [write.md](references/write.md) |
| \`audit\` | [audit.md](references/audit.md) |

## Style
<!-- ail id: style; sdd.from: R1; depends: references/shared.md#a, ref:voice.guide#tone, https://example.com/a -->

Keep lines short.

## Notes

Text with no id. Follow Style.
`

const references = {
	'references/write.md':
		'---\ndescription: Writes.\nmetadata:\n  # a note\n  ail: "1.0"\n  ail.depends: ../SKILL.md#style, missing.md\n  sdd.state: x\n---\n\n# Write\n\nFollow [the style guide](style.md).\n',
	'references/audit.md': '<!-- ail 1.0; sdd.state: x; depends: shared.md#b -->\n\n# Audit\n\nStyle.\n',
	'references/style.md': '# Style\r\n\r\nNot opted in.\r\n',
	'references/plain.md': '\uFEFF<!--  ail 1.0;depends: style.md  -->\r\n# Plain\r\n\r\n## P\r\n<!-- ail id: p -->\r\n',
	'references/guide.md':
		'---\nname: guide\ndescription: A guide.\nmetadata: { ail: "1.0", other: imports.ctl }\n---\n# Guide\n\n## One\n<!-- ail id: one; imports.ctl: x.md -->\n\nFirst.\n',
	'references/shared.md':
		'<!-- toc: false -->\n<!-- ail 1.0 -->\n<!-- ail sdd.state: y -->\n\n# Shared\n\n## A\n<!-- ail id: a -->\n\nText.\n\n## B\n<!-- ail id: b -->\n\nMore.\n',
}

const voice = {
	front:
		'---\ndescription: Voice.\nimplements: a.b@1\nmetadata:\n  ail: "1.0"\n  x: y\n---\n\n# Voice\n\n## Tone\n<!-- ail id: tone -->\n\nTone.\n',
	comment: '<!-- ail 1.0; depends: #tone -->\n# Voice\n\n## Tone\n<!-- ail id: tone -->\n\nTone.\n',
	plain: '# Voice\n\nSee [the linked](linked.md).\n\n## Tone\n\nTone.\n',
}

const skillFront = {
	metadata: `---\nname: release-notes\ndescription: Notes.\nmetadata:\n  ail: "1.0"\n  ail.depends: "#style"\n  references: voice.guide\n---\n`,
	comment: '<!-- ail 1.0; depends: #style -->\n',
	none: '---\nname: release-notes\ndescription: Notes.\nmetadata:\n  references: voice.guide\n---\n',
}

const hashed = (front: keyof typeof skillFront, reference: keyof typeof voice) => {
	const skill = makeSkill({
		'SKILL.md': `${skillFront[front]}${router}`,
		...references,
		'evals/evals.yaml': evals,
		'evals/write/evals.yaml': writeEvals,
		'evals/audit/evals.yaml': auditEvals,
		'evals/write/shared.md': '<!-- ail 1.0 -->\n# In the eval folder\n',
	})
	// The folder a run resolves the reference from, whose linked file opts in.
	const folder = join(tempFolder('pinned-'), 'references')
	mkdirSync(dirname(join(folder, 'linked.md')), { recursive: true })
	writeFileSync(join(folder, 'linked.md'), '---\nmetadata:\n  ail: "1.0"\n---\n# Linked\n')
	const options: InputOptions = {
		...runReference('voice.guide', () => voice[reference]),
		folderOf: () => folder,
	}
	const found = inputHashes(readSkill(skill.folder) as SkillFiles, ['C1'], options) as InputHashes
	return { ...found.scopes, outside: found.outside }
}

describe('hashes of files with no short key', () => {
	it('R256: are the ones recorded before short keys, however the skill and its reference opt in', () => {
		const fronts = ['metadata', 'comment', 'none'] as const
		const forms = ['front', 'comment', 'plain'] as const
		expect(
			Object.fromEntries(
				fronts.flatMap((front) => forms.map((form) => [`${front}, reference ${form}`, hashed(front, form)])),
			),
		).toMatchInlineSnapshot(`
			{
			  "comment, reference comment": {
			    "audit": "sha256:5d62157b58e733f70ec2b5635173f4018726a41170a6a28088a472e3bd1b28bd",
			    "outside": {
			      "audit": "sha256:5c94e7172a1e9608ee00a526b521eaef40678e7b20f19803d9ba555ebe7f6125",
			      "root": "sha256:186bfbee49b530e415d4545e506ccbe755a8a9e6bc466c53bc0ced0b85057939",
			      "write": "sha256:1859a92d859a64616618f22897e0d64c340553cb764087e9d24923b744f9d643",
			    },
			    "root": "sha256:5a19853d1397d5b8246ed68a78f114065b6056b20d7c50f1b687b8fbce61a4a7",
			    "trigger": "sha256:bb18f1fffbb097b6fa22852ce2c0b26ec69a9a5c1a660bf347cb09e918565b5c",
			    "write": "sha256:4e00d74c2f007d021e3b10e6163eeea1e183389a1761af454ca57f7addc65f01",
			  },
			  "comment, reference front": {
			    "audit": "sha256:ec428edede385d5c845ccfc096105b8b11cb80613bd772b09081b5ebfb935689",
			    "outside": {
			      "audit": "sha256:2678ca131cb4bfb165723cf9e5ce8be4da323464563565c354ef56c14a485986",
			      "root": "sha256:b93b2c2498f09c78edde7b741f218e6d759cec46fa1dce75a1e8371c4a2c96e5",
			      "write": "sha256:f4bba0a02d8e05f7c833ec275f2cc45b6d7689869ee73ed7ba0a779eca4cd0e9",
			    },
			    "root": "sha256:3b5ff8913e22894d0d10b2fa3dbc935beecf466b734cf425d528eea6359e5f04",
			    "trigger": "sha256:bb18f1fffbb097b6fa22852ce2c0b26ec69a9a5c1a660bf347cb09e918565b5c",
			    "write": "sha256:a887cd5879c88da5baa39d96effdbd423e5b1a58c549bf421d0085362fa12636",
			  },
			  "comment, reference plain": {
			    "audit": "sha256:a1246c620a773c1704fb2cce99a897b18018505ebd25b52c7cb51caedd2e4340",
			    "outside": {
			      "audit": "sha256:9a5e6d545d8ce704fb4432ea3d6bcce34b4f1c9116b4c8fd78352d7fd70e9d59",
			      "root": "sha256:d22f147667c5d0c19775db790ac442ac2d4b6cf343def23b38ffdf7595b289e5",
			      "write": "sha256:774d7c8c08c006eb6b253aeb77afee3464744d3d5f63b3292ae1e7957429deac",
			    },
			    "root": "sha256:84e94908bf2cd0afc4a8f6b5df4d1a3c1e51386f14f826e24535fbb0f4307f1f",
			    "trigger": "sha256:bb18f1fffbb097b6fa22852ce2c0b26ec69a9a5c1a660bf347cb09e918565b5c",
			    "write": "sha256:4f43765fc26c235e8fc12779885dfe77a3c25db40ce495d365824692c68056c3",
			  },
			  "metadata, reference comment": {
			    "audit": "sha256:1795b7e5a386607892bcbc8315b449ab239e2fac29465f9dc059b65b6193075f",
			    "outside": {
			      "audit": "sha256:04524109c28e507403580442dc5bb1586596522ce406571536a0a93f8f029d23",
			      "root": "sha256:f96766551f5921b7c9c0ab69ac18b2c3a0f9c0c7ed74a3ab3f59dd5cd913d1f3",
			      "write": "sha256:0ad0c50cd0670661a18e2efc91bd2d35e8c2924aab9c087800fb27e22d67a814",
			    },
			    "root": "sha256:50cac7ef1fc1205f9f48d557aed4fba6b66b6ecf7038eddfe007bc5719ca29e9",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:825ce7f3627a5305e009a36be63a02fb265e29545f3313be8c0d78b7c1f51060",
			  },
			  "metadata, reference front": {
			    "audit": "sha256:9bca58c55689774ef0a02d12502523c9fda7c9c0aebe7dcb0b05137ba779c236",
			    "outside": {
			      "audit": "sha256:04524109c28e507403580442dc5bb1586596522ce406571536a0a93f8f029d23",
			      "root": "sha256:f96766551f5921b7c9c0ab69ac18b2c3a0f9c0c7ed74a3ab3f59dd5cd913d1f3",
			      "write": "sha256:0ad0c50cd0670661a18e2efc91bd2d35e8c2924aab9c087800fb27e22d67a814",
			    },
			    "root": "sha256:e28180ecf18f8c8ad138ff94db5c7181fe1936ea521c7132260d332f3d1d0cc9",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:fc8cf8cb0e556daa8f887c22cf2ff98dec31dc4930111ea1cc7a00e6c7fcaa49",
			  },
			  "metadata, reference plain": {
			    "audit": "sha256:8b50e98685d5830ea36f1a49eeb17f275ffa6eab66d2a0f2e7a2b347ff128889",
			    "outside": {
			      "audit": "sha256:9a5e6d545d8ce704fb4432ea3d6bcce34b4f1c9116b4c8fd78352d7fd70e9d59",
			      "root": "sha256:d22f147667c5d0c19775db790ac442ac2d4b6cf343def23b38ffdf7595b289e5",
			      "write": "sha256:774d7c8c08c006eb6b253aeb77afee3464744d3d5f63b3292ae1e7957429deac",
			    },
			    "root": "sha256:743d367c89be624a50c605a85c97fd723818dd00e1a7336c114e8a825e07d02f",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:4d8eb63350cc9dfc1f0471eb9389c5a4dcec85a966fe8871660ddf9948211f62",
			  },
			  "none, reference comment": {
			    "audit": "sha256:89b8c22f34a8aff4bc39b824f27aca5f1e5b8c6bcfc14e417312a0e43f523081",
			    "outside": undefined,
			    "root": "sha256:7eebfe9fb15ddf3d8a50d3766ced416b19c8b2f5d8fc3732f708017a6fa1cdb2",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:f194e46264fbb103886963ee5910021b98894008747def4e51f261e4eddb098b",
			  },
			  "none, reference front": {
			    "audit": "sha256:4458b9ede3cff27c6eb4ec17f86b28e2131522826e9e9719bb92a2bd16350344",
			    "outside": undefined,
			    "root": "sha256:958381b3746e731e0ff3a491e2ad5aca0870859f71399ff8429755dd90b66849",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:dfe5d7baf17643f4afc865c45feacb94fb05de3f3046eb4fd0a2b038b0737f62",
			  },
			  "none, reference plain": {
			    "audit": "sha256:c919aaf1cb92bad6e544dc4b9563b63e73c80cb50198edd74843aa4e0d91fe3c",
			    "outside": undefined,
			    "root": "sha256:cafe13fd6b530332ac3f12e795c9dd75f4b212378dea8c2eab55983e73cf8cb3",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:75a90bee55e0e69e90cb2a69ee2be09ac734020c9f32c4469355a7fd848d2c1a",
			  },
			}
		`)
	})
})
