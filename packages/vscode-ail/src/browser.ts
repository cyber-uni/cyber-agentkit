// VS Code for the web loads an extension that has code only when it has a `browser` entry. The language server cannot run
// there, so this one does nothing, and its presence keeps the grammars.
export function activate(): void {}
