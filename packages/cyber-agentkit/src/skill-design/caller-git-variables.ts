/**
 * Removes from `env` every variable by which the caller's git reaches into an eval run (#991): a config file or a
 * setting of theirs (`GIT_CONFIG*`, but `GIT_CONFIG_NOSYSTEM`, which only takes config away, and `GIT_TEMPLATE_DIR`,
 * which `git init` copies hooks from), the repository a git hook or alias names (`git rev-parse --local-env-vars`),
 * and an author or committer, which would win over the run's own settings. Names match whatever their case, as
 * Windows reads them. It changes `env` and answers it. The promptfoo provider holds a copy of this function, so it
 * uses nothing from this module's scope.
 */
export function dropCallerGitVariables<T extends Record<string, string | undefined>>(env: T): T {
	const named =
		/^GIT_(CONFIG(_(GLOBAL|SYSTEM|PARAMETERS|COUNT|KEY_\d+|VALUE_\d+))?|TEMPLATE_DIR|DIR|WORK_TREE|IMPLICIT_WORK_TREE|COMMON_DIR|INDEX_FILE|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|GRAFT_FILE|NO_REPLACE_OBJECTS|REPLACE_REF_BASE|PREFIX|SHALLOW_FILE|NAMESPACE|(AUTHOR|COMMITTER)_(NAME|EMAIL|DATE))$/i
	for (const name of Object.keys(env)) if (named.test(name)) delete env[name]
	return env
}
