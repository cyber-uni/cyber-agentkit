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
 *
 * Recorded again once, when tool keys left the hashes (cyber-agentkit#963): these fixtures hold some. With those keys
 * taken out of the fixtures, the code before and after that change gives the same hashes.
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
			    "audit": "sha256:ba05e7f840a60db8c17646f6e88e68b082ab2b1b5d91c185fb2e732bd14d4a4d",
			    "outside": {
			      "audit": "sha256:508d62b44ab77c3b06222414fd2550a116c6e3723ebff3a6d7ce8d7eac6a5860",
			      "root": "sha256:fdfdc526a1fab13d931ddaa13ecf1e2827e3d5a10c25bac4fd7eb59ed59b5d6a",
			      "write": "sha256:512e589db9066d17f90d1d2a09d4f53608f0d60656015b7ffc28434d11af0340",
			    },
			    "root": "sha256:b6f0ba771cf9d1baab2735a09ea6254aed6e32e75ac4d57ddc44137e5cc16eeb",
			    "trigger": "sha256:bb18f1fffbb097b6fa22852ce2c0b26ec69a9a5c1a660bf347cb09e918565b5c",
			    "write": "sha256:3b35cef7f6769bc03de6730023e589d92be1d3f24ce44eed7924de698a0bc9c2",
			  },
			  "comment, reference front": {
			    "audit": "sha256:f7393325e681f9de6c732f6be3100d720e75f107d7fbe64af9fa640ad2b713f2",
			    "outside": {
			      "audit": "sha256:221a5744595f01965e4b63dd89a134a9c938fa665130901350e10eb19ba67da5",
			      "root": "sha256:c3868211cacc91b65d37075739624fa551c02bb89bd070a0b9b215f7da3f18bc",
			      "write": "sha256:7770bc73ac0c37d5ef27a9a0cb5bdb196b8db82cdd47adba859a2b29ad8c00d3",
			    },
			    "root": "sha256:a3155838214c637963bea753ac1457fb862f95d39d571a9b393f491fc72c7fa3",
			    "trigger": "sha256:bb18f1fffbb097b6fa22852ce2c0b26ec69a9a5c1a660bf347cb09e918565b5c",
			    "write": "sha256:bb5d23f11a95f1db001dc60947b92443841dbf0a3aff829c6c8ca9fad1134afa",
			  },
			  "comment, reference plain": {
			    "audit": "sha256:dea5c5f6148311502e50a16de1b5558dc651d4c687776e5a3162dbf106176d6b",
			    "outside": {
			      "audit": "sha256:ab4a01b43a9341f4e89a9ce39fe728302935f5b7eaf063d5f89a88f39efb984b",
			      "root": "sha256:68dff1500f35378c26475c482d5122160c46a493b27cabebffe36b83024bb638",
			      "write": "sha256:91d9eebc61ec4bb3194f07fc5ee5e90c7d24208f328578accad0eda7be14b947",
			    },
			    "root": "sha256:3bac4c118ed944eed6ee633983407d1068906f96df8cc405d8342a19279bba6d",
			    "trigger": "sha256:bb18f1fffbb097b6fa22852ce2c0b26ec69a9a5c1a660bf347cb09e918565b5c",
			    "write": "sha256:f3174a88e152694014b4487edf169f35af11a38f89498863f13a214eb7d130c6",
			  },
			  "metadata, reference comment": {
			    "audit": "sha256:2848603168b82c1f17fe1cce0a1c6ab2edf44f0c59713be72566eff36849fd58",
			    "outside": {
			      "audit": "sha256:c7dbd91759f491e9cc45115090204bee3e2f648edf7cc429f1b358ad587ca78c",
			      "root": "sha256:01e38e3594ea74190b8ad018eddcfa93fec6959832228921e559dc5a536ecd7a",
			      "write": "sha256:44583744d8e28538879c15d59061acd3e6005631802b959545f5145d6df33fee",
			    },
			    "root": "sha256:a4dddf5cf1864a301cac72582c8a3f91af170f9adbb9d9f7898c652e456fbb79",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:f395376c7ee4c489918c4c83d19fc59705d102c6da3e3036cc973ca4fb7898a7",
			  },
			  "metadata, reference front": {
			    "audit": "sha256:6b533a4fbbac772dfc9b91ba80c0bfbd7ec4a4e0c283eeae43c2fd17beb575a4",
			    "outside": {
			      "audit": "sha256:c7dbd91759f491e9cc45115090204bee3e2f648edf7cc429f1b358ad587ca78c",
			      "root": "sha256:01e38e3594ea74190b8ad018eddcfa93fec6959832228921e559dc5a536ecd7a",
			      "write": "sha256:44583744d8e28538879c15d59061acd3e6005631802b959545f5145d6df33fee",
			    },
			    "root": "sha256:7f6bcc1f2fee133f854e476d92b0462f2956fc3c3339cc2e191b9ed3d311d03b",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:98a7ae6223304dafd07be8b13b2d431e5169a00f3eadb6dc466078b5b48b5695",
			  },
			  "metadata, reference plain": {
			    "audit": "sha256:934b559961d0d765106217c4b4341cf6cebc0beae1b0e41b09ace51a5332d0a4",
			    "outside": {
			      "audit": "sha256:ab4a01b43a9341f4e89a9ce39fe728302935f5b7eaf063d5f89a88f39efb984b",
			      "root": "sha256:68dff1500f35378c26475c482d5122160c46a493b27cabebffe36b83024bb638",
			      "write": "sha256:91d9eebc61ec4bb3194f07fc5ee5e90c7d24208f328578accad0eda7be14b947",
			    },
			    "root": "sha256:b945e5b6473a636c07cf12b5c21bdd19d9a622c43d4f902039bdc736255787fd",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:5c2c43470e0e95b4ec9175ecae52d5005cb018eb94a7c347234b34bbda8af458",
			  },
			  "none, reference comment": {
			    "audit": "sha256:5d1dc4c33d63a2a47bfa84e4857d3e825a19491f57d011fd3be884575bca48e0",
			    "outside": undefined,
			    "root": "sha256:7d222ae32e3ef820d886058c2c6eb940162ff005ef0faa9cea2e19a5313f2d3b",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:7e9a5c869ecdeee456f9a02ecb52abc09e2507adf5eafeb40f5a377f86e8798e",
			  },
			  "none, reference front": {
			    "audit": "sha256:4e138651c540a37fcb6a326c49d0b02969d9b2894fc34129af5f30d364a31213",
			    "outside": undefined,
			    "root": "sha256:80a81a7637ea3f1ba843f495c8f9e9f0e692afbef4737cca96e16a3aab3da901",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:c0abc5f1851b6278c93222b51cda087bdc25282ca25b5b06f173d488d12473d6",
			  },
			  "none, reference plain": {
			    "audit": "sha256:bf811599a9fd6488ba3df6bc910796679ec10be1960787865c8cc1793d595740",
			    "outside": undefined,
			    "root": "sha256:4a4e27c2255359cd20b6d83be92e96dcc25c02387e5891b7d7697d0882d5eb59",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:ba76046c6b3c038a98b80281c13bf22010bc5f3a74eed3ed3adbaaa6841d02f1",
			  },
			}
		`)
	})
})
