import { readFileSync } from 'node:fs'
import { parseDocument as parseYaml, Scalar, YAMLMap } from 'yaml'
import { capabilityTemplate } from './reference-capabilities.js'
import { frontmatterPattern, parseDocument, parseSections, withoutMark } from './reference-document.js'
import { ReferenceFailure } from './reference-error.js'
import type { InterfaceSection, ReferenceInterface } from './reference-interface.js'

/** No `#` title: `patch` matches by heading path, so a title would hold every section under it. */
export const defaultTemplate: string = `---
description: What this reference covers, and when an agent should read it.
tags: [topic]
---

## Overview

Write the guidance here. Give each topic its own top-level \`##\` section.
`

export type Template = { content: string; metadata: Record<string, unknown>; body: string }

/** A section and the sections it lists, one heading level down, each stubbed. */
function stubSection({ heading, holds, sections }: InterfaceSection, level: number): string {
	const own = `${'#'.repeat(level)} ${heading}\n\n**Unsupported.** ${holds ?? 'Replace this line with the section, or say in one sentence why it is not supported.'}\n`
	return [own, ...(sections ?? []).map((nested) => stubSection(nested, level + 1))].join('\n')
}

/**
 * The interface's sections as `##` headings, in order, each stubbed `**Unsupported.**` followed by
 * the line saying what it holds (R28); a section the interface says nothing of asks for the section.
 * A section's own listed sections follow it as `###` headings, stubbed the same way (#452).
 */
export function implementationTemplate(iface: ReferenceInterface): Template {
	const sections = iface.sections.map((section) => stubSection(section, 2))
	return parseTemplate(
		`---\ndescription: What this ${iface.id} implementation covers, and when an agent should read it.\nimplements: ${iface.id}@${iface.version}\n---\n\n${sections.join('\n')}`,
		`the ${iface.id} interface`,
	)
}

/** What `create <system>.capabilities` writes with no `--template` (R140): System, Detect, and Verified, stubbed. */
export function capabilityReferenceTemplate(system: string): Template {
	return parseTemplate(capabilityTemplate(system), `the ${system}.capabilities stub`)
}

export function readTemplate(path: string | undefined): Template {
	if (path === undefined) return parseTemplate(defaultTemplate, 'the default template')
	let content: string
	try {
		content = readFileSync(path, 'utf8')
	} catch (error) {
		throw new ReferenceFailure('template-invalid', `cannot read the template ${path}: ${(error as Error).message}`, {
			details: { path },
		})
	}
	return parseTemplate(content, `the template ${path}`)
}

function parseTemplate(content: string, label: string): Template {
	let mapping = true
	const { metadata, body } = parseDocument(content, () => {
		mapping = false
	})
	// `load` would drop such frontmatter, so the reference would lose every key in it.
	if (!mapping) throw new ReferenceFailure('template-invalid', `${label} has frontmatter that is not a YAML mapping.`)
	return { content, metadata, body }
}

/**
 * A title: the top level is a single heading holding every other one. `patch` matches by heading
 * path, so it would add the whole document under the title instead of patching its sections.
 */
export function titleOf({ body }: Pick<Template, 'body'>): string | undefined {
	const tree = parseSections(body, () => {})
	const [only] = tree.children
	return tree.children.length === 1 && only?.children.length ? only.heading.trim() : undefined
}

export function hasDescription({ metadata }: Pick<Template, 'metadata'>): boolean {
	return typeof metadata['description'] === 'string' && metadata['description'].trim().length > 0
}

/**
 * Sets or removes frontmatter keys, and with `inner` keys of its `metadata` map, and keeps the rest of the file as
 * written: other keys, comments, the body, and a byte order mark. A `metadata` left with no key goes, and a file left
 * with no key and no body is empty.
 */
export function editFrontmatter(
	raw: string,
	keys: Record<string, unknown>,
	inner: Record<string, unknown> = {},
): string {
	const text = withoutMark(raw)
	const edited = editText(text, keys, inner)
	return text === raw || !edited ? edited : `\uFEFF${edited}`
}

function editText(raw: string, keys: Record<string, unknown>, inner: Record<string, unknown>): string {
	const match = frontmatterPattern.exec(raw)
	const body = match ? raw.slice(match[0].length) : raw
	const doc = parseYaml(match ? (match[1] as string) : '')
	// Empty frontmatter parses to a null root, which holds no key to set.
	// It is replaced by an empty mapping that keeps the root's comments.
	if (doc.value instanceof Scalar && doc.value.value === null) {
		const { comment, commentBefore } = doc.value
		doc.value = Object.assign(new YAMLMap(doc.schema), { comment, commentBefore })
	}
	for (const [key, value] of Object.entries(keys)) {
		if (value === undefined) {
			// Nothing to remove from frontmatter that holds no mapping.
			if (doc.value instanceof YAMLMap) doc.value.delete(key)
		} else {
			// A list of scalars, such as `extends: [a, b]`, reads best on one line; a list of records, such as `sources`, does not.
			const flow = Array.isArray(value) && value.every((item) => typeof item !== 'object' || item === null)
			const node = doc.createNode(value, { flow })
			doc.set(key, node)
		}
	}
	for (const [key, value] of Object.entries(inner)) {
		const root = doc.value instanceof YAMLMap ? doc.value : undefined
		const held = root?.get('metadata')
		if (value === undefined) {
			if (held instanceof YAMLMap && held.delete(key) && held.size === 0) root?.delete('metadata')
		} else if (held instanceof YAMLMap) held.set(key, value)
		else doc.set('metadata', doc.createNode({ [key]: value }))
	}
	if (doc.value instanceof YAMLMap && doc.value.size === 0) return body.replace(/^(?:[ \t]*\r?\n)+/, '')
	const gap = !match && body.trim() ? '\n' : ''
	return `---\n${doc.toString({ lineWidth: 0, flowCollectionPadding: false })}---\n${gap}${body}`
}
