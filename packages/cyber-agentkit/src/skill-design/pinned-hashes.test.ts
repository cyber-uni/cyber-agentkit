import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { type InputOptions, inputHashes } from './input-hashes.js'
import { makeSkill, runReference } from './skill-design.fixtures.js'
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
	const folder = join(mkdtempSync(join(tmpdir(), 'pinned-')), 'references')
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
			    "audit": "sha256:e6791e79c814ffa89d9d4e21055b3c539f527f481e5b39cc8db2a80e1edc6df8",
			    "outside": {
			      "audit": "sha256:018cd63fff7bafb6cdfc20a7c3aa7e57e37e66884de6e5186da69ddbcbe56dc7",
			      "root": "sha256:c2fbc99da5c8565c779f4d6be237c8afea932db8648369b97631e0937679b5ff",
			      "write": "sha256:148bf1075868036d007183f3ab95544f8857f2c5d07093bfe38484b882ae333f",
			    },
			    "root": "sha256:867d2d55d6a78d35c0440da9d211df29ef4a8760fd6708ec0d9e0c45be4d723d",
			    "trigger": "sha256:bb18f1fffbb097b6fa22852ce2c0b26ec69a9a5c1a660bf347cb09e918565b5c",
			    "write": "sha256:85bc4e069c318cbc3cead0e3c2e4a8d12e467b87e68ceff02950b2d0e0f94b65",
			  },
			  "comment, reference front": {
			    "audit": "sha256:1c919b136050c67f6f8ca0b864108ca3acab8f5cf59590501c0b9330a2161c08",
			    "outside": {
			      "audit": "sha256:3ccdffac86c9f217e12dbbd6fc369b3407f04d29054abc49b3ebb9ce0c73e655",
			      "root": "sha256:0148671f1e3355154b9ef302d3508a8cabec64f581f3d31700f870ce03df9422",
			      "write": "sha256:800c8f59cd25e0672c47c799c5fdb0cd4bd41e253869542878bb45bb3a36195b",
			    },
			    "root": "sha256:6978aa63d3fa4c4ebe7b294262b97a9e56c34d048b622ec4c7fefb058e5c12a2",
			    "trigger": "sha256:bb18f1fffbb097b6fa22852ce2c0b26ec69a9a5c1a660bf347cb09e918565b5c",
			    "write": "sha256:5693aceb3d3ec9f5fea5bdf3b3aadde30565b83703fda434faa9012d9d51236c",
			  },
			  "comment, reference plain": {
			    "audit": "sha256:28479ad360a1ce4ef06cfe2315cf790312addb290393d09ac997ce03747943a6",
			    "outside": {
			      "audit": "sha256:b6277599020b4fab2fb5f3314bb11f994eff8b7a37d84381369635b8a7210e15",
			      "root": "sha256:aeea79af7ad4e9683b92a27730f68a2d3e8ac658f73dfa0f852ce42b42d013c8",
			      "write": "sha256:5103e851a607dd9f5a7438ff37a545a59914c78d01b84883764a864b8db8b47b",
			    },
			    "root": "sha256:c7c3622b3d9445ab23a8f2c0eeb34ad425e38f651727eb3f268afe80d65ec29a",
			    "trigger": "sha256:bb18f1fffbb097b6fa22852ce2c0b26ec69a9a5c1a660bf347cb09e918565b5c",
			    "write": "sha256:5799a788a8e3826d68b419870939094112b6a95fac6f2d148c2940389a64eb16",
			  },
			  "metadata, reference comment": {
			    "audit": "sha256:a9a090add104f22b507b0502fd8a3ebb1606602e6709f46c5cfdb167c6f34f36",
			    "outside": {
			      "audit": "sha256:2a675187919ad67e0636aa7775f79abea357898a45e8db1b02f32c466ca5a52e",
			      "root": "sha256:bd75c8bac1885c88d9ef2864c6215b14ca8c80e350163b2beeeebf8592445af0",
			      "write": "sha256:a2f3f6f96a7caec4a5d86bec1e1ff563957803c701fe193f8e920ea07675f8a2",
			    },
			    "root": "sha256:5f1857b80b1816b0cb2a801aa56805367fe5952adf44049b9c92a6858cc62b20",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:5baa0c73d4892681f4ab7f11a773791719152b90b6bffe1e935b64d0bfc6b42b",
			  },
			  "metadata, reference front": {
			    "audit": "sha256:249277f69e258b67b2361da8e77906e9d32bb1b55906ecb13f6b2d748a7c5043",
			    "outside": {
			      "audit": "sha256:2a675187919ad67e0636aa7775f79abea357898a45e8db1b02f32c466ca5a52e",
			      "root": "sha256:bd75c8bac1885c88d9ef2864c6215b14ca8c80e350163b2beeeebf8592445af0",
			      "write": "sha256:a2f3f6f96a7caec4a5d86bec1e1ff563957803c701fe193f8e920ea07675f8a2",
			    },
			    "root": "sha256:984e818b666b0f472dfb3c5faaa4cd0076eec9b8eb583363921fdf247e249e29",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:0853f13838a8d89f522acd9d43058ec1cf9f4cee34de574fdab92e5b32c08854",
			  },
			  "metadata, reference plain": {
			    "audit": "sha256:82d722c52d3c7578f7ad95fa89e5cf2d9d8d9f4de41f1cee19bcba95fad2e83a",
			    "outside": {
			      "audit": "sha256:b6277599020b4fab2fb5f3314bb11f994eff8b7a37d84381369635b8a7210e15",
			      "root": "sha256:aeea79af7ad4e9683b92a27730f68a2d3e8ac658f73dfa0f852ce42b42d013c8",
			      "write": "sha256:5103e851a607dd9f5a7438ff37a545a59914c78d01b84883764a864b8db8b47b",
			    },
			    "root": "sha256:2a9c1842ca69e4aa25aeb85529b05e05c8137887b4211f529c7f781988e13b33",
			    "trigger": "sha256:4230cd62cbd5bb1a770e36aaf2b040e68a70296e45baf49244f57a4dd654ab9b",
			    "write": "sha256:3cf6ae499205adb01e45ddbe9507c8c8bd4694b1330d49384ed4b0c2f6ca02f1",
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
