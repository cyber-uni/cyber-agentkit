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
		'---\ndescription: Writes.\nmetadata:\n  # a note\n  ail: "0.1"\n  ail.depends: ../SKILL.md#style, missing.md\n  sdd.state: x\n---\n\n# Write\n\nFollow [the style guide](style.md).\n',
	'references/audit.md': '<!-- ail 0.1; sdd.state: x; depends: shared.md#b -->\n\n# Audit\n\nStyle.\n',
	'references/style.md': '# Style\r\n\r\nNot opted in.\r\n',
	'references/plain.md': '\uFEFF<!--  ail 0.1;depends: style.md  -->\r\n# Plain\r\n\r\n## P\r\n<!-- ail id: p -->\r\n',
	'references/guide.md':
		'---\nname: guide\ndescription: A guide.\nmetadata: { ail: "0.1", other: imports.ctl }\n---\n# Guide\n\n## One\n<!-- ail id: one; imports.ctl: x.md -->\n\nFirst.\n',
	'references/shared.md':
		'<!-- toc: false -->\n<!-- ail 0.1 -->\n<!-- ail sdd.state: y -->\n\n# Shared\n\n## A\n<!-- ail id: a -->\n\nText.\n\n## B\n<!-- ail id: b -->\n\nMore.\n',
}

const voice = {
	front:
		'---\ndescription: Voice.\nimplements: a.b@1\nmetadata:\n  ail: "0.1"\n  x: y\n---\n\n# Voice\n\n## Tone\n<!-- ail id: tone -->\n\nTone.\n',
	comment: '<!-- ail 0.1; depends: #tone -->\n# Voice\n\n## Tone\n<!-- ail id: tone -->\n\nTone.\n',
	plain: '# Voice\n\nSee [the linked](linked.md).\n\n## Tone\n\nTone.\n',
}

const skillFront = {
	metadata: `---\nname: release-notes\ndescription: Notes.\nmetadata:\n  ail: "0.1"\n  ail.depends: "#style"\n  references: voice.guide\n---\n`,
	comment: '<!-- ail 0.1; depends: #style -->\n',
	none: '---\nname: release-notes\ndescription: Notes.\nmetadata:\n  references: voice.guide\n---\n',
}

const hashed = (front: keyof typeof skillFront, reference: keyof typeof voice) => {
	const skill = makeSkill({
		'SKILL.md': `${skillFront[front]}${router}`,
		...references,
		'evals/evals.yaml': evals,
		'evals/write/evals.yaml': writeEvals,
		'evals/audit/evals.yaml': auditEvals,
		'evals/write/shared.md': '<!-- ail 0.1 -->\n# In the eval folder\n',
	})
	// The folder a run resolves the reference from, whose linked file opts in.
	const folder = join(tempFolder('pinned-'), 'references')
	mkdirSync(dirname(join(folder, 'linked.md')), { recursive: true })
	writeFileSync(join(folder, 'linked.md'), '---\nmetadata:\n  ail: "0.1"\n---\n# Linked\n')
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
			    "audit": "sha256:a382ad98cc07182162b53b76f5af3d16e6d25ebd84f194d5aa1bd16cd6fb2599",
			    "outside": {
			      "audit": "sha256:508d62b44ab77c3b06222414fd2550a116c6e3723ebff3a6d7ce8d7eac6a5860",
			      "root": "sha256:fdfdc526a1fab13d931ddaa13ecf1e2827e3d5a10c25bac4fd7eb59ed59b5d6a",
			      "write": "sha256:512e589db9066d17f90d1d2a09d4f53608f0d60656015b7ffc28434d11af0340",
			    },
			    "root": "sha256:2d0e1d15deca562dbf608a71a79fd43cb67978d67e60735c9c7256aecffbca78",
			    "trigger": "sha256:bb18f1fffbb097b6fa22852ce2c0b26ec69a9a5c1a660bf347cb09e918565b5c",
			    "write": "sha256:50763b8ae8df4587b27c4b86ed111a938b71d7eeb8b463fa312dce28f455f2b6",
			  },
			  "comment, reference front": {
			    "audit": "sha256:3f593d6a36436b8a95a3da32ff21dc12c73c89b47a6c385e14eab42526668a2d",
			    "outside": {
			      "audit": "sha256:221a5744595f01965e4b63dd89a134a9c938fa665130901350e10eb19ba67da5",
			      "root": "sha256:c3868211cacc91b65d37075739624fa551c02bb89bd070a0b9b215f7da3f18bc",
			      "write": "sha256:7770bc73ac0c37d5ef27a9a0cb5bdb196b8db82cdd47adba859a2b29ad8c00d3",
			    },
			    "root": "sha256:2f6fa19fb68e457eaca22609aa4566e2a3e5b3925466a4f6135a25123c4fe771",
			    "trigger": "sha256:bb18f1fffbb097b6fa22852ce2c0b26ec69a9a5c1a660bf347cb09e918565b5c",
			    "write": "sha256:aae53c375025470abe06c605450bfb64f26b8544cd3277677fdf8df8c1296aca",
			  },
			  "comment, reference plain": {
			    "audit": "sha256:6edb8e7dc8054d0b46486c261de00b2022ae47755a06a367a8e8731f0d8b7819",
			    "outside": {
			      "audit": "sha256:ab4a01b43a9341f4e89a9ce39fe728302935f5b7eaf063d5f89a88f39efb984b",
			      "root": "sha256:68dff1500f35378c26475c482d5122160c46a493b27cabebffe36b83024bb638",
			      "write": "sha256:91d9eebc61ec4bb3194f07fc5ee5e90c7d24208f328578accad0eda7be14b947",
			    },
			    "root": "sha256:fad62bb42514aa5001ea4a70989eccd588dba6408b3c7316dcf34c3ca8132edb",
			    "trigger": "sha256:bb18f1fffbb097b6fa22852ce2c0b26ec69a9a5c1a660bf347cb09e918565b5c",
			    "write": "sha256:2dd454613b15bf9c38f556cd2947ba958e85e5593112ba9112c792fb7c839b28",
			  },
			  "metadata, reference comment": {
			    "audit": "sha256:45a474a3ac95060922ef116412518dda2dac975df8632b5f4cbb6688821b383c",
			    "outside": {
			      "audit": "sha256:c7dbd91759f491e9cc45115090204bee3e2f648edf7cc429f1b358ad587ca78c",
			      "root": "sha256:01e38e3594ea74190b8ad018eddcfa93fec6959832228921e559dc5a536ecd7a",
			      "write": "sha256:44583744d8e28538879c15d59061acd3e6005631802b959545f5145d6df33fee",
			    },
			    "root": "sha256:6f8490ea8a4965161760b02c4000b97918a7f541fa122b00628c63b59dc311f0",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:3d2645c1c19b804dbbbc6985b0175fbede31d7f9dd9801ab7b0beea4e6a96097",
			  },
			  "metadata, reference front": {
			    "audit": "sha256:fca4d7263c92fe93f588864d3fb73bdd04135d4a99aa35d87f5bf805734938ec",
			    "outside": {
			      "audit": "sha256:c7dbd91759f491e9cc45115090204bee3e2f648edf7cc429f1b358ad587ca78c",
			      "root": "sha256:01e38e3594ea74190b8ad018eddcfa93fec6959832228921e559dc5a536ecd7a",
			      "write": "sha256:44583744d8e28538879c15d59061acd3e6005631802b959545f5145d6df33fee",
			    },
			    "root": "sha256:856f9dc2730208264e332b6e014b5d40f7ad2cb2b746fcf43fd1c038760d8ef5",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:96f025312ef327d47d6f00eebf6fa138c8c85e487aac4e87cefae2a98d992b35",
			  },
			  "metadata, reference plain": {
			    "audit": "sha256:cc05ff231aa1c87d6d3fb2db9da3a7866b272a1d03a97608532bf2c8de794c26",
			    "outside": {
			      "audit": "sha256:ab4a01b43a9341f4e89a9ce39fe728302935f5b7eaf063d5f89a88f39efb984b",
			      "root": "sha256:68dff1500f35378c26475c482d5122160c46a493b27cabebffe36b83024bb638",
			      "write": "sha256:91d9eebc61ec4bb3194f07fc5ee5e90c7d24208f328578accad0eda7be14b947",
			    },
			    "root": "sha256:4fa7987dbe8e4ac32bc809a32692b54b786ddd1a2d5548f759a5ef25334957e1",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:3840a5bdb34157d2a8090f11f79c7f1fdd174cf7c10c4880a8464daee08f2fd0",
			  },
			  "none, reference comment": {
			    "audit": "sha256:fa65187df86b86a716447145bb53e2c133f29cf1a7b56de2f55945fb218104d3",
			    "outside": undefined,
			    "root": "sha256:156f5928b0cde6a5be4719041abdb375faf2e739d191b6c3e1631f4e02642d89",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:984e8adaa90b9e8f1e421e386ba1e3ed928d9c9e0c9e4cb1e9d73abafd291895",
			  },
			  "none, reference front": {
			    "audit": "sha256:aefd8bdae20fcb191b952afd8ece57b744115eaf597d0a3c1ecd1cb231702cee",
			    "outside": undefined,
			    "root": "sha256:ee3140e4b3c2a585fb19115db3e2741d230e13092fdaf85c212de46813f40bf9",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:4572f00505c6bffd5d8993af961331927825a3e878041fe15094678601f18d60",
			  },
			  "none, reference plain": {
			    "audit": "sha256:d256a8bfda2675d4885bc2fdf287d2ee07793a042078cbdb8d4b77813dafec63",
			    "outside": undefined,
			    "root": "sha256:d9cb4c1fa8da7cb2596fee9f63ffe839f2abf8e84fb09882d051b55d25591f79",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:2483b3961870a405e4db666a4034682bd824dbb10994fd23553bae8a8c661a56",
			  },
			}
		`)
	})
})
