/**
 * Prettier's Markdown formatting of each design example after `instruction format` formatted it (instruction-format R41),
 * in the order `designExamples()` gives them. Generated once with Prettier 3.10.3 (`prettier --parser markdown`) from a
 * scratch install, since the repository does not depend on Prettier: format each example as the test does, run Prettier
 * over the result, and paste its output here. Regenerate it when a design example changes.
 */
export const prettierVersion = '3.10.3'

export const prettierOfFormattedExamples: { section: string; text: string }[] = [
	{ section: 'Opt-in', text: '---\nname: example-skill\ndescription: ...\nmetadata:\n  ail: "1.0"\n---\n' },
	{ section: 'Opt-in', text: '<!-- ail 1.0 -->\n\n# AGENTS.md\n' },
	{
		section: 'Section identifiers',
		text: '<!-- ail 1.0 -->\n\n## Implementation notes\n\n<!-- ail id: impl-notes -->\n',
	},
	{
		section: 'Section identifiers',
		text: '<!-- ail 1.0 -->\n\n## Commit Discipline\n\n<!-- ail id: commit-discipline -->\n\n### References\n\n<!-- ail id: references -->\n\n## Skills\n\n<!-- ail id: skills -->\n\n### References\n\n<!-- ail id: references -->\n',
	},
	{
		section: 'Section identifiers',
		text: '<!-- ail 1.0 -->\n\n## Implementation notes\n\n<!-- ail id: impl-notes -->\n\n- UC7.1 Two sections share the namespace and the bare id under one parent: the duplicate is reported.\n  <!-- ail id: UC7.1; sdd.state: induced; sdd.from: R5, R27 -->\n',
	},
	{
		section: 'Dependency edges',
		text: '<!-- ail 1.0 -->\n\n# Notes\n\n## Implementation notes\n\n<!-- ail id: impl-notes; depends: references/api.md, #setup, src/client.ts -->\n\n## Setup\n\n<!-- ail id: setup -->\n',
	},
]
