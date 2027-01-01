const range = {
	type: 'object',
	required: ['start', 'end', 'startLine', 'endLine'],
	properties: {
		start: { type: 'integer', minimum: 0 },
		end: { type: 'integer', minimum: 0 },
		startLine: { type: 'integer', minimum: 1 },
		endLine: { type: 'integer', minimum: 0 },
	},
	additionalProperties: true,
} as const

const keyRanges = {
	type: 'object',
	required: ['range', 'valueRange', 'itemRanges'],
	properties: { range, valueRange: range, itemRanges: { type: 'array', items: range } },
	additionalProperties: true,
} as const

/** An edge, and what a mention shares with one. */
const edge = {
	type: 'object',
	required: ['target', 'path', 'status', 'line'],
	properties: {
		kind: { type: 'string', description: 'Known values: edge, mention.' },
		range: {
			...range,
			description:
				"Where the target is written; for a member of a group, its address or the range that takes it in. Absent only where the file's text does not write it.",
		},
		section: { type: 'integer', minimum: 0 },
		entry: {
			type: 'integer',
			minimum: 0,
			description:
				'The index in `entries` of the paragraph or list item that declares the edge; absent for a section or the file.',
		},
		target: { type: 'string' },
		group: {
			type: 'string',
			description: 'The group as written, such as `a.md#{R1, R2}`, when the edge is one member of it.',
		},
		key: {
			type: 'string',
			description: 'The short key the target is written with, such as `ctl` in `ctl#R4`; absent when it uses none.',
		},
		standsFor: {
			type: 'string',
			description:
				'The target a short key and the address after it stand for, such as `references/ctl.md#R4`; for a URL, the URL as declared, with the address in `address`. Absent without a usable short key.',
		},
		address: {
			type: 'string',
			description:
				'The part of a page a use of a short key for a URL names, such as `Key_Terms` for `web#Key_Terms`; nothing looks for it.',
		},
		parsed: {
			type: 'object',
			description:
				'The depends item read as a target: a URL (`kind: url`), a `ref:` reference, a path with an optional address, or an `asset:` asset (`kind: asset`).',
			additionalProperties: true,
		},
		relation: {
			type: 'string',
			description:
				"Known values: extends, for an item of the file's `extends`: these edges, in order, are the files it is laid over, lowest first.",
		},
		calls: {
			type: 'array',
			items: { type: 'string' },
			description:
				'The functions of the calls an item of `extends` stands in, outermost first. Known values: patch, combine, replace, remove, no-base.',
		},
		path: { type: 'string' },
		reference: {
			type: 'string',
			description: 'The reference name of a ref: edge, which names no file.',
		},
		id: {
			type: 'string',
			description: 'The address the edge names: a section id, an id path, or a trailing part of one.',
		},
		status: { type: 'string', description: 'Known values: resolved, unresolved, unchecked.' },
		reason: {
			type: 'string',
			description:
				'Known values: missing-section, ambiguous, missing-file, missing-reference, not-opted-in, repeated-declaration, invalid-target, unusable-short-key, invalid-url-address.',
		},
		line: { type: 'integer', minimum: 1 },
	},
	additionalProperties: true,
} as const

/**
 * The JSON Schema of an instruction model, draft 2020-12. A closed set of values, such as an edge's status, is a plain
 * string here and its known values are in the description, because a later slice adds a value without changing the schema. Each object leaves `additionalProperties` open, because a
 * later slice adds a property by adding a key and never by changing one.
 */
export const instructionModelSchema = {
	$schema: 'https://json-schema.org/draft/2020-12/schema',
	title: 'Agent instruction model',
	type: 'object',
	required: ['path', 'version', 'optIn', 'sections', 'edges', 'keys', 'problems', 'owned'],
	properties: {
		path: { type: 'string' },
		version: { type: 'string', minLength: 1 },
		parsedVersion: {
			type: 'object',
			description: 'The version read as dotted numbers, such as 0.1. Absent when the written version is not one.',
			properties: { segments: { type: 'array', items: { type: 'string' } } },
			additionalProperties: true,
		},
		optIn: { enum: ['frontmatter', 'comment'] },
		sections: {
			type: 'array',
			items: {
				type: 'object',
				required: ['heading', 'level', 'range'],
				properties: {
					heading: { type: 'string' },
					level: { type: 'integer', minimum: 1, maximum: 6 },
					id: { type: 'string' },
					namespace: {
						type: 'string',
						description:
							'The plugin that claims the section with the key `plugin`. Only the always-loaded profile has one. Absent when none does.',
					},
					anchorPath: {
						type: 'string',
						description: "The path by heading anchors alone, when a plugin's claim made `idPath` differ from it.",
					},
					unit: {
						const: true,
						description:
							'Set when a tool tells the section apart: a bold ID, a plugin claim, or a `depends` of the file names it.',
					},
					name: {
						type: 'string',
						description: 'The name a tool records it under: the ids of the units above it, then its own.',
					},
					seal: {
						type: 'string',
						description: 'The fingerprint of the text its settled state covers (the key `seal`).',
					},
					covered: {
						type: 'string',
						description: 'The fingerprint of that text now; only a section with a settled state has one.',
					},
					state: {
						type: 'string',
						description: 'Known values: approved, decided, accepted, tentative, derived, borrowed, assumed.',
					},
					stateRange: {
						...range,
						description: 'Where the state word sits, without its parentheses; present with `state`.',
					},
					from: { type: 'string', description: 'Who or what the state came from (the key `from`).' },
					fromRanges: { ...keyRanges, description: 'Where `from` is written; present with `from`.' },
					sealRanges: { ...keyRanges, description: 'Where `seal` is written; present with `seal`.' },
					removes: {
						type: 'array',
						description:
							'The statements of the file below that the section leaves out (the key `remove`), in order. Absent when there is none.',
						items: {
							type: 'object',
							required: ['id', 'line', 'range', 'written'],
							properties: {
								id: { type: 'string' },
								over: { type: 'string', description: 'The fingerprint of the text it was removed over.' },
								line: { type: 'integer', minimum: 1 },
								range,
								written: { type: 'string', description: 'Known values: address, range.' },
								overRange: range,
							},
							additionalProperties: true,
						},
					},
					pluginRanges: { ...keyRanges, description: 'Where `plugin` is written; present with `namespace`.' },
					idPath: {
						type: 'string',
						description:
							"The ids of the section's ancestors, outermost first, then its own, joined by `/`; a plugin's claim starts it anew, as `<plugin>:<its name>`. Absent when the section has no id.",
					},
					range,
				},
				additionalProperties: true,
			},
		},
		edges: {
			type: 'array',
			items: edge,
		},
		mentions: {
			type: 'array',
			description:
				'The mentions in the text, such as `[#R4]`: each names a declaration as an edge does, and is not a dependency.',
			items: { ...edge, required: [...edge.required, 'range'] },
		},
		declarations: {
			type: 'array',
			description:
				'The declarations of short keys that can be used, in file order. Absent when there is none, so a model written before short keys is valid.',
			items: {
				type: 'object',
				required: ['kind', 'target', 'parsed', 'status', 'line'],
				properties: {
					key: {
						type: 'string',
						description:
							"The short key it gives the target. Absent for the reference system's own `implements` line, which gives none.",
					},
					kind: { type: 'string', description: 'Known values: import, implements.' },
					target: { type: 'string', description: 'The target as written.' },
					parsed: {
						type: 'object',
						description: "The target read as an edge's is, without a version (`kind`: url, reference, path, or asset).",
						additionalProperties: true,
					},
					path: { type: 'string', description: 'The file it names, when it names one.' },
					reference: { type: 'string', description: 'The reference it names, without its version, when it names one.' },
					version: { type: 'string', description: 'The version of the reference an implements names.' },
					status: { type: 'string', description: 'Known values: resolved, unresolved, unchecked.' },
					reason: { type: 'string', description: 'Known values: missing-file.' },
					line: { type: 'integer', minimum: 1 },
				},
				additionalProperties: true,
			},
		},
		keys: {
			type: 'array',
			description:
				"The annotation keys (`key: value` parts) the reader does not act on, such as `toc` or `sdd.state`, and a tool's own `metadata.<tool>.<key>` front matter keys.",
			items: {
				type: 'object',
				required: ['key', 'values', 'line'],
				properties: {
					key: { type: 'string' },
					values: { type: 'array', items: { type: 'string' } },
					range: { ...range, description: "From the key's name to the end of its value." },
					valueRange: { ...range, description: 'The value as written, commas included.' },
					itemRanges: { type: 'array', items: range, description: 'Where each of `values` is written.' },
					section: { type: 'integer', minimum: 0 },
					entry: {
						type: 'integer',
						minimum: 0,
						description:
							'The index in `entries` of the paragraph or list item the annotation describes; absent for a section or the file.',
					},
					line: { type: 'integer', minimum: 1 },
				},
				additionalProperties: true,
			},
		},
		entries: {
			type: 'array',
			description:
				'The paragraphs and list items (entries) that carry an annotation. Absent when there are none, so a model without entries is valid.',
			items: {
				type: 'object',
				required: ['kind', 'line', 'range'],
				properties: {
					kind: { type: 'string', description: 'Known values: paragraph, list-item.' },
					id: {
						type: 'string',
						description:
							'The id the entry declares; it may hold `.`, takes no namespace, and is unique among the entries that share its address prefix.',
					},
					idPath: {
						type: 'string',
						description:
							"The entry's address: the id path of its section, then `/` and the id; the id alone for an entry of the file root. Absent when it has no id.",
					},
					anchorPath: {
						type: 'string',
						description: 'The path by heading anchors alone, when it differs from `idPath`.',
					},
					name: {
						type: 'string',
						description:
							'The name a tool records it under: the name of the nearest unit above it, then `/` and the id.',
					},
					state: {
						type: 'string',
						description: 'Known values: approved, decided, accepted, tentative, derived, borrowed, assumed.',
					},
					stateRange: {
						...range,
						description: 'Where the state word sits, without its parentheses; present with `state`.',
					},
					qualifiers: {
						type: 'object',
						description:
							'The qualifiers written beside its state, each under the name of its slot. Absent when there is none.',
						additionalProperties: true,
					},
					from: { type: 'string', description: 'Who or what the state came from (the key `from`).' },
					fromRanges: { ...keyRanges, description: 'Where `from` is written; present with `from`.' },
					seal: {
						type: 'string',
						description:
							'The fingerprint a statement was sealed with (the key `seal`). On a settled state it says the owner confirmed the text; on any other it records the text as last written. Only an entry with an id holds one.',
					},
					sealRanges: { ...keyRanges, description: 'Where `seal` is written; present with `seal`.' },
					covered: {
						type: 'string',
						description:
							'What `seal` should hold now: the fingerprint of its state, its qualifiers, its words, and the tool keys the seal names, then those names. Only an entry that holds a `seal` has one.',
					},
					sealedKeys: {
						type: 'array',
						description: 'The tool keys the `seal` names; present when it names any.',
						items: {
							type: 'object',
							additionalProperties: true,
							required: ['tool', 'key'],
							properties: { tool: { type: 'string' }, key: { type: 'string' } },
						},
					},
					over: {
						type: 'string',
						description: 'The fingerprint of the text of the file below it was written over (the key `over`).',
					},
					overRanges: { ...keyRanges, description: 'Where `over` is written; present with `over`.' },
					section: { type: 'integer', minimum: 0 },
					line: { type: 'integer', minimum: 1 },
					range,
				},
				additionalProperties: true,
			},
		},
		owned: {
			type: 'object',
			required: ['root', 'sections'],
			properties: {
				root: { type: 'array', items: range },
				sections: {
					type: 'array',
					items: {
						type: 'object',
						required: ['section', 'ranges', 'reach'],
						properties: {
							section: { type: 'integer', minimum: 0 },
							ranges: { type: 'array', items: range },
							reach: range,
						},
						additionalProperties: true,
					},
				},
			},
			additionalProperties: true,
		},
		qualifiers: {
			type: 'array',
			description: 'The slot names `metadata.ail.qualifiers` declares, in order. Absent when the file has none.',
			items: { type: 'string' },
		},
		problems: {
			type: 'array',
			items: {
				type: 'object',
				required: ['code', 'message', 'line'],
				properties: {
					code: {
						type: 'string',
						description:
							'Known values: duplicate-id, invalid-id, extra-id, unresolved-edge, unresolved-mention, hidden-mention, reserved-syntax, trailing-text, unplaced-version, unknown-version, unplaced-annotation, malformed-annotation, unreadable-annotation, excluded-region, duplicate-short-key, invalid-short-key, invalid-declaration, import-version, missing-declared-file, repeated-declaration, repeated-extends, invalid-extends-call, unusable-override, misplaced-tool-key, removed-id-key, multiple-comments, conflicting-annotation, state-without-id, missing-state, joined-state, state-in-heading, missing-source, unrecorded-source, broken-seal, unsealed-section, invalid-qualifiers, undeclared-qualifier, section-qualifier.',
					},
					message: { type: 'string' },
					section: { type: 'integer', minimum: 0 },
					reason: {
						type: 'string',
						description:
							'Why the edge or the mention of an unresolved-edge or an unresolved-mention names nothing, as the edge gives it.',
					},
					line: { type: 'integer', minimum: 1 },
				},
				additionalProperties: true,
			},
		},
	},
	additionalProperties: true,
} as const
