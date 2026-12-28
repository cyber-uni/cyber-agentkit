/** The version of the instruction language a file declares (instruction-model R70): every opt-in this package writes names it. */
export const languageVersion = '0.1'

/** The version files declared before `0.1`, read under the same rules until the next major release drops it. */
export const deprecatedLanguageVersion = '1.0'

const knownVersions: readonly unknown[] = [languageVersion, deprecatedLanguageVersion]

/** Whether `version` is one this reader reads. Front matter holds it as a string, so the number `0.1` is none. */
export function isKnownVersion(version: unknown): boolean {
	return knownVersions.includes(version)
}

/** The comment that opts in a file with no front matter. */
export const optInMarker = `<!-- ail ${languageVersion} -->`

/** The line under `metadata` that opts in a file with front matter: quoted, since YAML reads a bare `0.1` as a number. */
export const optInKey = `ail: "${languageVersion}"`
