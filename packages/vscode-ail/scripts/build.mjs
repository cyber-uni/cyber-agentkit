// Builds dist/vscode-ail.vsix from what tsdown bundled into `dist`. The grammars are copied from ail-textmate, their one source.
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const require = createRequire(import.meta.url)
const { contributes } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

rmSync(join(root, 'syntaxes'), { recursive: true, force: true })
mkdirSync(join(root, 'syntaxes'))
for (const { path } of contributes.grammars) cpSync(require.resolve(join('ail-textmate', path)), join(root, path))

mkdirSync(join(root, 'dist'), { recursive: true })
const vsceRoot = dirname(require.resolve('@vscode/vsce/package.json'))
const vsce = join(vsceRoot, require('@vscode/vsce/package.json').bin.vsce)
// `--no-dependencies`: the code in `dist` is bundled, so the extension ships no node_modules.
execFileSync(process.execPath, [vsce, 'package', '--no-dependencies', '--out', 'dist/vscode-ail.vsix'], {
	cwd: root,
	stdio: 'inherit',
})
