// @ts-check

import { existsSync, readdirSync } from 'node:fs'
import { satteri } from '@astrojs/markdown-satteri'
import starlight from '@astrojs/starlight'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'
import { buildRedirects } from './scripts/redirects.mjs'
import { normalizeBase, PRODUCTION_BASE, rewriteBasePlugin } from './scripts/rewrite-base.mjs'

// The site is served at PRODUCTION_BASE. PR previews are built with SITE_BASE set to their own prefix, such as
// `/cyber-agentkit/pr-preview/pr-12/` (repobuddy/.github's pnpm-pages-preview.yml sets it).
const base = normalizeBase(process.env.SITE_BASE ?? PRODUCTION_BASE)

// The sidebar entries of each package under `src/content/docs/packages/`: the overview and the install page open
// the sidebar, and the plugin (skills, requires), the library API, and the CLI close it. A new package needs no
// entry here.
const docs = new URL('./src/content/docs/packages/', import.meta.url)
const packages = readdirSync(docs, { withFileTypes: true })
	.filter((entry) => entry.isDirectory())
	.map(({ name }) => {
		const dir = `packages/${name}`
		const reference = [
			{ label: 'Skills', items: [{ autogenerate: { directory: `${dir}/skills` } }] },
			...(existsSync(new URL(`${name}/requires.md`, docs)) ? [{ slug: `${dir}/requires` }] : []),
			{ slug: `${dir}/library` },
			{
				label: 'CLI',
				items: [
					{
						autogenerate: { directory: `${dir}/cli` },
					},
				],
			},
		]
		return { start: [{ slug: dir }, { slug: `${dir}/install` }], reference }
	})

export default defineConfig({
	site: 'https://cyber-uni.github.io',
	base,
	// One entry per moved page, from PAGE_MAP in scripts/redirects.mjs.
	redirects: buildRedirects(undefined, base),
	markdown: {
		// Content hard-codes PRODUCTION_BASE links because Starlight does not rewrite them; follow `base`.
		processor: satteri({ mdastPlugins: [rewriteBasePlugin({ to: base })] }),
	},
	vite: { plugins: [tailwindcss()] },
	integrations: [
		starlight({
			title: 'cyber-agentkit',
			description:
				'Detect which AI agent harness is running, such as Claude Code, Cursor, Codex, or Copilot CLI, and query what it holds.',
			// The cyber-* family mark: a shared command reticle around a per-package glyph. The favicon
			// self-themes under `prefers-color-scheme`. The header logo cannot, because Starlight switches
			// on `data-theme`, so it ships as a light and dark pair.
			favicon: '/img/logo.svg',
			logo: { light: './src/assets/logo-light.svg', dark: './src/assets/logo-dark.svg', alt: 'cyber-agentkit' },
			customCss: ['./src/styles/global.css'],
			// Rewrites the home page's hero links, which are frontmatter, to `base`.
			routeMiddleware: './src/route-middleware.ts',
			social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/cyber-uni/cyber-agentkit' }],
			sidebar: [
				...packages.flatMap(({ start }) => start),
				{
					label: 'Agent configuration',
					items: [
						{ label: 'Overview', slug: 'agent-configuration/overview' },
						{
							label: 'Instructions',
							items: [
								{ label: 'Purpose', slug: 'agent-configuration/instruction-purpose' },
								{ label: 'Target', slug: 'agent-configuration/instruction-target' },
							],
						},
						{
							label: 'Skills',
							items: [
								{ label: 'Overview', slug: 'agent-configuration/skills/overview' },
								{ label: 'Responsibility', slug: 'agent-configuration/skills/responsibility' },
								{ label: 'Commands', slug: 'agent-configuration/skills/commands' },
								{ label: 'Name-only Skill', slug: 'agent-configuration/skills/name-only-skill' },
								{ label: 'Router Skill', slug: 'agent-configuration/skills/router-skill' },
								{ label: 'Gateway Skill', slug: 'agent-configuration/skills/gateway-skill' },
								{ label: 'Persona', slug: 'agent-configuration/skills/persona' },
								{ label: 'Governances', slug: 'agent-configuration/skills/governances' },
								{ label: 'Disciplines', slug: 'agent-configuration/skills/disciplines' },
							],
						},
					],
				},
				{
					label: 'Instruction language (AIL)',
					items: [
						{ label: 'What AIL is', slug: 'instruction-language' },
						{ label: 'Getting started', slug: 'instruction-language/start' },
						{ label: 'Ids and addresses', slug: 'instruction-language/ids' },
						{ label: 'Dependencies and mentions', slug: 'instruction-language/references' },
						{ label: 'AIL in skills and AGENTS.md', slug: 'instruction-language/files' },
						{ label: 'Commands and CI', slug: 'instruction-language/editing' },
						{ label: 'Syntax reference', slug: 'instruction-language/syntax' },
					],
				},
				{
					label: 'Customization',
					items: [
						{ label: 'Customize a skill without forking it', slug: 'reference-system' },
						{ label: 'Kinds of guide', slug: 'reference-system/kinds' },
						{ label: 'How extend and override work', slug: 'reference-system/resolution' },
						{ label: 'Interfaces and implementations', slug: 'reference-system/interfaces' },
						{ label: 'Capability guides and blueprints', slug: 'reference-system/capabilities' },
						{ label: 'Contracts', slug: 'reference-system/contracts' },
						{ label: 'Customizing a guide', slug: 'reference-system/customizing' },
						{ label: 'Changing one rule of a guide', slug: 'reference-system/changing-one-rule' },
						{ label: 'Writing guides', slug: 'reference-system/authoring' },
						{ label: 'Checking guides', slug: 'reference-system/checking' },
						{ label: 'The reference command', slug: 'reference-system/command' },
						{ label: 'Migrating from version 1', slug: 'reference-system/migrating' },
					],
				},
				{
					label: 'Skill testing',
					items: [
						{ label: 'What skill testing is', slug: 'skill-testing' },
						{ label: 'Writing eval cases', slug: 'skill-testing/cases' },
						{ label: 'How a test runs', slug: 'skill-testing/runs' },
						{ label: 'Results and the expected result', slug: 'skill-testing/results' },
						{ label: 'When a case fails', slug: 'skill-testing/failures' },
						{ label: 'The skill test commands', slug: 'skill-testing/command' },
					],
				},
				{
					label: 'Registry',
					items: [
						{ label: 'All entries', slug: 'registry' },
						{
							label: 'Interfaces',
							items: [{ label: 'Registry', slug: 'interface-registry' }, { autogenerate: { directory: 'interfaces' } }],
						},
						{
							label: 'Capability references',
							items: [
								{ label: 'Registry', slug: 'capability-registry' },
								{ autogenerate: { directory: 'capabilities' } },
							],
						},
					],
				},
				{
					label: 'Concepts',
					items: [
						{ label: 'Harness detection', slug: 'concepts/harness-detection' },
						{ label: 'Verbs and skill names', slug: 'concepts/verbs' },
						{ label: 'Content hash', slug: 'concepts/content-hash' },
					],
				},
				...packages.flatMap(({ reference }) => reference),
			],
		}),
	],
})
