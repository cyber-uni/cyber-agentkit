export type AssetFormat = 'markdown' | 'json' | 'yaml' | 'toml' | 'txt' | 'binary'

/** Extensions that answer an asset name, in the order they answer within one folder (after `.md`). */
export const assetDataExtensions: readonly {
	extension: string
	format: Exclude<AssetFormat, 'markdown' | 'binary'>
}[] = [
	{ extension: '.json', format: 'json' },
	{ extension: '.yaml', format: 'yaml' },
	{ extension: '.yml', format: 'yaml' },
	{ extension: '.toml', format: 'toml' },
	{ extension: '.txt', format: 'txt' },
]

/** The extensions a bare name finds, in the order they answer within one folder. */
export const bareNameExtensions: readonly string[] = ['.md', ...assetDataExtensions.map(({ extension }) => extension)]

/** The format of a text file, by its extension: Markdown for `.md`, `txt` for one with no format of its own. */
export function formatOfAssetFile(file: string): AssetFormat {
	if (file.endsWith('.md')) return 'markdown'
	return assetDataExtensions.find(({ extension }) => file.endsWith(extension))?.format ?? 'txt'
}

/** A file that holds a zero byte is binary: it is pointed to by path, never read as text. */
export function isBinaryAsset(bytes: Uint8Array): boolean {
	return bytes.includes(0)
}

export type AssetName = {
	/** As asked. */
	raw: string
	/** The name without its plugin. */
	name: string
	/** The plugin a qualified `<plugin>/<name>` asks for, by its manifest's `name`. */
	plugin?: string | undefined
	/** Why the value is not an asset name. Set only on an invalid one; nothing is read for it. */
	invalid?: string | undefined
	/**
	 * Set when the name can be a full file name: `always`, by its extension, or `when-held`, only when a
	 * folder the call reads holds a file of exactly that name, which `resolveAsset` alone decides.
	 */
	fullName?: 'always' | 'when-held' | undefined
	/** On a `when-held` name, why it is no bare name either: it is invalid unless a file of that name is held. */
	notBare?: string | undefined
}

export const assetNamePattern: RegExp = /^[a-z0-9]+(?:[-.][a-z0-9]+)*$/i

const fileNamePattern = /^[a-z0-9_][a-z0-9_.-]*$/i

const defaultSuffix = '.default'

/** A selection file is never an asset, so no name of one is a full file name. */
const selectionFile = /\.select$/

/** Why `name` is no bare name, when it is none. */
function bareNameError(value: string, name: string): string | undefined {
	if (name.endsWith(defaultSuffix)) {
		return `"${value}" names a skill's default file. Ask for "${name.slice(0, -defaultSuffix.length)}"; the default joins when its skill loads it.`
	}
	return assetNamePattern.test(name) ? undefined : invalidName(value)
}

function invalidName(value: string): string {
	return `"${value}" is not an asset name. A name is a file name, or one without its extension, optionally after "<plugin>/", where <plugin> is a plugin's manifest name.`
}

/**
 * Reads nothing. Rejects rather than sanitizes: silently answering a different question is how
 * untrusted input reads a file outside a layer. A bad name comes back `invalid`, never thrown.
 */
export function parseAssetName(value: string): AssetName {
	const invalid = (reason: string): AssetName => ({ raw: value, name: value, invalid: reason })
	const parts = value.split('/')
	if (parts.length > 2 || value.includes('\\')) {
		return invalid(
			`"${value}" is a path. A name is a file name, or one without its extension, optionally after "<plugin>/".`,
		)
	}
	const [first, second] = parts as [string, string | undefined]
	const name = second ?? first
	const plugin = second === undefined ? undefined : first
	if (plugin !== undefined && !assetNamePattern.test(plugin)) return invalid(invalidName(value))
	const parsed: AssetName = plugin === undefined ? { raw: value, name } : { raw: value, name, plugin }
	const notBare = bareNameError(value, name)
	if (fileNamePattern.test(name) && name.includes('.') && !selectionFile.test(name)) {
		if (bareNameExtensions.some((extension) => name.endsWith(extension))) return { ...parsed, fullName: 'always' }
		return { ...parsed, fullName: 'when-held', notBare }
	}
	return notBare === undefined ? parsed : invalid(notBare)
}

/**
 * A name taken as a full file name only, which only the file of exactly that name answers, as an `asset:` target
 * names one; undefined when the loader takes it as none, such as a name with no extension.
 */
export function parseFullAssetName(value: string): AssetName | undefined {
	const { invalid, fullName, notBare: _notBare, ...ref } = parseAssetName(value)
	return invalid === undefined && fullName !== undefined ? { ...ref, fullName: 'always' } : undefined
}
