/**
 * Prettier's Markdown formatting around `instruction format` (instruction-format R41), recorded once with Prettier 3.10.3
 * (`prettier --parser markdown`) from a scratch install, since the repository does not depend on Prettier. Each run holds
 * an input; `formatted`, what format writes for it; `prettierOfFormatted`, Prettier's output of that; `prettier`,
 * Prettier's output of the input; and `prettierOfFormattedPrettier`, Prettier's output of what format writes for
 * `prettier`. The design's examples come first, in the order `designExamples()` gives them, read after the opt-in
 * comment when they have none, then one file per case R41 names. Regenerate the runs when a design example, a case, or
 * format's output changes: format each input as the test does and run Prettier over each text named above.
 */
export const prettierVersion = '3.10.3'

/** One input and what format and Prettier write for it, as the comment above says. */
export type PrettierRun = {
	name: string
	input: string
	formatted: string
	prettierOfFormatted: string
	prettier: string
	prettierOfFormattedPrettier: string
}

export const prettierRuns: PrettierRun[] = [
	{
		name: 'design: Opt-in',
		input: '---\nname: example-skill\ndescription: ...\nmetadata:\n  ail: "1.0"\n---\n',
		formatted: '---\nname: example-skill\ndescription: ...\nmetadata:\n  ail: "1.0"\n---\n',
		prettierOfFormatted: '---\nname: example-skill\ndescription: ...\nmetadata:\n  ail: "1.0"\n---\n',
		prettier: '---\nname: example-skill\ndescription: ...\nmetadata:\n  ail: "1.0"\n---\n',
		prettierOfFormattedPrettier: '---\nname: example-skill\ndescription: ...\nmetadata:\n  ail: "1.0"\n---\n',
	},
	{
		name: 'design: Opt-in',
		input: '<!-- ail 1.0 -->\n# AGENTS.md\n',
		formatted: '<!-- ail 1.0 -->\n\n# AGENTS.md\n',
		prettierOfFormatted: '<!-- ail 1.0 -->\n\n# AGENTS.md\n',
		prettier: '<!-- ail 1.0 -->\n\n# AGENTS.md\n',
		prettierOfFormattedPrettier: '<!-- ail 1.0 -->\n\n# AGENTS.md\n',
	},
	{
		name: 'design: Section identifiers',
		input: '<!-- ail 1.0 -->\n# AGENTS.md\n\n## Commit Discipline\n\n### References\n\n## Skills\n\n### References\n',
		formatted:
			'<!-- ail 1.0 -->\n\n# AGENTS.md\n\n## Commit Discipline\n\n### References\n\n## Skills\n\n### References\n',
		prettierOfFormatted:
			'<!-- ail 1.0 -->\n\n# AGENTS.md\n\n## Commit Discipline\n\n### References\n\n## Skills\n\n### References\n',
		prettier:
			'<!-- ail 1.0 -->\n\n# AGENTS.md\n\n## Commit Discipline\n\n### References\n\n## Skills\n\n### References\n',
		prettierOfFormattedPrettier:
			'<!-- ail 1.0 -->\n\n# AGENTS.md\n\n## Commit Discipline\n\n### References\n\n## Skills\n\n### References\n',
	},
	{
		name: 'design: Section identifiers',
		input:
			'<!-- ail 1.0 -->\n## Implementation notes\n\n- **UC7.1** Two sections share the namespace and the bare id under one parent: the duplicate is reported.\n  <!-- ail sdd.from: R5, R27 -->\n\n**R7** Keep one public type per file.\n',
		formatted:
			'<!-- ail 1.0 -->\n\n## Implementation notes\n\n- **UC7.1** Two sections share the namespace and the bare id under one parent: the duplicate is reported.\n  <!-- ail sdd.from: R5, R27 -->\n\n**R7** Keep one public type per file.\n',
		prettierOfFormatted:
			'<!-- ail 1.0 -->\n\n## Implementation notes\n\n- **UC7.1** Two sections share the namespace and the bare id under one parent: the duplicate is reported.\n  <!-- ail sdd.from: R5, R27 -->\n\n**R7** Keep one public type per file.\n',
		prettier:
			'<!-- ail 1.0 -->\n\n## Implementation notes\n\n- **UC7.1** Two sections share the namespace and the bare id under one parent: the duplicate is reported.\n  <!-- ail sdd.from: R5, R27 -->\n\n**R7** Keep one public type per file.\n',
		prettierOfFormattedPrettier:
			'<!-- ail 1.0 -->\n\n## Implementation notes\n\n- **UC7.1** Two sections share the namespace and the bare id under one parent: the duplicate is reported.\n  <!-- ail sdd.from: R5, R27 -->\n\n**R7** Keep one public type per file.\n',
	},
	{
		name: 'design: Dependency edges',
		input:
			'<!-- ail 1.0 -->\n\n# Notes\n\n## Implementation notes\n\n<!-- ail depends: references/api.md, #setup, src/client.ts -->\n\n## Setup\n',
		formatted:
			'<!-- ail 1.0 -->\n\n# Notes\n\n## Implementation notes\n\n<!-- ail depends: references/api.md, #setup, src/client.ts -->\n\n## Setup\n',
		prettierOfFormatted:
			'<!-- ail 1.0 -->\n\n# Notes\n\n## Implementation notes\n\n<!-- ail depends: references/api.md, #setup, src/client.ts -->\n\n## Setup\n',
		prettier:
			'<!-- ail 1.0 -->\n\n# Notes\n\n## Implementation notes\n\n<!-- ail depends: references/api.md, #setup, src/client.ts -->\n\n## Setup\n',
		prettierOfFormattedPrettier:
			'<!-- ail 1.0 -->\n\n# Notes\n\n## Implementation notes\n\n<!-- ail depends: references/api.md, #setup, src/client.ts -->\n\n## Setup\n',
	},
	{
		name: 'an annotation directly before the next heading (R22)',
		input: '<!-- ail 1.0 -->\n\n# T\n\n## A\n<!-- ail owner: a -->\n## B\n<!-- ail owner: b -->\n\nBody.\n',
		formatted: '<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n## B\n\n<!-- ail owner: b -->\n\nBody.\n',
		prettierOfFormatted:
			'<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n\n## B\n\n<!-- ail owner: b -->\n\nBody.\n',
		prettier: '<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n\n## B\n\n<!-- ail owner: b -->\n\nBody.\n',
		prettierOfFormattedPrettier:
			'<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n\n## B\n\n<!-- ail owner: b -->\n\nBody.\n',
	},
	{
		name: "text before the file's comment (R23)",
		input: 'Intro.\n\n<!-- ail 1.0 -->\n# T\n\n## A\n<!-- ail owner: a -->\nBody.\n',
		formatted: 'Intro.\n\n<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\nBody.\n',
		prettierOfFormatted: 'Intro.\n\n<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n\nBody.\n',
		prettier: 'Intro.\n\n<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n\nBody.\n',
		prettierOfFormattedPrettier: 'Intro.\n\n<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n\nBody.\n',
	},
	{
		name: 'an annotation directly followed by a comment that is not an annotation (R42)',
		input: '<!-- ail 1.0 -->\n\n# T\n\n## A\n<!-- ail owner: a -->\n<!-- toc -->\n\nBody.\n',
		formatted: '<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n<!-- toc -->\n\nBody.\n',
		prettierOfFormatted: '<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n<!-- toc -->\n\nBody.\n',
		prettier: '<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n<!-- toc -->\n\nBody.\n',
		prettierOfFormattedPrettier: '<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n<!-- toc -->\n\nBody.\n',
	},
	{
		name: 'a managed region opened right after an annotation (R42)',
		input:
			'<!-- ail 1.0 -->\n\n# T\n\n## A\n<!-- ail owner: a -->\n<!-- BEGIN managed -->\nText.\n<!-- END managed -->\n',
		formatted:
			'<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n<!-- BEGIN managed -->\nText.\n<!-- END managed -->\n',
		prettierOfFormatted:
			'<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n<!-- BEGIN managed -->\n\nText.\n<!-- END managed -->\n',
		prettier:
			'<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n<!-- BEGIN managed -->\n\nText.\n<!-- END managed -->\n',
		prettierOfFormattedPrettier:
			'<!-- ail 1.0 -->\n\n# T\n\n## A\n\n<!-- ail owner: a -->\n<!-- BEGIN managed -->\n\nText.\n<!-- END managed -->\n',
	},
]
