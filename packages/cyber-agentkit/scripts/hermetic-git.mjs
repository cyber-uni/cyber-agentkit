// Makes every test's git calls ignore the developer's git config (signing, editor, tag settings), so a test
// behaves the same on every machine and never opens an editor.
process.env.GIT_CONFIG_GLOBAL = '/dev/null'
process.env.GIT_CONFIG_SYSTEM = '/dev/null'
process.env.GIT_EDITOR = 'true'
