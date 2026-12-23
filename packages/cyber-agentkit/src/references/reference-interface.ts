import { referenceImplementsPattern as implementsPattern } from '../instruction-language/record-keys.js'
import { isRecord } from '../plugins/json-file.js'
import { parseSections, type Section } from './reference-document.js'

/** `one`: the implementation is named `<id>`. `many`: each is named `<id>.<key>`. */
export type InterfaceCardinality = 'one' | 'many'

/** One section an implementation holds, as the interface lists it (R63, C7). Heading text is API. */
export type InterfaceSection = {
	heading: string
	/** A required section left out or marked `**Unsupported.**` fails the `required` check (R64). */
	required: boolean
	/** One line saying what it holds: an implementation's stub states it (R28). It is never checked. */
	holds?: string
	/**
	 * The sections it holds, one heading level below it, in order (#452). They follow the same `required`
	 * and order rules, checked as `nested-required` and `nested-order`, while the section itself is present.
	 */
	sections?: InterfaceSection[]
}

/** The type a frontmatter field's value has, as YAML reads it (#452). */
export type FrontmatterType = 'string' | 'number' | 'boolean' | 'list' | 'mapping'

export const frontmatterTypes: readonly FrontmatterType[] = ['string', 'number', 'boolean', 'list', 'mapping']

/** A frontmatter field every implementation carries (#452): `frontmatter-required`, and with a type, `frontmatter-type`. */
export type InterfaceField = {
	key: string
	type?: FrontmatterType
}

/** The machine-readable part of an interface document, read from its `interface:` frontmatter. */
export type ReferenceInterface = {
	id: string
	cardinality: InterfaceCardinality
	version: number
	/** The versions the owner's consumers accept; `[version]` when the document names none. */
	versions: number[]
	/** The implementation's top-level sections, in order. */
	sections: InterfaceSection[]
	/** The frontmatter fields every implementation carries; omitted when the interface lists none (#452). */
	frontmatter?: InterfaceField[]
}

/** One `implements:` value, `<id>@<version>`. */
export type ImplementsEntry = { id: string; version: number }

/** The checks `check` runs, each named in kebab-case (UC6). */
export type InterfaceCheck =
	| 'interface-found'
	| 'version'
	| 'name'
	| 'order'
	| 'required'
	| 'nested-order'
	| 'nested-required'
	| 'frontmatter-required'
	| 'frontmatter-type'
	| 'interface'
	| 'compose'
	| 'capability'
	| 'support-level'
	| 'blueprint'

export type InterfaceCheckFailure = {
	check: InterfaceCheck
	/** The interface id the failure is about, when the document names one. */
	interface?: string
	message: string
}

export const interfaceSuffix = '.interface'

/** The interface id an interface document's name declares, or `undefined` for any other name. */
export function interfaceIdOf(name: string): string | undefined {
	return name.endsWith(interfaceSuffix) && name.length > interfaceSuffix.length
		? name.slice(0, -interfaceSuffix.length)
		: undefined
}

function isVersion(value: unknown): value is number {
	return typeof value === 'number' && Number.isInteger(value) && value > 0
}

function describe(value: unknown): string {
	return JSON.stringify(value) ?? String(value)
}

/** The new form of a section written the old way, `- <heading>: required` (C7). */
function newForm(heading: string, value: unknown): string {
	return value === 'required' || value === true ? `{heading: ${heading}, required: true}` : `{heading: ${heading}}`
}

/**
 * A section is a plain heading, short for `{heading: <heading>}`, or `{heading, required, holds, sections}`.
 * The old single-key form, `- <heading>: required`, is a problem whose message shows the new form.
 */
function readSection(value: unknown): InterfaceSection | { problems: string[] } {
	if (typeof value === 'string' && value.trim()) return { heading: value.trim(), required: false }
	if (!isRecord(value)) return { problems: [`section ${describe(value)} is not a heading`] }
	const heading = value['heading']
	if (heading === undefined) {
		const keys = Object.keys(value)
		const [only] = keys
		if (keys.length === 1 && only?.trim()) {
			return {
				problems: [`section ${describe(value)} is in the old form; write it as ${newForm(only.trim(), value[only])}`],
			}
		}
		return { problems: [`section ${describe(value)} has no heading`] }
	}
	if (typeof heading !== 'string' || !heading.trim()) {
		return { problems: [`section ${describe(value)}: heading is not text`] }
	}
	const title = heading.trim()
	const problems: string[] = []
	const required = value['required']
	if (required !== undefined && typeof required !== 'boolean') {
		problems.push(`section "${title}": required is ${describe(required)}; it is true or false`)
	}
	const holds = value['holds']
	if (holds !== undefined && (typeof holds !== 'string' || !holds.trim() || holds.trim().includes('\n'))) {
		problems.push(`section "${title}": holds is ${describe(holds)}; it is one line of text`)
	}
	const nestedValue = value['sections']
	let nested: InterfaceSection[] | undefined
	if (nestedValue !== undefined) {
		const read = readSections(nestedValue, `section "${title}": sections`)
		problems.push(...read.problems)
		nested = read.sections
	}
	if (problems.length) return { problems }
	const section: InterfaceSection = { heading: title, required: required === true }
	if (typeof holds === 'string') section.holds = holds.trim()
	if (nested) section.sections = nested
	return section
}

/** A list of sections, each heading listed once; `label` names the list in a problem. */
function readSections(value: unknown, label: string): { sections: InterfaceSection[]; problems: string[] } {
	const sections: InterfaceSection[] = []
	const problems: string[] = []
	if (!Array.isArray(value) || !value.length) return { sections, problems: [`${label} is not a list of headings`] }
	const seen = new Set<string>()
	for (const item of value) {
		const read = readSection(item)
		if ('problems' in read) {
			problems.push(...read.problems)
			continue
		}
		const key = sectionKey(read.heading)
		if (seen.has(key)) problems.push(`section "${read.heading}" is listed more than once`)
		seen.add(key)
		sections.push(read)
	}
	return { sections, problems }
}

/** A field is a plain key, short for `{key: <key>}`, or `{key, type}`; each key is listed once. */
function readFields(value: unknown): { fields: InterfaceField[]; problems: string[] } {
	const fields: InterfaceField[] = []
	if (!Array.isArray(value) || !value.length) {
		return { fields, problems: ['frontmatter is not a list of keys'] }
	}
	const problems: string[] = []
	const seen = new Set<string>()
	for (const item of value) {
		const field = readField(item)
		if ('problem' in field) {
			problems.push(field.problem)
			continue
		}
		if (seen.has(field.key)) problems.push(`frontmatter field ${field.key} is listed more than once`)
		seen.add(field.key)
		fields.push(field)
	}
	return { fields, problems }
}

function readField(value: unknown): InterfaceField | { problem: string } {
	if (typeof value === 'string' && value.trim()) return { key: value.trim() }
	if (!isRecord(value)) return { problem: `frontmatter field ${describe(value)} is not a key` }
	const key = value['key']
	if (typeof key !== 'string' || !key.trim()) return { problem: `frontmatter field ${describe(value)} has no key` }
	const type = value['type']
	if (type === undefined) return { key: key.trim() }
	if (!frontmatterTypes.includes(type as FrontmatterType)) {
		return {
			problem: `frontmatter field ${key.trim()}: type is ${describe(type)}; it is one of ${frontmatterTypes.join(', ')}`,
		}
	}
	return { key: key.trim(), type: type as FrontmatterType }
}

function sectionKey(title: string): string {
	return title.trim().replace(/\s+/g, ' ').toLowerCase()
}

/**
 * Reads the `interface:` block of an interface document. Problems are what `check` reports as a
 * malformed interface; a document with any problem has no `value`. A key it does not know is ignored.
 */
export function readInterface(
	id: string,
	metadata: Record<string, unknown>,
): { value?: ReferenceInterface; problems: string[] } {
	const block = metadata['interface']
	if (!isRecord(block)) {
		return {
			problems: [
				block === undefined ? 'has no `interface:` block in its frontmatter' : '`interface:` is not a mapping',
			],
		}
	}
	const problems: string[] = []
	const cardinality = block['cardinality']
	if (cardinality !== 'one' && cardinality !== 'many') {
		problems.push(`cardinality is ${JSON.stringify(cardinality)}; it is one or many`)
	}
	const version = block['version']
	if (!isVersion(version)) problems.push(`version is ${JSON.stringify(version)}; it is a positive integer`)
	const versionsValue = block['versions']
	let versions: number[] = isVersion(version) ? [version] : []
	if (versionsValue !== undefined) {
		if (Array.isArray(versionsValue) && versionsValue.length && versionsValue.every(isVersion)) versions = versionsValue
		else problems.push('versions is not a list of positive integers')
	}
	const { sections, problems: sectionProblems } = readSections(block['sections'], 'sections')
	problems.push(...sectionProblems)
	const frontmatterValue = block['frontmatter']
	const fields = frontmatterValue === undefined ? undefined : readFields(frontmatterValue)
	if (fields) problems.push(...fields.problems)
	if (problems.length) return { problems }
	const value: ReferenceInterface = {
		id,
		cardinality: cardinality as InterfaceCardinality,
		version: version as number,
		versions,
		sections,
	}
	if (fields) value.frontmatter = fields.fields
	return { value, problems }
}

/**
 * Reads `implements:`, one `<id>@<version>`. A list of one is read as that one; a list of more names
 * more than one interface, which an implementation does not do.
 */
export function readImplements(metadata: Record<string, unknown>): { entry?: ImplementsEntry; problems: string[] } {
	const value = metadata['implements']
	if (value === undefined) return { problems: [] }
	const list: unknown[] = Array.isArray(value) ? value : [value]
	if (list.length !== 1) {
		return {
			problems: [
				list.length
					? `implements lists ${list.length} interfaces; an implementation implements one`
					: 'implements is an empty list',
			],
		}
	}
	const [item] = list
	const match = typeof item === 'string' ? implementsPattern.exec(item.trim()) : null
	if (!match) return { problems: [`implements ${JSON.stringify(item)} is not <id>@<version>`] }
	return { entry: { id: match[1] as string, version: Number(match[2]) }, problems: [] }
}

/** Whether a name fits an interface's cardinality: `<id>` for one, `<id>.<key>` for many. */
export function fitsName(iface: Pick<ReferenceInterface, 'id' | 'cardinality'>, name: string): boolean {
	if (iface.cardinality === 'one') return name === iface.id
	return name.startsWith(`${iface.id}.`) && name.length > iface.id.length + 1 && !name.endsWith(interfaceSuffix)
}

/** A section's support level (K42): its first line opens `**Partial.**` or `**Unsupported.**`; none when supported. */
export type SupportLevel = 'partial' | 'unsupported'

export type DocumentSection = {
	title: string
	/** Its support level, read from the marker its first line opens with. */
	level?: SupportLevel
	unsupported: boolean
	partial: boolean
	/** The marker has no sentence after it in its paragraph, which fails `support-level` (R138). */
	bare: boolean
}

const markers: readonly [SupportLevel, string][] = [
	['partial', '**Partial.**'],
	['unsupported', '**Unsupported.**'],
]

/** The support level of a section's text, and whether its marker stands with no sentence after it. */
function supportLevel(text: readonly string[]): { level?: SupportLevel; bare: boolean } {
	const start = text.findIndex((line) => line.trim())
	if (start === -1) return { bare: false }
	const first = (text[start] as string).trim()
	const marker = markers.find(([, mark]) => first.startsWith(mark))
	if (!marker) return { bare: false }
	const [level, mark] = marker
	// The sentence may wrap: the rest of the marker's paragraph is read.
	const paragraph = [first.slice(mark.length)]
	for (const line of text.slice(start + 1)) {
		if (!line.trim()) break
		paragraph.push(line)
	}
	return { level, bare: !paragraph.join(' ').trim() }
}

/**
 * Every top-level heading outside a code fence, in order, with its support level: whether its first
 * line is `**Partial.**` or `**Unsupported.**`, and whether that marker has no sentence after it.
 */
export function documentSections(content: string): DocumentSection[] {
	const found: DocumentSection[] = []
	const visit = (section: Section) => {
		if (section.depth === 0) {
			const { level, bare } = supportLevel(section.text)
			found.push({
				title: section.title,
				...(level ? { level } : {}),
				unsupported: level === 'unsupported',
				partial: level === 'partial',
				bare,
			})
		}
		for (const child of section.children) visit(child)
	}
	for (const section of parseSections(content, () => {}).children) visit(section)
	return found
}

/** The `support-level` failures for a document's sections: each marker with no sentence after it (R138). */
export function supportLevelProblems(sections: readonly DocumentSection[]): string[] {
	return sections
		.filter(({ bare }) => bare)
		.map(
			({ title, level }) =>
				`section ${title} is marked ${level === 'partial' ? '**Partial.**' : '**Unsupported.**'} with no sentence saying what is missing or why`,
		)
}

export type ImplementationFacts = {
	name: string
	version: number
	/** The composed document. */
	content: string
	/** The composed frontmatter, checked against the interface's `frontmatter` fields (#452). */
	metadata?: Record<string, unknown> | undefined
	/** The versions to accept; the interface's own `versions` when omitted. */
	accept?: readonly number[] | undefined
	/** The id `implements` names, when it is an older id the interface lists (R96); the name fits that id. */
	declaredId?: string | undefined
}

/** A section of a document with the sections under it, and its support level. */
type SectionNode = { title: string; level?: SupportLevel; children: SectionNode[] }

/** The top-level sections of a document, each with the sections under it. */
function sectionNodes(content: string): SectionNode[] {
	const node = (section: Section): SectionNode => {
		const { level } = supportLevel(section.text)
		return { title: section.title, ...(level ? { level } : {}), children: section.children.map(node) }
	}
	const found: SectionNode[] = []
	const visit = (section: Section) => {
		if (section.depth === 0) found.push(node(section))
		else for (const child of section.children) visit(child)
	}
	for (const section of parseSections(content, () => {}).children) visit(section)
	return found
}

type ShapeResult = { unsupported: string[]; partial: string[] }

/**
 * Checks the sections an interface lists at one level against the document's sections there, then
 * each present one's own listed sections against what it holds. `parent` is the path of the section
 * holding them, `undefined` at the top level, where the checks are `order` and `required`.
 */
function checkSections(
	listed: readonly InterfaceSection[],
	found: readonly SectionNode[],
	parent: string | undefined,
	fail: (check: InterfaceCheck, message: string) => void,
	result: ShapeResult,
): void {
	const path = (heading: string) => (parent === undefined ? heading : `${parent} > ${heading}`)
	const under = parent === undefined ? '' : ` under ${parent}`
	const matches = (heading: string) => found.filter(({ title }) => sectionKey(title) === sectionKey(heading))
	const declared = listed.map(({ heading }) => sectionKey(heading))
	let last = -1
	let lastTitle = ''
	const seen = new Set<string>()
	const order = parent === undefined ? 'order' : 'nested-order'
	for (const section of found) {
		const key = sectionKey(section.title)
		const index = declared.indexOf(key)
		if (index === -1) continue
		if (seen.has(key)) fail(order, `section ${section.title} appears more than once${under}`)
		else if (index < last) fail(order, `section ${section.title} comes after ${lastTitle}${under}`)
		seen.add(key)
		if (index > last) {
			last = index
			lastTitle = section.title
		}
	}
	const missing: string[] = []
	const present: [InterfaceSection, SectionNode][] = []
	for (const section of listed) {
		const [first] = matches(section.heading)
		if (!first || first.level === 'unsupported') {
			if (section.required) missing.push(path(section.heading))
			else result.unsupported.push(path(section.heading))
			continue
		}
		present.push([section, first])
	}
	for (const section of listed) {
		if (matches(section.heading).some(({ level }) => level === 'partial')) result.partial.push(path(section.heading))
	}
	if (missing.length) {
		fail(
			parent === undefined ? 'required' : 'nested-required',
			`required ${missing.length === 1 ? 'section' : 'sections'} ${missing.join(', ')} ${missing.length === 1 ? 'is' : 'are'} left out or marked **Unsupported.**`,
		)
	}
	for (const [section, node] of present) {
		if (section.sections) checkSections(section.sections, node.children, path(section.heading), fail, result)
	}
}

/** The type YAML gave a frontmatter value. */
function typeOf(value: unknown): FrontmatterType | 'null' {
	if (value === null) return 'null'
	if (Array.isArray(value)) return 'list'
	if (isRecord(value)) return 'mapping'
	const type = typeof value
	return type === 'string' || type === 'number' || type === 'boolean' ? type : 'null'
}

/** The `frontmatter-required` and `frontmatter-type` failures for a document's frontmatter (#452). */
function checkFrontmatter(
	fields: readonly InterfaceField[],
	metadata: Record<string, unknown>,
	fail: (check: InterfaceCheck, message: string) => void,
): void {
	const missing = fields
		.filter(({ key }) => metadata[key] === undefined || metadata[key] === null)
		.map(({ key }) => key)
	if (missing.length) {
		fail(
			'frontmatter-required',
			`required frontmatter ${missing.length === 1 ? 'field' : 'fields'} ${missing.join(', ')} ${missing.length === 1 ? 'is' : 'are'} missing`,
		)
	}
	for (const { key, type } of fields) {
		const value = metadata[key]
		if (type === undefined || value === undefined || value === null) continue
		const actual = typeOf(value)
		if (actual !== type) fail('frontmatter-type', `frontmatter field ${key} is a ${actual}; it is a ${type}`)
	}
}

/**
 * Checks one composed implementation against its interface. A section the interface does not list
 * may sit anywhere; `order` compares only the listed ones. A required section left out or marked
 * `**Unsupported.**` fails `required` (R64); an optional one is listed in `unsupported` (R34), in order.
 * A listed section marked `**Partial.**` is present, required or not, and is listed in `partial` (R142).
 * A present section's own listed sections are checked the same way, as `nested-order` and
 * `nested-required`, and listed by their path, `<section> > <nested>`; the frontmatter is checked
 * against the interface's `frontmatter` fields (#452).
 */
export function checkImplementation(
	iface: ReferenceInterface,
	{ name, version, content, metadata = {}, accept = iface.versions, declaredId = iface.id }: ImplementationFacts,
): { failures: InterfaceCheckFailure[]; unsupported: string[]; partial: string[] } {
	const failures: InterfaceCheckFailure[] = []
	const fail = (check: InterfaceCheck, message: string) => failures.push({ check, interface: iface.id, message })
	if (!accept.includes(version)) fail('version', `unknown version ${version}`)
	if (!fitsName({ id: declaredId, cardinality: iface.cardinality }, name)) {
		fail('name', `name ${name} is not ${iface.cardinality === 'one' ? declaredId : `${declaredId}.<key>`}`)
	}
	const result: ShapeResult = { unsupported: [], partial: [] }
	checkSections(iface.sections, sectionNodes(content), undefined, fail, result)
	if (iface.frontmatter) checkFrontmatter(iface.frontmatter, metadata, fail)
	return { failures, ...result }
}
